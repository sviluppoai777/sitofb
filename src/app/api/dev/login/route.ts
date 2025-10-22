import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/server/firebaseAdmin";

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not allowed in production" }, { status: 403 });
  }

  try {
    const { email, password } = await req.json();
    if (!email) return NextResponse.json({ error: "Missing email" }, { status: 400 });

    const auth = getAdminAuth();
    let uid: string;
    try {
      const u = await auth.getUserByEmail(email);
      uid = u.uid;
    } catch (e: any) {
      if (e?.errorInfo?.code === "auth/user-not-found") {
        const created = await auth.createUser({ email, password: password || "DevP@ssw0rd!", emailVerified: true, displayName: "Dev Admin" });
        uid = created.uid;
      } else {
        throw e;
      }
    }

    await auth.updateUser(uid, { emailVerified: true });
    await auth.setCustomUserClaims(uid, { isAdmin: true });

    const customToken = await auth.createCustomToken(uid);
    return NextResponse.json({ token: customToken });
  } catch (err) {
    console.error("/api/dev/login error", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
