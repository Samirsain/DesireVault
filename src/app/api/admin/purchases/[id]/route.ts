import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PurchaseInput } from "@/lib/purchase-input";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const { id } = await params;
  const parsed = PurchaseInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid purchase" }, { status: 400 });
  }
  const existing = await prisma.purchase.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Purchase not found" }, { status: 404 });

  const { status, orderRef, location, note } = parsed.data;
  // verifiedAt is set only on the transition to VERIFIED, and cleared when it leaves VERIFIED.
  const verifiedAt =
    status === undefined
      ? undefined
      : status === "VERIFIED"
        ? (existing.verifiedAt ?? new Date())
        : null;
  try {
    const purchase = await prisma.purchase.update({
      where: { id },
      data: {
        ...(status !== undefined && { status, verifiedAt }),
        ...(orderRef !== undefined && { orderRef: orderRef || null }),
        ...(location !== undefined && { location: location || null }),
        ...(note !== undefined && { note: note || null }),
      },
    });
    return NextResponse.json({ purchase });
  } catch {
    return NextResponse.json({ error: "That order reference is already recorded." }, { status: 409 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  const { id } = await params;
  await prisma.purchase.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
