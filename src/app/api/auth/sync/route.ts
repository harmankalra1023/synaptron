export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { isAdminEmailServer, isPrimaryOwnerEmail } from "@/lib/env";
import { deriveLevel } from "@/lib/audit";
import type { UserRole } from "@/lib/types";

export async function POST(request: Request) {
  const auth = await verifyRequestUser(request, { enforceDomain: true });
  if (!auth.ok) return auth.response;

  const admin = getFirebaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Server sign-in is not set up yet." },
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

  const userRef = admin.db.collection("users").doc(uid);

  const profile = await admin.db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    if (!snap.exists) {
      const role: UserRole = auth.isPrimaryOwner
        ? "owner"
        : isAdminEmailServer(email)
          ? "admin"
          : "student";
      const created = {
        uid,
        email,
        displayName,
        photoURL,
        role,
        synapStars: 0,
        level: deriveLevel(0),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        lastLoginAt: FieldValue.serverTimestamp(),
      };
      tx.set(userRef, created);
      return {
        uid,
        email,
        displayName,
        photoURL,
        role,
        synapStars: 0,
        level: deriveLevel(0),
        isPrimaryOwner: auth.isPrimaryOwner,
      };
    }

    const existing = snap.data() || {};
    let resolvedRole: UserRole = "student";
    if (auth.isPrimaryOwner || existing.role === "owner") {
      resolvedRole = "owner";
    } else if (existing.role === "admin" || isAdminEmailServer(email)) {
      resolvedRole = "admin";
    } else if (existing.role === "mentor") {
      resolvedRole = "mentor";
    }

    const stars =
      typeof existing.synapStars === "number" ? existing.synapStars : 0;

    const updates: Record<string, unknown> = {
      email,
      displayName: existing.displayName || displayName,
      photoURL: photoURL ?? existing.photoURL ?? null,
      role: resolvedRole,
      level: deriveLevel(stars),
      updatedAt: FieldValue.serverTimestamp(),
      lastLoginAt: FieldValue.serverTimestamp(),
    };
    tx.set(userRef, updates, { merge: true });

    return {
      uid,
      email,
      displayName: String(updates.displayName),
      photoURL: (updates.photoURL as string | null) ?? null,
      role: resolvedRole,
      synapStars: stars,
      level: deriveLevel(stars),
      isPrimaryOwner: isPrimaryOwnerEmail(email),
    };
  });

  return NextResponse.json({ ok: true, profile });
}
