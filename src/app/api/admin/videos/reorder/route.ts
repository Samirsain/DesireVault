import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isAdminAuthenticated } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ReorderSchema = z.object({ ids: z.array(z.string().min(1).max(64)).min(1).max(500) });

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = ReorderSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid order" }, { status: 400 });

  await prisma.$transaction(
    parsed.data.ids.map((id, index) => prisma.video.updateMany({ where: { id }, data: { displayOrder: index } }))
  );
  return NextResponse.json({ ok: true });
}
