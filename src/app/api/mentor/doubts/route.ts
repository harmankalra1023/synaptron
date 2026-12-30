export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { doubtAnswerSchema } from "@/lib/validation";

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

  const parsed = doubtAnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid answer input." },
      { status: 400 }
    );
  }

  const { doubtId, answer, publishAsFaq, faqCategory } = parsed.data;
  const doubtRef = admin.db.collection("doubts").doc(doubtId);
  const snap = await doubtRef.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Doubt not found." }, { status: 404 });
  }

  const doubtData = snap.data() || {};
  const answeredByName =
    (typeof auth.token.name === "string" && auth.token.name.trim()) ||
    auth.email.split("@")[0];

  let publishedFaqId: string | null =
    typeof doubtData.publishedFaqId === "string" ? doubtData.publishedFaqId : null;

  if (publishAsFaq && !publishedFaqId) {
    const questionText = String(doubtData.question || "").trim();
    const keywords = questionText
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .slice(0, 10);

    const faqRef = admin.db.collection("faqs").doc();
    await faqRef.set({
      question: questionText,
      answer,
      category: faqCategory || "General",
      keywords,
      createdBy: auth.email,
      createdAt: FieldValue.serverTimestamp(),
    });
    publishedFaqId = faqRef.id;
  }

  await doubtRef.update({
    status: "answered",
    answer,
    answeredBy: auth.email,
    answeredByName,
    publishedFaqId,
    answeredAt: FieldValue.serverTimestamp(),
  });

  return NextResponse.json({ ok: true, publishedFaqId });
}
