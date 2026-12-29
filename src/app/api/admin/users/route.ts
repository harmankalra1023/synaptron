import { NextResponse } from "next/server";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";

export async function GET(request: Request) {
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
        return {
          uid: doc.id,
          email: String(d.email || ""),
          displayName: String(d.displayName || d.email || "Member"),
          photoURL: (d.photoURL as string | null) ?? null,
          role: d.role === "admin" ? "admin" : "student",
          synapStars: typeof d.synapStars === "number" ? d.synapStars : 0,
          submissionCount: countMap.get(doc.id) || 0,
        };
      })
      .sort((a, b) => b.synapStars - a.synapStars || a.displayName.localeCompare(b.displayName));

    return NextResponse.json({ ok: true, users });
  } catch (error) {
    console.error("[api/admin/users] Error:", error);
    return NextResponse.json(
      { error: "Failed to load members directory." },
      { status: 500 }
    );
  }
}
