import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/crypto";
import { processVerifiedPaymentWebhook } from "@/lib/payments";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const razorpaySig = req.headers.get("x-razorpay-signature");
    const sandboxSig = req.headers.get("x-dv-webhook-signature");

    if (razorpaySig) {
      const rpSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      if (!rpSecret || !verifyWebhookSignature(rawBody, razorpaySig, rpSecret)) {
        return NextResponse.json({ error: "Invalid Razorpay webhook signature" }, { status: 401 });
      }

      const payload = JSON.parse(rawBody) as {
        event?: string;
        payload?: {
          payment?: {
            entity?: {
              id?: string;
              order_id?: string;
              amount?: number;
              currency?: string;
              method?: string;
              error_description?: string;
            };
          };
        };
      };

      const paymentEntity = payload.payload?.payment?.entity;
      if (!paymentEntity?.order_id || !paymentEntity?.id) {
        return NextResponse.json({ ok: true, ignored: true });
      }

      if (payload.event === "payment.captured" || payload.event === "order.paid") {
        const result = await processVerifiedPaymentWebhook({
          event: "payment.captured",
          provider: "RAZORPAY",
          providerOrderId: paymentEntity.order_id,
          providerPaymentId: paymentEntity.id,
          paymentMethod: (paymentEntity.method || "RAZORPAY").toUpperCase(),
          amountPaise: paymentEntity.amount ?? 0,
          currency: (paymentEntity.currency || "INR").toUpperCase(),
        });
        return NextResponse.json({ ok: result.ok, idempotent: result.idempotent });
      }

      if (payload.event === "payment.failed") {
        const result = await processVerifiedPaymentWebhook({
          event: "payment.failed",
          provider: "RAZORPAY",
          providerOrderId: paymentEntity.order_id,
          providerPaymentId: paymentEntity.id,
          paymentMethod: (paymentEntity.method || "RAZORPAY").toUpperCase(),
          amountPaise: paymentEntity.amount ?? 0,
          currency: (paymentEntity.currency || "INR").toUpperCase(),
          failureReason: paymentEntity.error_description || "Payment failed at gateway",
        });
        return NextResponse.json({ ok: result.ok, idempotent: result.idempotent });
      }

      return NextResponse.json({ ok: true, ignored: true });
    }

    if (!verifyWebhookSignature(rawBody, sandboxSig)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const body = JSON.parse(rawBody) as {
      event: "payment.captured" | "payment.failed";
      providerOrderId: string;
      providerPaymentId: string;
      paymentMethod?: string;
      amountPaise: number;
      currency: string;
      failureReason?: string;
    };

    const result = await processVerifiedPaymentWebhook({
      event: body.event,
      provider: "SANDBOX",
      providerOrderId: body.providerOrderId,
      providerPaymentId: body.providerPaymentId,
      paymentMethod: body.paymentMethod,
      amountPaise: body.amountPaise,
      currency: body.currency,
      failureReason: body.failureReason,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ ok: true, idempotent: result.idempotent });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}

