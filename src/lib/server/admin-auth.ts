import { type NextRequest, NextResponse } from "next/server";
import type { DecodedIdToken } from "firebase-admin/auth";
import { getAdminAuth } from "@/lib/firebase/admin";

type AdminRequestSuccess = {
  ok: true;
  token: DecodedIdToken;
};

type AdminRequestFailure = {
  ok: false;
  response: NextResponse<{ error: string }>;
};

export type AdminRequestResult = AdminRequestSuccess | AdminRequestFailure;

export async function requireAdminRequest(
  request: Pick<NextRequest, "headers">
): Promise<AdminRequestResult> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const idToken = authHeader.slice(7).trim();
  let decodedToken: DecodedIdToken;
  try {
    decodedToken = await getAdminAuth().verifyIdToken(idToken);
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 }
      ),
    };
  }

  if (decodedToken.role !== "admin") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      ),
    };
  }

  return { ok: true, token: decodedToken };
}
