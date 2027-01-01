import type { DecodedIdToken } from "firebase-admin/auth";
import { NextResponse } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import {
  getAllowedCollegeDomain,
  getMissingAdminFirebaseKeys,
  isAdminEmailServer,
  isEmailAllowedForDomain,
  isPrimaryOwnerEmail,
} from "@/lib/env";
import type { UserRole } from "@/lib/types";

const ROLE_RANK: Record<UserRole, number> = {
  student: 1,
  mentor: 2,
  admin: 3,
  owner: 4,
};

export interface AuthCheckSuccess {
  ok: true;
  token: DecodedIdToken;
  email: string;
  role: UserRole;
  isPrimaryOwner: boolean;
  isAdmin: boolean;
  isMentorOrAdmin: boolean;
}

export interface AuthCheckFailure {
  ok: false;
  response: NextResponse;
}

export async function verifyRequestUser(
  request: Request,
  options?: {
    requireAdmin?: boolean;
    requireMentor?: boolean;
    minRole?: UserRole;
    enforceDomain?: boolean;
  }
): Promise<AuthCheckSuccess | AuthCheckFailure> {
  const admin = getFirebaseAdmin();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Server sign-in is not set up yet.",
          missingKeys: getMissingAdminFirebaseKeys(),
        },
        { status: 503 }
      ),
    };
  }

  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Please sign in first to continue." },
        { status: 401 }
      ),
    };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Please sign in first to continue." },
        { status: 401 }
      ),
    };
  }

  let decoded: DecodedIdToken;
  try {
    decoded = await admin.auth.verifyIdToken(idToken, true);
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Your session expired. Please sign in again." },
        { status: 401 }
      ),
    };
  }

  const email = (decoded.email || "").trim().toLowerCase();
  if (!email) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "A verified email address is required." },
        { status: 403 }
      ),
    };
  }

  const isPrimaryOwner =
    isPrimaryOwnerEmail(email) && decoded.email_verified === true;
  const isAllowlistedAdmin =
    !isPrimaryOwner && isAdminEmailServer(email) && decoded.email_verified === true;

  // Read authoritative role from Firestore users/{uid} (never trust client claims!)
  let role: UserRole = isPrimaryOwner ? "owner" : isAllowlistedAdmin ? "admin" : "student";
  if (!isPrimaryOwner && !isAllowlistedAdmin && decoded.email_verified === true) {
    try {
      const userSnap = await admin.db.collection("users").doc(decoded.uid).get();
      if (userSnap.exists) {
        const storedRole = userSnap.data()?.role;
        if (storedRole === "owner" || storedRole === "admin" || storedRole === "mentor") {
          role = storedRole;
        }
      }
    } catch (err) {
      console.warn("[auth-server] Failed reading role doc:", err);
    }
  }

  const isAdmin = role === "admin" || role === "owner";
  const isMentorOrAdmin = role === "mentor" || role === "admin" || role === "owner";

  const requiredRole: UserRole | null = options?.minRole
    ? options.minRole
    : options?.requireAdmin
      ? "admin"
      : options?.requireMentor
        ? "mentor"
        : null;

  if (requiredRole && ROLE_RANK[role] < ROLE_RANK[requiredRole]) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            requiredRole === "admin"
              ? "Admin access is required for this action."
              : "Mentor or Admin access is required for this action.",
        },
        { status: 403 }
      ),
    };
  }

  if (options?.enforceDomain !== false && !isPrimaryOwner && !isAdmin) {
    if (!decoded.email_verified) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Your Google email address must be verified." },
          { status: 403 }
        ),
      };
    }
    if (!isEmailAllowedForDomain(email, { isServer: true })) {
      const domain = getAllowedCollegeDomain();
      return {
        ok: false,
        response: NextResponse.json(
          {
            error: `Please sign in with your official @${domain} Google account.`,
            code: "DOMAIN_NOT_ALLOWED",
          },
          { status: 403 }
        ),
      };
    }
  }

  return {
    ok: true,
    token: decoded,
    email,
    role,
    isPrimaryOwner,
    isAdmin,
    isMentorOrAdmin,
  };
}
