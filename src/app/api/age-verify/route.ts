import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setAgeVerifiedCookie } from "@/lib/auth";

const ConfirmSchema = z.object({ confirm: z.literal(true) });

export async function POST(req: NextRequest) {
  if (!ConfirmSchema.safeParse(await req.json().catch(() => null)).success) {
    return NextResponse.json({ error: "Age confirmation is required." }, { status: 400 });
  }
  await setAgeVerifiedCookie();
  return NextResponse.json({ ok: true });
}
