import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    const decoded = await getAdminAuth().verifyIdToken(token);

    if (decoded.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { email, displayName, role } = body as {
      email: string;
      displayName: string;
      role: string;
    };

    if (!email || !role || !["admin", "operator"].includes(role)) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const userRecord = await getAdminAuth().createUser({
      email,
      displayName: displayName || undefined,
    });

    await getAdminAuth().setCustomUserClaims(userRecord.uid, { role });

    await getAdminDb()
      .collection("users")
      .doc(userRecord.uid)
      .set({
        email,
        displayName: displayName || "",
        role,
        active: true,
        createdAt: FieldValue.serverTimestamp(),
      });

    const setupLink = await getAdminAuth().generatePasswordResetLink(email);

    return NextResponse.json({ uid: userRecord.uid, setupLink });
  } catch (error: unknown) {
    console.error("Error creating user:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: string }).code === "auth/email-already-exists"
    ) {
      return NextResponse.json(
        { error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
