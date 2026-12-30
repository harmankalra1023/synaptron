export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";

const ALLOWED_COLLECTIONS = new Set(["submissions", "doubts", "faqs"]);

export async function DELETE(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const collectionName = searchParams.get("collection")?.trim() || "";
  const id = searchParams.get("id")?.trim() || "";

  if (!ALLOWED_COLLECTIONS.has(collectionName) || !id) {
    return NextResponse.json(
      { error: "Invalid collection or item ID." },
      { status: 400 }
    );
  }

  await admin.db.collection(collectionName).doc(id).delete();
  return NextResponse.json({ ok: true, collection: collectionName, id });
}
