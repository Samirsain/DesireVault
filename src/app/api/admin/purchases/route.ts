import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PurchaseInput } from "@/lib/purchase-input";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function GET() {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const purchases = await prisma.purchase.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json({ purchases });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const parsed = PurchaseInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid purchase" }, { status: 400 });
  }
  const { status = "VERIFIED", orderRef, location, note } = parsed.data;
  try {
    const purchase = await prisma.purchase.create({
      data: {
        status,
        orderRef: orderRef || null,
        location: location || null,
        note: note || null,
        verifiedAt: status === "VERIFIED" ? new Date() : null,
      },
    });
    return NextResponse.json({ purchase }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "That order reference is already recorded." }, { status: 409 });
  }
}
