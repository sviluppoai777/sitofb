import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/server/firebaseAdmin";

async function verifyMfaAndAdmin(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!idToken) return { ok: false as const, code: 401, msg: "Missing token" };

  const decoded = await getAdminAuth().verifyIdToken(idToken);
  const second = (decoded as any).firebase?.sign_in_second_factor;
  const isAdmin = !!(decoded as any).isAdmin;

  if (second !== "totp") return { ok: false as const, code: 403, msg: "TOTP required" };
  if (!isAdmin) return { ok: false as const, code: 403, msg: "Admin only" };
  return { ok: true as const, uid: decoded.uid };
}

export async function POST(req: NextRequest) {
  try {
    const check = await verifyMfaAndAdmin(req);
    if (!check.ok) return NextResponse.json({ error: check.msg }, { status: check.code });

    // ... perform secure admin action here ...
    return NextResponse.json({ ok: true, message: "Secure admin action executed", uid: check.uid });
  } catch (err: any) {
    console.error("/api/admin/secure-action error:", err);
    return NextResponse.json({ error: "Unexpected error" }, { status: 500 });
  }
}
