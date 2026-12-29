import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { submissionRequestSchema } from "@/lib/validation";
import { sendSubmissionNotification } from "@/lib/mailer";
import { parseTinkercadUrl } from "@/lib/tinkercad";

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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = submissionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please fix the validation errors in your submission.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { type, payload } = parsed.data;

  // Extra defense-in-depth sanitization for Skunkworks Tinkercad URL
  const sanitizedPayload =
    type === "skunkworks"
      ? {
          ...payload,
          tinkercadUrl: payload.tinkercadUrl
            ? parseTinkercadUrl(payload.tinkercadUrl).openUrl || ""
            : "",
        }
      : payload;

  const uid = auth.token.uid;
  const userEmail = auth.email;
  const userName =
    (typeof auth.token.name === "string" && auth.token.name.trim()) ||
    userEmail.split("@")[0];

  const docRef = admin.db.collection("submissions").doc();

  await docRef.set({
    type,
    status: "pending",
    starsAwarded: 0,
    published: false,
    userId: uid,
    userEmail,
    userName,
    payload: sanitizedPayload,
    feedback: "",
    createdAt: FieldValue.serverTimestamp(),
    reviewedAt: null,
    reviewedBy: null,
  });

  // Email notification MUST NOT fail the submission if SMTP/Resend isn't configured
  const mailResult = await sendSubmissionNotification({
    submissionId: docRef.id,
    type,
    userName,
    userEmail,
    payload: sanitizedPayload,
  });

  return NextResponse.json(
    {
      ok: true,
      id: docRef.id,
      emailSent: mailResult.sent,
      emailNote: mailResult.sent ? null : mailResult.reason || "Email skipped",
    },
    { status: 201 }
  );
}
