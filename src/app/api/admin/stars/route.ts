export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { manualStarSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await verifyRequestUser(request, {
    requireAdmin: true,
    enforceDomain: false,
  });
  if (!auth.ok) return auth.response;

  const admin = getFirebaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Firebase Admin is not configured." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = manualStarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid adjustment request.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { userId, delta, reason } = parsed.data;
  const userRef = admin.db.collection("users").doc(userId);

  try {
    const result = await admin.db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists) {
        throw new Error("USER_NOT_FOUND");
      }
      const data = snap.data() || {};
      const current = typeof data.synapStars === "number" ? data.synapStars : 0;
      const newBalance = Math.max(0, current + delta);
      const appliedDelta = newBalance - current;

      if (appliedDelta !== 0) {
        tx.update(userRef, {
          synapStars: FieldValue.increment(appliedDelta),
          updatedAt: FieldValue.serverTimestamp(),
        });

        const txRef = admin.db.collection("starTransactions").doc();
        tx.set(txRef, {
          userId,
          submissionId: null,
          delta: appliedDelta,
          reason,
          awardedBy: auth.email,
          createdAt: FieldValue.serverTimestamp(),
        });
      }

      return {
        userId,
        displayName: String(data.displayName || data.email || "Member"),
        previousBalance: current,
        appliedDelta,
        newBalance,
      };
    });

    return NextResponse.json({ ok: true, result });
  } catch (error) {
    if (error instanceof Error && error.message === "USER_NOT_FOUND") {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }
    console.error("[api/admin/stars] Error:", error);
    return NextResponse.json(
      { error: "Failed to adjust SynapStars." },
      { status: 500 }
    );
  }
}
