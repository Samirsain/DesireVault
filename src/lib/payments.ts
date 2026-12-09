import { prisma } from "@/lib/prisma";

export interface VerifiedWebhookEvent {
  event: "payment.captured" | "payment.failed";
  provider: "RAZORPAY" | "SANDBOX";
  providerOrderId: string;
  providerPaymentId: string;
  paymentMethod?: string;
  amountPaise: number;
  currency: string;
  failureReason?: string;
}

export async function processVerifiedPaymentWebhook(payload: VerifiedWebhookEvent) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.transaction.findUnique({
      where: { providerOrderId: payload.providerOrderId },
    });

    if (!order) {
      return { ok: false as const, status: 404, error: "Order not found" };
    }

    // Idempotency guard: never re-process an already settled payment
    if (order.status === "PAID") {
      return { ok: true as const, idempotent: true, transaction: order };
    }

    if (payload.providerPaymentId) {
      const duplicatePayment = await tx.transaction.findUnique({
        where: { providerPaymentId: payload.providerPaymentId },
      });
      if (duplicatePayment && duplicatePayment.id !== order.id) {
        return { ok: true as const, idempotent: true, transaction: duplicatePayment };
      }
    }

    if (payload.event === "payment.captured") {
      if (
        payload.amountPaise !== order.amountPaise ||
        payload.currency.toUpperCase() !== order.currency.toUpperCase()
      ) {
        const failed = await tx.transaction.update({
          where: { id: order.id },
          data: {
            status: "FAILED",
            failureReason: "Amount or currency mismatch during server verification",
          },
        });
        return {
          ok: false as const,
          status: 400,
          error: "Amount mismatch",
          transaction: failed,
        };
      }

      const updated = await tx.transaction.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          providerPaymentId: payload.providerPaymentId,
          paymentMethod: payload.paymentMethod || order.paymentMethod,
          verifiedAt: new Date(),
          accessExpiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365), // 1 year access
          failureReason: null,
        },
      });

      return { ok: true as const, idempotent: false, transaction: updated };
    }

    // payment.failed
    if (order.status === "FAILED") {
      return { ok: true as const, idempotent: true, transaction: order };
    }

    const failed = await tx.transaction.update({
      where: { id: order.id },
      data: {
        status: "FAILED",
        providerPaymentId: payload.providerPaymentId || null,
        paymentMethod: payload.paymentMethod || order.paymentMethod,
        failureReason: payload.failureReason || "Payment declined by gateway",
      },
    });

    return { ok: true as const, idempotent: false, transaction: failed };
  });
}

