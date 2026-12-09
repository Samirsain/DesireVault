import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVisitorId } from "@/lib/auth";
import { generateOpaqueToken, signWebhookBody, verifyWebhookSignature } from "@/lib/crypto";
import { processVerifiedPaymentWebhook } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

const SandboxActionSchema = z.object({
  orderId: z.string().min(1),
  outcome: z.enum(["SUCCESS", "FAILED"]),
  paymentMethod: z.enum(["UPI", "CARD", "NETBANKING", "WALLET"]),
  failureReason: z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = SandboxActionSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid gateway payload" }, { status: 400 });
    }

    const visitorId = await getVisitorId();
    const order = await prisma.transaction.findUnique({
      where: { id: parsed.data.orderId },
    });

    if (!order || order.provider !== "SANDBOX" || !order.providerOrderId) {
      return NextResponse.json({ error: "Sandbox order not found" }, { status: 404 });
    }

    if (!visitorId || order.visitorSessionId !== visitorId) {
      return NextResponse.json({ error: "Session mismatch for checkout order" }, { status: 403 });
    }

    const eventPayload = {
      event: parsed.data.outcome === "SUCCESS" ? ("payment.captured" as const) : ("payment.failed" as const),
      providerOrderId: order.providerOrderId,
      providerPaymentId: `pay_sbx_${generateOpaqueToken(10)}`,
      paymentMethod: parsed.data.paymentMethod,
      amountPaise: order.amountPaise,
      currency: order.currency,
      failureReason:
        parsed.data.outcome === "FAILED"
          ? parsed.data.failureReason || "Transaction declined by test bank/UPI simulator"
          : undefined,
    };

    // Route through genuine HMAC-SHA256 webhook signature creation + verification
    const rawWebhookJson = JSON.stringify(eventPayload);
    const sig = signWebhookBody(rawWebhookJson);
    if (!verifyWebhookSignature(rawWebhookJson, sig)) {
      return NextResponse.json({ error: "Webhook signature verification failed" }, { status: 500 });
    }

    const result = await processVerifiedPaymentWebhook({
      ...eventPayload,
      provider: "SANDBOX",
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      ok: true,
      orderId: order.id,
      status: result.transaction?.status || "PENDING",
    });
  } catch (err) {
    console.error("Sandbox gateway error:", err);
    return NextResponse.json({ error: "Gateway simulation failed" }, { status: 500 });
  }
}

