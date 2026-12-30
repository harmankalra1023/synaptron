export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { DEFAULT_FAQS } from "@/lib/faqs";
import { faqSchema } from "@/lib/validation";

export async function GET() {
  const admin = getFirebaseAdmin();
  if (!admin) {
    return NextResponse.json({ ok: true, faqs: DEFAULT_FAQS, customFaqs: [] });
  }

  try {
    const snap = await admin.db
      .collection("faqs")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    const customFaqs = snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        question: String(d.question || ""),
        answer: String(d.answer || ""),
        category: String(d.category || "General"),
        keywords: Array.isArray(d.keywords) ? d.keywords : [],
        createdBy: String(d.createdBy || ""),
      };
    });

    return NextResponse.json({
      ok: true,
      faqs: [...customFaqs, ...DEFAULT_FAQS],
      customFaqs,
    });
  } catch (err) {
    console.warn("[api/admin/faqs GET] fallback:", err);
    return NextResponse.json({ ok: true, faqs: DEFAULT_FAQS, customFaqs: [] });
  }
}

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

  const parsed = faqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Check FAQ fields." },
      { status: 400 }
    );
  }

  const keywords =
    parsed.data.keywords.length > 0
      ? parsed.data.keywords
      : parsed.data.question
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter((w) => w.length > 2)
          .slice(0, 10);

  const ref = admin.db.collection("faqs").doc();
  await ref.set({
    question: parsed.data.question,
    answer: parsed.data.answer,
    category: parsed.data.category || "General",
    keywords,
    createdBy: auth.email,
    createdAt: FieldValue.serverTimestamp(),
  });

  return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
}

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
  const id = searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json({ error: "FAQ ID is required." }, { status: 400 });
  }

  await admin.db.collection("faqs").doc(id).delete();
  return NextResponse.json({ ok: true, id });
}
