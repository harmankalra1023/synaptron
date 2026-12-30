export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { verifyRequestUser } from "@/lib/auth-server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import { deriveLevel, writeAuditLog } from "@/lib/audit";
import { adminReviewSchema } from "@/lib/validation";

export async function POST(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = adminReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid review request.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { submissionId, action, starsAwarded, published, feedback } = parsed.data;
  const targetStatus = action === "approve" ? "approved" : "needs_revision";
  const effectiveStars = action === "approve" ? starsAwarded : 0;
  const effectivePublished = action === "approve" ? published : false;

  const submissionRef = admin.db.collection("submissions").doc(submissionId);

  try {
    const result = await admin.db.runTransaction(async (tx) => {
      const subSnap = await tx.get(submissionRef);
      if (!subSnap.exists) {
        throw new Error("SUBMISSION_NOT_FOUND");
      }

      const subData = subSnap.data() || {};
      const targetUserId = String(subData.userId || "");
      if (!targetUserId) {
        throw new Error("INVALID_SUBMISSION_OWNER");
      }

      const previousStars =
        typeof subData.starsAwarded === "number" ? subData.starsAwarded : 0;
      const delta = effectiveStars - previousStars;

      const userRef = admin.db.collection("users").doc(targetUserId);
      const userSnap = await tx.get(userRef);
      const currentBalance =
        userSnap.exists && typeof userSnap.data()?.synapStars === "number"
          ? (userSnap.data()!.synapStars as number)
          : 0;

      // Prevent going below zero if reducing an award manually
      const clampedNewBalance = Math.max(0, currentBalance + delta);
      const appliedDelta = clampedNewBalance - currentBalance;

      tx.update(submissionRef, {
        status: targetStatus,
        starsAwarded: effectiveStars,
        published: effectivePublished,
        feedback: feedback || "",
        reviewedBy: auth.email,
        reviewedAt: FieldValue.serverTimestamp(),
      });

      if (userSnap.exists) {
        if (appliedDelta !== 0) {
          tx.update(userRef, {
            synapStars: FieldValue.increment(appliedDelta),
            level: deriveLevel(clampedNewBalance),
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      } else {
        const initStars = Math.max(0, effectiveStars);
        tx.set(
          userRef,
          {
            uid: targetUserId,
            email: subData.userEmail || "",
            displayName: subData.userName || "Synaptron Member",
            photoURL: null,
            role: "student",
            synapStars: initStars,
            level: deriveLevel(initStars),
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      }

      if (delta !== 0) {
        const subTitle =
          subData.type === "uncharted"
            ? subData.payload?.title || "Uncharted submission"
            : subData.payload?.ideaPitch || "Skunkworks idea";

        const reason =
          previousStars === 0
            ? `Approved: ${subTitle}`
            : `Review adjustment (${previousStars} → ${effectiveStars}): ${subTitle}`;

        const txRef = admin.db.collection("starTransactions").doc();
        tx.set(txRef, {
          userId: targetUserId,
          submissionId,
          delta: appliedDelta,
          reason,
          awardedBy: auth.email,
          createdAt: FieldValue.serverTimestamp(),
        });

        const ledgerRef = admin.db.collection("synapstars_ledger").doc();
        tx.set(ledgerRef, {
          studentUid: targetUserId,
          studentName: String(subData.userName || subData.userEmail || "Member"),
          pointsDelta: appliedDelta,
          reason,
          submissionId,
          nominationId: null,
          awardedByUid: auth.token.uid,
          awardedByEmail: auth.email,
          createdAt: FieldValue.serverTimestamp(),
        });
      }

      return {
        userId: targetUserId,
        userName: String(subData.userName || subData.userEmail || "Member"),
        previousStars,
        starsAwarded: effectiveStars,
        delta: appliedDelta,
        newBalance: clampedNewBalance,
        level: deriveLevel(clampedNewBalance),
        status: targetStatus,
        published: effectivePublished,
      };
    });

    await writeAuditLog(admin.db, {
      action: `submission.${targetStatus}`,
      actorUid: auth.token.uid,
      actorEmail: auth.email,
      actorRole: auth.role,
      targetType: "submission",
      targetId: submissionId,
      summary: `${targetStatus} submission for ${result.userName} (${result.delta >= 0 ? "+" : ""}${result.delta} stars)`,
      meta: { starsAwarded: result.starsAwarded, published: result.published },
    });

    return NextResponse.json({ ok: true, result });
  } catch (error) {
    if (error instanceof Error && error.message === "SUBMISSION_NOT_FOUND") {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "INVALID_SUBMISSION_OWNER") {
      return NextResponse.json(
        { error: "Submission is missing a valid owner UID." },
        { status: 400 }
      );
    }
    console.error("[api/admin/review] Transaction error:", error);
    return NextResponse.json(
      { error: "Failed to complete review transaction." },
      { status: 500 }
    );
  }
}
