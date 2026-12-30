export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { BUILDBOX_TEAM, CORE_TEAM } from "@/lib/team";
import { rosterUpdateSchema } from "@/lib/validation";

export async function GET() {
  const admin = getFirebaseAdmin();
  if (!admin) {
    return NextResponse.json({
      ok: true,
      coreTeam: CORE_TEAM,
      buildboxTeam: BUILDBOX_TEAM,
      source: "default",
    });
  }

  try {
    const snap = await admin.db.collection("roster").doc("official").get();
    if (snap.exists) {
      const d = snap.data() || {};
      return NextResponse.json({
        ok: true,
        coreTeam: Array.isArray(d.coreTeam) ? d.coreTeam : CORE_TEAM,
        buildboxTeam: Array.isArray(d.buildboxTeam) ? d.buildboxTeam : BUILDBOX_TEAM,
        source: "firestore",
      });
    }
  } catch (err) {
    console.warn("[api/admin/roster GET] fallback to default:", err);
  }

  return NextResponse.json({
    ok: true,
    coreTeam: CORE_TEAM,
    buildboxTeam: BUILDBOX_TEAM,
    source: "default",
  });
}

export async function PUT(request: Request) {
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

  const parsed = rosterUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Check roster entries." },
      { status: 400 }
    );
  }

  await admin.db
    .collection("roster")
    .doc("official")
    .set({
      coreTeam: parsed.data.coreTeam.map((m) => ({
        name: m.name,
        ...(m.badges && m.badges.length > 0 ? { badges: m.badges } : {}),
      })),
      buildboxTeam: parsed.data.buildboxTeam.map((m) => ({
        name: m.name,
        ...(m.badges && m.badges.length > 0 ? { badges: m.badges } : {}),
      })),
      updatedBy: auth.email,
      updatedAt: FieldValue.serverTimestamp(),
    });

  return NextResponse.json({ ok: true });
}
