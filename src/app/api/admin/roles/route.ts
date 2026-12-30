export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { isAdminEmailServer } from "@/lib/env";
import { roleUpdateSchema } from "@/lib/validation";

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

  const parsed = roleUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid role update." },
      { status: 400 }
    );
  }

  const { userId, role } = parsed.data;
  const userRef = admin.db.collection("users").doc(userId);
  const snap = await userRef.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  const targetEmail = String(snap.data()?.email || "").toLowerCase();
  // Strictly protect primary Owner account from accidental demotion or removal
  if (isAdminEmailServer(targetEmail) && role !== "admin") {
    return NextResponse.json(
      { error: "The primary Owner account cannot be changed from Admin." },
      { status: 403 }
    );
  }

  await userRef.update({
    role,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return NextResponse.json({
    ok: true,
    userId,
    role,
    displayName: String(snap.data()?.displayName || targetEmail),
  });
}
