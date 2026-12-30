export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { mentorReviewSchema } from "@/lib/validation";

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

  const parsed = mentorReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid feedback input." },
      { status: 400 }
    );
  }

  const { submissionId, comment, flaggedForAdmin } = parsed.data;
  if (!comment && typeof flaggedForAdmin !== "boolean") {
    return NextResponse.json(
      { error: "Add a feedback comment or toggle the Admin review flag." },
      { status: 400 }
    );
  }

  const ref = admin.db.collection("submissions").doc(submissionId);
  const snap = await ref.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  const authorName =
    (typeof auth.token.name === "string" && auth.token.name.trim()) ||
    auth.email.split("@")[0];

  const updates: Record<string, unknown> = {};
  if (typeof flaggedForAdmin === "boolean") {
    updates.flaggedForAdmin = flaggedForAdmin;
  }
  if (comment) {
    updates.mentorComments = FieldValue.arrayUnion({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      authorEmail: auth.email,
      authorName,
      authorRole: auth.role === "admin" ? "admin" : "mentor",
      text: comment,
      createdAt: new Date().toISOString(),
    });
  }

  await ref.update(updates);
  return NextResponse.json({ ok: true });
}
