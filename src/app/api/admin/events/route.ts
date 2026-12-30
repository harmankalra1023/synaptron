export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { eventSchema } from "@/lib/validation";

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

  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check event fields.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const ref = admin.db.collection("events").doc();
  await ref.set({
    ...parsed.data,
    createdBy: auth.email,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
}

export async function PATCH(request: Request) {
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

  let body: { id?: string; [key: string]: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id) {
    return NextResponse.json({ error: "Event ID is required." }, { status: 400 });
  }

  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check event fields.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const ref = admin.db.collection("events").doc(id);
  const existing = await ref.get();
  if (!existing.exists) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  await ref.update({
    ...parsed.data,
    updatedAt: FieldValue.serverTimestamp(),
  });

  return NextResponse.json({ ok: true, id });
}

export async function DELETE(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json({ error: "Event ID is required." }, { status: 400 });
  }

  await admin.db.collection("events").doc(id).delete();
  return NextResponse.json({ ok: true, id });
}
