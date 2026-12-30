export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { starNominationSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await verifyRequestUser(request, {
    minRole: "mentor",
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

  try {
    const snap = await admin.db
      .collection("starNominations")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    const nominations = snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        targetUserId: String(d.targetUserId || ""),
        targetUserEmail: String(d.targetUserEmail || ""),
        targetUserName: String(d.targetUserName || "Member"),
        suggestedStars: Number(d.suggestedStars || 0),
        reason: String(d.reason || ""),
        nominatedByEmail: String(d.nominatedByEmail || ""),
        nominatedByName: String(d.nominatedByName || "Mentor"),
        status:
          d.status === "approved" || d.status === "rejected"
            ? d.status
            : "pending",
        resolvedBy: typeof d.resolvedBy === "string" ? d.resolvedBy : null,
        createdAt: d.createdAt?.toDate?.()?.toISOString?.() ?? null,
        resolvedAt: d.resolvedAt?.toDate?.()?.toISOString?.() ?? null,
      };
    });

    return NextResponse.json({ ok: true, nominations });
  } catch (err) {
    console.error("[api/mentor/nominations GET]", err);
    return NextResponse.json(
      { error: "Could not load nominations." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await verifyRequestUser(request, {
    minRole: "mentor",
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

  const parsed = starNominationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid nomination." },
      { status: 400 }
    );
  }

  const targetEmail = parsed.data.targetUserEmail.toLowerCase();
  const userSnap = await admin.db
    .collection("users")
    .where("email", "==", targetEmail)
    .limit(1)
    .get();

  if (userSnap.empty) {
    return NextResponse.json(
      { error: "No signed-in student found with that email yet." },
      { status: 404 }
    );
  }

  const targetDoc = userSnap.docs[0];
  const targetData = targetDoc.data() || {};
  const nominatedByName =
    (typeof auth.token.name === "string" && auth.token.name.trim()) ||
    auth.email.split("@")[0];

  const ref = admin.db.collection("starNominations").doc();
  await ref.set({
    targetUserId: targetDoc.id,
    targetUserEmail: targetEmail,
    targetUserName: String(targetData.displayName || targetEmail.split("@")[0]),
    suggestedStars: parsed.data.suggestedStars,
    reason: parsed.data.reason,
    nominatedByEmail: auth.email,
    nominatedByName,
    status: "pending",
    resolvedBy: null,
    createdAt: FieldValue.serverTimestamp(),
    resolvedAt: null,
  });

  return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
}
