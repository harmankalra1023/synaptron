export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { doubtCreateSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const auth = await verifyRequestUser(request, { enforceDomain: true });
  if (!auth.ok) return auth.response;

  const admin = getFirebaseAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: "Server sign-in is not set up yet." },
      { status: 503 }
    );
  }

  try {
    const col = admin.db.collection("doubts");
    const snap = auth.isMentorOrAdmin
      ? await col.orderBy("createdAt", "desc").limit(100).get()
      : await col.where("userId", "==", auth.token.uid).limit(50).get();

    const doubts = snap.docs
      .map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          userId: String(d.userId || ""),
          userEmail: String(d.userEmail || ""),
          userName: String(d.userName || "Student"),
          question: String(d.question || ""),
          category: typeof d.category === "string" ? d.category : "general",
          status:
            d.status === "answered"
              ? "answered"
              : d.status === "in_progress"
                ? "in_progress"
                : "pending",
          answer: typeof d.answer === "string" ? d.answer : "",
          answeredByName:
            typeof d.answeredByName === "string" ? d.answeredByName : null,
          publishedFaqId:
            typeof d.publishedFaqId === "string" ? d.publishedFaqId : null,
          createdAt: d.createdAt?.toDate?.()?.toISOString?.() ?? null,
          answeredAt: d.answeredAt?.toDate?.()?.toISOString?.() ?? null,
        };
      })
      .sort((a, b) => {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : Date.now();
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : Date.now();
        return tb - ta;
      });

    return NextResponse.json({ ok: true, doubts });
  } catch (err) {
    console.error("[api/doubts GET]", err);
    return NextResponse.json(
      { error: "Could not load doubts right now." },
      { status: 500 }
    );
  }
}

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = doubtCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Please check your question.",
      },
      { status: 400 }
    );
  }

  const userName =
    (typeof auth.token.name === "string" && auth.token.name.trim()) ||
    auth.email.split("@")[0];

  const ref = admin.db.collection("doubts").doc();
  await ref.set({
    userId: auth.token.uid,
    userEmail: auth.email,
    userName,
    question: parsed.data.question,
    category: parsed.data.category || "general",
    status: "pending",
    answer: "",
    answeredBy: null,
    answeredByName: null,
    publishedFaqId: null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    answeredAt: null,
  });

  return NextResponse.json({ ok: true, id: ref.id }, { status: 201 });
}
