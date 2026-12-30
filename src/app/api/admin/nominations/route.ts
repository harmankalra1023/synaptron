export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { resolveNominationSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const auth = await verifyRequestUser(request, {
    minRole: "admin",
    enforceDomain: false,
  });
  if (!auth.ok) return auth.response;

  const admin = getFirebaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Server sign-in is not set up yet." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = resolveNominationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid nomination action." },
      { status: 400 }
    );
  }

  const { nominationId, action, awardedStars } = parsed.data;
  const nomRef = admin.db.collection("starNominations").doc(nominationId);

  try {
    const result = await admin.db.runTransaction(async (tx) => {
      const nomSnap = await tx.get(nomRef);
      if (!nomSnap.exists) throw new Error("NOT_FOUND");
      const nomData = nomSnap.data() || {};
      if (nomData.status !== "pending") throw new Error("ALREADY_RESOLVED");

      if (action === "reject") {
        tx.update(nomRef, {
          status: "rejected",
          resolvedBy: auth.email,
          resolvedAt: FieldValue.serverTimestamp(),
        });
        return {
          status: "rejected" as const,
          targetUserName: String(nomData.targetUserName || "Member"),
          stars: 0,
        };
      }

      const stars =
        typeof awardedStars === "number"
          ? awardedStars
          : Math.max(0, Number(nomData.suggestedStars || 0));
      const targetUserId = String(nomData.targetUserId || "");
      const userRef = admin.db.collection("users").doc(targetUserId);
      const userSnap = await tx.get(userRef);

      tx.update(nomRef, {
        status: "approved",
        suggestedStars: stars,
        resolvedBy: auth.email,
        resolvedAt: FieldValue.serverTimestamp(),
      });

      if (stars > 0 && userSnap.exists) {
        tx.update(userRef, {
          synapStars: FieldValue.increment(stars),
          updatedAt: FieldValue.serverTimestamp(),
        });
        const txRef = admin.db.collection("starTransactions").doc();
        tx.set(txRef, {
          userId: targetUserId,
          submissionId: null,
          delta: stars,
          reason: `Mentor nomination: ${String(nomData.reason || "Club contribution")}`,
          awardedBy: auth.email,
          createdAt: FieldValue.serverTimestamp(),
        });
      }

      return {
        status: "approved" as const,
        targetUserName: String(nomData.targetUserName || "Member"),
        stars,
      };
    });

    return NextResponse.json({ ok: true, result });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Nomination not found." }, { status: 404 });
    }
    if (err instanceof Error && err.message === "ALREADY_RESOLVED") {
      return NextResponse.json(
        { error: "This nomination has already been handled." },
        { status: 409 }
      );
    }
    console.error("[api/admin/nominations]", err);
    return NextResponse.json(
      { error: "Could not process nomination." },
      { status: 500 }
    );
  }
}
