export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { isAdminEmailServer } from "@/lib/env";
import type { UserRole } from "@/lib/types";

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
    const [usersSnap, subsSnap] = await Promise.all([
      admin.db.collection("users").get(),
      admin.db.collection("submissions").select("userId").get(),
    ]);

    const countMap = new Map<string, number>();
    for (const doc of subsSnap.docs) {
      const uid = String(doc.data().userId || "");
      if (uid) countMap.set(uid, (countMap.get(uid) || 0) + 1);
    }

    const users = usersSnap.docs
      .map((doc) => {
        const d = doc.data();
        const email = String(d.email || "");
        const isPrimaryOwner = isAdminEmailServer(email);
        const role: UserRole = isPrimaryOwner
          ? "admin"
          : d.role === "admin"
            ? "admin"
            : d.role === "mentor"
              ? "mentor"
              : "student";
        return {
          uid: doc.id,
          email,
          displayName: String(d.displayName || email || "Member"),
          photoURL: (d.photoURL as string | null) ?? null,
          role,
          isPrimaryOwner,
          synapStars: typeof d.synapStars === "number" ? d.synapStars : 0,
          submissionCount: countMap.get(doc.id) || 0,
        };
      })
      .sort(
        (a, b) =>
          b.synapStars - a.synapStars || a.displayName.localeCompare(b.displayName)
      );

    return NextResponse.json({ ok: true, users });
  } catch (error) {
    console.error("[api/admin/users] Error:", error);
    return NextResponse.json(
      { error: "Could not load member list." },
      { status: 500 }
    );
  }
}
