import type { DecodedIdToken } from "firebase-admin/auth";
import { NextResponse } from "next/server";
import { getFirebaseAdmin } from "@/lib/firebase-admin";
import {
  getAllowedCollegeDomain,
  getMissingAdminFirebaseKeys,
  isAdminEmailServer,
  isEmailAllowedForDomain,
} from "@/lib/env";

export interface AuthCheckSuccess {
  ok: true;
  token: DecodedIdToken;
  email: string;
  isAdmin: boolean;
}

export interface AuthCheckFailure {
  ok: false;
  response: NextResponse;
}

export async function verifyRequestUser(
  request: Request,
  options?: { requireAdmin?: boolean; enforceDomain?: boolean }
): Promise<AuthCheckSuccess | AuthCheckFailure> {
  const admin = getFirebaseAdmin();
  if (!admin) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Server authentication is not configured yet.",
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
        { error: "Authentication required. Missing bearer token." },
        { status: 401 }
      ),
    };
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Empty token." },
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
        { error: "Invalid or expired session token. Please sign in again." },
        { status: 401 }
      ),
    };
  }

  const email = (decoded.email || "").trim().toLowerCase();
  if (!email) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Verified email address is required." },
        { status: 403 }
      ),
    };
  }

  const isAdmin = isAdminEmailServer(email) && decoded.email_verified === true;

  if (options?.requireAdmin && !isAdmin) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            "Access restricted. Verified Synaptron owner credentials are required.",
        },
        { status: 403 }
      ),
    };
  }

  if (options?.enforceDomain !== false && !isAdmin) {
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
    isAdmin,
  };
}
