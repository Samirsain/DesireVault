import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVisitorId } from "@/lib/auth";
import { verifyRazorpayPaymentSignature } from "@/lib/crypto";
import { processVerifiedPaymentWebhook } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

const RazorpayVerifySchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = RazorpayVerifySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification payload" }, { status: 400 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      return NextResponse.json({ error: "Razorpay not configured" }, { status: 503 });
    }

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
    const visitorId = await getVisitorId();

    const order = await prisma.transaction.findUnique({ where: { id: orderId } });
    if (!order || order.providerOrderId !== razorpayOrderId) {
      return NextResponse.json({ error: "Order mismatch" }, { status: 404 });
    }

    if (!visitorId || order.visitorSessionId !== visitorId) {
      return NextResponse.json({ error: "Session mismatch" }, { status: 403 });
    }

    // 1. Verify Razorpay cryptographic signature
    if (
      !verifyRazorpayPaymentSignature(
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        keySecret
      )
    ) {
      return NextResponse.json({ error: "Invalid Razorpay payment signature" }, { status: 401 });
    }

    // 2. Independently verify payment status from Razorpay server API
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rpRes = await fetch(`https://api.razorpay.com/v1/payments/${razorpayPaymentId}`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!rpRes.ok) {
      return NextResponse.json({ error: "Unable to verify payment with gateway" }, { status: 502 });
    }
    const rpPay = (await rpRes.json()) as {
      status?: string;
      order_id?: string;
      amount?: number;
      currency?: string;
      method?: string;
    };

    if (
      rpPay.order_id !== razorpayOrderId ||
      (rpPay.status !== "captured" && rpPay.status !== "authorized")
    ) {
      return NextResponse.json({ error: "Payment not captured by Razorpay" }, { status: 402 });
    }

    const result = await processVerifiedPaymentWebhook({
      event: "payment.captured",
      provider: "RAZORPAY",
      providerOrderId: razorpayOrderId,
      providerPaymentId: razorpayPaymentId,
      paymentMethod: (rpPay.method || "RAZORPAY").toUpperCase(),
      amountPaise: rpPay.amount ?? 0,
      currency: (rpPay.currency || order.currency).toUpperCase(),
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ ok: true, status: "PAID" });
  } catch (err) {
    console.error("Razorpay verify error:", err);
    return NextResponse.json({ error: "Payment verification failed" }, { status: 500 });
  }
}

