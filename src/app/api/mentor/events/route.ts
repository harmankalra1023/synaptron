export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { mentorEventNotesSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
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

  const parsed = mentorEventNotesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Check the notes/links." },
      { status: 400 }
    );
  }

  const ref = admin.db.collection("events").doc(parsed.data.eventId);
  const snap = await ref.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  await ref.update({
    mentorNotes: parsed.data.mentorNotes,
    resourceLinks: parsed.data.resourceLinks,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return NextResponse.json({ ok: true });
}
