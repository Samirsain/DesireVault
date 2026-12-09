import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureVisitorIdCookie, getAgeVerificationState } from "@/lib/auth";
import { generateOpaqueToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { getSiteSettings, isRazorpayConfigured } from "@/lib/settings";

const CreateOrderSchema = z.object({
  videoId: z.string().min(1),
  paymentMethod: z.enum(["UPI", "CARD", "NETBANKING", "WALLET"]).default("UPI"),
  buyerEmail: z
    .string()
    .trim()
    .email()
    .optional()
    .or(z.literal("")),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = CreateOrderSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout request", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const { videoId, paymentMethod, buyerEmail } = parsed.data;
    const [video, settings] = await Promise.all([
      prisma.video.findUnique({ where: { id: videoId } }),
      getSiteSettings(),
    ]);

    if (!video || !video.isEnabled) {
      return NextResponse.json({ error: "Video is unavailable for purchase" }, { status: 404 });
    }

    if (video.isAdultRestricted) {
      const age = await getAgeVerificationState();
      if (!age.verified || age.blocked) {
        return NextResponse.json(
          { error: "18+ age verification is required before checkout" },
          { status: 403 }
        );
      }
    }

    const visitorSessionId = await ensureVisitorIdCookie();
    const orderNumber = `DV-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${generateOpaqueToken(4).toUpperCase()}`;

    const useRazorpay =
      settings.paymentGatewayMode === "RAZORPAY" && isRazorpayConfigured();

    let provider: "RAZORPAY" | "SANDBOX" = "SANDBOX";
    let providerOrderId = `ord_sbx_${generateOpaqueToken(12)}`;

    if (useRazorpay) {
      const keyId = process.env.RAZORPAY_KEY_ID!;
      const keySecret = process.env.RAZORPAY_KEY_SECRET!;
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

      const rpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          amount: video.discountedPricePaise,
          currency: video.currency,
          receipt: orderNumber,
          notes: {
            videoId: video.id,
            videoSlug: video.slug,
          },
        }),
      });

      if (!rpRes.ok) {
        return NextResponse.json(
          { error: "Unable to initialize Razorpay order. Check gateway credentials." },
          { status: 502 }
        );
      }

      const rpOrder = (await rpRes.json()) as { id: string };
      provider = "RAZORPAY";
      providerOrderId = rpOrder.id;
    }

    const transaction = await prisma.transaction.create({
      data: {
        orderNumber,
        videoId: video.id,
        videoTitleSnap: video.title,
        videoSlugSnap: video.slug,
        amountPaise: video.discountedPricePaise,
        currency: video.currency,
        status: "PENDING",
        paymentMethod,
        provider,
        providerOrderId,
        buyerEmail: buyerEmail || null,
        visitorSessionId,
      },
    });

    return NextResponse.json({
      orderId: transaction.id,
      orderNumber: transaction.orderNumber,
      provider,
      providerOrderId,
      razorpayKeyId: provider === "RAZORPAY" ? process.env.RAZORPAY_KEY_ID : null,
      amountPaise: transaction.amountPaise,
      currency: transaction.currency,
      paymentMethod,
      videoTitle: video.title,
    });
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json({ error: "Failed to initiate checkout" }, { status: 500 });
  }
}

