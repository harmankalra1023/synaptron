import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";

export async function POST(request: Request) {
  const auth = await verifyRequestUser(request, { enforceDomain: true });
  if (!auth.ok) return auth.response;

  const admin = getFirebaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Firebase Admin is not configured." },
      { status: 503 }
    );
  }

  const uid = auth.token.uid;
  const email = auth.email;
  const displayName =
    (typeof auth.token.name === "string" && auth.token.name.trim()) ||
    email.split("@")[0];
  const photoURL =
    typeof auth.token.picture === "string" ? auth.token.picture : null;
  const role = auth.isAdmin ? "admin" : "student";

  const userRef = admin.db.collection("users").doc(uid);

  const profile = await admin.db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) {
      const created = {
        uid,
        email,
        displayName,
        photoURL,
        role,
        synapStars: 0,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      };
      tx.set(userRef, created);
      return {
        uid,
        email,
        displayName,
        photoURL,
        role,
        synapStars: 0,
      };
    }

    const existing = snap.data() || {};
    const updates: Record<string, unknown> = {
      email,
      displayName: existing.displayName || displayName,
      photoURL: photoURL ?? existing.photoURL ?? null,
      // Always enforce admin role for verified ADMIN_EMAILS; never elevate others
      role: auth.isAdmin ? "admin" : existing.role === "admin" ? "admin" : "student",
      updatedAt: FieldValue.serverTimestamp(),
    };
    tx.set(userRef, updates, { merge: true });

    return {
      uid,
      email,
      displayName: String(updates.displayName),
      photoURL: (updates.photoURL as string | null) ?? null,
      role: updates.role as "admin" | "student",
      synapStars:
        typeof existing.synapStars === "number" ? existing.synapStars : 0,
    };
  });

  return NextResponse.json({ ok: true, profile });
}
