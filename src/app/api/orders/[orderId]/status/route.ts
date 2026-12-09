import { NextRequest, NextResponse } from "next/server";
import { appendPurchaseToCookie, getVisitorId } from "@/lib/auth";
import { generateOpaqueToken, hashToken, signVideoStreamToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;
  const visitorId = await getVisitorId();

  const tx = await prisma.transaction.findUnique({
    where: { id: orderId },
  });

  if (!tx) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Only the originating visitor session may claim cookies & access links
  const isOwner = Boolean(visitorId && tx.visitorSessionId === visitorId);

  if (tx.status !== "PAID" || !isOwner) {
    return NextResponse.json({
      orderId: tx.id,
      orderNumber: tx.orderNumber,
      status: tx.status,
      failureReason: tx.failureReason,
      verifiedAt: tx.verifiedAt,
    });
  }

  await appendPurchaseToCookie(tx.id);

  let accessLink: string | null = null;
  if (!tx.accessTokenHash) {
    const rawAccessToken = generateOpaqueToken(32);
    const updated = await prisma.transaction.updateMany({
      where: { id: tx.id, accessTokenHash: null },
      data: { accessTokenHash: hashToken(rawAccessToken) },
    });
    if (updated.count === 1) {
      accessLink = `/watch/${tx.videoSlugSnap}?access=${encodeURIComponent(rawAccessToken)}`;
    }
  }

  const streamToken =
    tx.videoId &&
    signVideoStreamToken(
      {
        videoId: tx.videoId,
        txId: tx.id,
        visitorId: visitorId || "verified",
      },
      600
    );

  return NextResponse.json({
    orderId: tx.id,
    orderNumber: tx.orderNumber,
    status: tx.status,
    verifiedAt: tx.verifiedAt,
    unlocked: true,
    accessLink,
    streamUrl: streamToken ? `/api/media/stream?token=${encodeURIComponent(streamToken)}` : null,
  });
}

