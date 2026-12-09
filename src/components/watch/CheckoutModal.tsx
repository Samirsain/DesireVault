"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Tab, TabList } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { calculateDiscountPercent, formatPrice, qualityLabel } from "@/lib/format";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

type PaymentMethod = "UPI" | "CARD" | "NETBANKING" | "WALLET";

interface CheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  video: {
    id: string;
    slug: string;
    title: string;
    originalPricePaise: number;
    discountedPricePaise: number;
    currency: string;
    quality: string;
  };
  brandName: string;
  onUnlocked: (accessLink: string | null) => void;
}

export function CheckoutModal({
  open,
  onOpenChange,
  video,
  brandName,
  onUnlocked,
}: CheckoutModalProps) {
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [upiId, setUpiId] = useState("");
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");
  const [step, setStep] = useState<"select" | "sandbox" | "verifying" | "failed">("select");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeOrder, setActiveOrder] = useState<{
    orderId: string;
    orderNumber: string;
    provider: "RAZORPAY" | "SANDBOX";
    providerOrderId: string;
    razorpayKeyId?: string | null;
    amountPaise: number;
    currency: string;
  } | null>(null);

  const discount = calculateDiscountPercent(video.originalPricePaise, video.discountedPricePaise);

  async function pollOrderUntilVerified(orderId: string) {
    setStep("verifying");
    for (let i = 0; i < 12; i++) {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          status: string;
          unlocked?: boolean;
          accessLink?: string | null;
          failureReason?: string | null;
        };
        if (data.status === "PAID" && data.unlocked) {
          toast.success("Payment verified! Full video unlocked.");
          onUnlocked(data.accessLink || null);
          onOpenChange(false);
          setStep("select");
          return;
        }
        if (data.status === "FAILED") {
          setErrorMsg(data.failureReason || "Transaction declined.");
          setStep("failed");
          return;
        }
      }
      await new Promise((r) => setTimeout(r, 450));
    }
    setErrorMsg("Payment verification timed out. If charged, contact support with order ID.");
    setStep("failed");
  }

  async function loadRazorpayScript(): Promise<boolean> {
    if (window.Razorpay) return true;
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  async function handleStartCheckout() {
    setErrorMsg(null);
    setStep("verifying");
    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoId: video.id,
          paymentMethod: method,
          buyerEmail: buyerEmail.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to initiate checkout.");
        setStep("failed");
        return;
      }

      setActiveOrder(data);

      if (data.provider === "RAZORPAY" && data.razorpayKeyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          setErrorMsg("Unable to load Razorpay payment interface.");
          setStep("failed");
          return;
        }

        const rzp = new window.Razorpay({
          key: data.razorpayKeyId,
          amount: data.amountPaise,
          currency: data.currency,
          name: brandName,
          description: video.title,
          order_id: data.providerOrderId,
          prefill: buyerEmail ? { email: buyerEmail } : undefined,
          theme: { color: "#9E2248" },
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            setStep("verifying");
            const verifyRes = await fetch("/api/payments/razorpay-verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            if (!verifyRes.ok) {
              const vErr = await verifyRes.json();
              setErrorMsg(vErr.error || "Server signature verification failed.");
              setStep("failed");
              return;
            }
            await pollOrderUntilVerified(data.orderId);
          },
          modal: {
            ondismiss: () => setStep("select"),
          },
        });
        rzp.open();
        return;
      }

      setStep("sandbox");
    } catch {
      setErrorMsg("Network error creating order.");
      setStep("failed");
    }
  }

  async function completeSandboxGateway(outcome: "SUCCESS" | "FAILED") {
    if (!activeOrder) return;
    setStep("verifying");
    try {
      const res = await fetch("/api/payments/sandbox-gateway", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: activeOrder.orderId,
          outcome,
          paymentMethod: method,
          failureReason:
            outcome === "FAILED"
              ? `Test ${method} authorization declined by sandbox simulator`
              : undefined,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        setErrorMsg(d.error || "Gateway simulation error.");
        setStep("failed");
        return;
      }
      await pollOrderUntilVerified(activeOrder.orderId);
    } catch {
      setErrorMsg("Gateway communication failed.");
      setStep("failed");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) {
          setStep("select");
          setErrorMsg(null);
        }
        onOpenChange(val);
      }}
    >
      <DialogContent className="sm:max-w-lg bg-white border-black/10 text-[#1A1417] p-0 overflow-hidden rounded-3xl shadow-2xl">
        <div className="p-6 pb-4 border-b border-black/8 bg-gradient-to-r from-[#F9EDF1] to-white">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#9E2248]">
                <Lock className="size-3" /> Instant Express Checkout
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold">
                No Account Needed
              </span>
            </div>
            <DialogTitle className="font-serif text-xl sm:text-2xl pt-1 text-left text-[#1A1417]">
              {video.title}
            </DialogTitle>
            <DialogDescription className="text-left text-xs text-[#615459]">
              {qualityLabel(video.quality)} · Instant encrypted stream access after server verification
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 flex items-baseline justify-between rounded-2xl bg-white border border-black/8 px-4 py-3 shadow-xs">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#615459]">Total Payable</p>
              <div className="flex items-baseline gap-2.5 mt-0.5">
                <span className="text-2xl font-bold tabular-nums text-[#1A1417]">
                  {formatPrice(video.discountedPricePaise, video.currency)}
                </span>
                {discount > 0 && (
                  <span className="text-sm text-[#8D7F85] line-through tabular-nums">
                    {formatPrice(video.originalPricePaise, video.currency)}
                  </span>
                )}
              </div>
            </div>
            {discount > 0 && (
              <span className="rounded-full bg-[#9E2248] px-2.5 py-1 text-xs font-bold text-white">
                SAVE {discount}%
              </span>
            )}
          </div>
        </div>

        <div className="p-6 bg-white">
          {step === "select" && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#615459]">
                  Select Payment Method
                </p>
                <TabList
                  value={method}
                  onChange={(val) => setMethod(val as PaymentMethod)}
                  layout="fill"
                  size="sm"
                  hasDivider
                >
                  <Tab value="UPI" label="UPI" icon={<Smartphone className="size-3.5" />} />
                  <Tab value="CARD" label="Card" icon={<CreditCard className="size-3.5" />} />
                  <Tab
                    value="NETBANKING"
                    label="Bank"
                    icon={<Building2 className="size-3.5" />}
                  />
                  <Tab value="WALLET" label="Wallet" icon={<Wallet className="size-3.5" />} />
                </TabList>

                {method === "UPI" && (
                  <div className="rounded-xl border border-black/8 bg-[#FAF7F5] p-3.5 space-y-2.5">
                    <p className="text-xs text-[#615459]">
                      Pay instantly via Google Pay, PhonePe, Paytm, BHIM, or any UPI app.
                    </p>
                    <TextInput
                      label="UPI ID (Optional)"
                      isLabelHidden
                      placeholder="Optional UPI ID (e.g. name@okaxis) or QR on next step"
                      value={upiId}
                      onChange={setUpiId}
                      width="100%"
                    />
                  </div>
                )}

                {method === "CARD" && (
                  <div className="rounded-xl border border-black/8 bg-[#FAF7F5] p-3.5 text-xs text-[#615459]">
                    Supports Visa, Mastercard, RuPay, and Amex Debit/Credit cards via 3D Secure.
                  </div>
                )}

                {method === "NETBANKING" && (
                  <div className="rounded-xl border border-black/8 bg-[#FAF7F5] p-3.5 space-y-2">
                    <p className="text-xs text-[#615459]">Select major supported bank:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank"].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setSelectedBank(b)}
                          className={`rounded-lg border px-2.5 py-2 text-xs text-left font-medium transition ${
                            selectedBank === b
                              ? "border-[#9E2248] bg-[#F9EDF1] text-[#841A3B]"
                              : "border-black/10 bg-white text-[#615459] hover:text-[#1A1417]"
                          }`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {method === "WALLET" && (
                  <div className="rounded-xl border border-black/8 bg-[#FAF7F5] p-3.5 text-xs text-[#615459]">
                    Pay with PhonePe Wallet, Paytm, Amazon Pay, or Mobikwik.
                  </div>
                )}
              </div>

              <TextInput
                type="email"
                label="Email for Private Access Backup"
                isOptional
                placeholder="Optional — instant unlock happens directly on screen"
                value={buyerEmail}
                onChange={setBuyerEmail}
                width="100%"
              />

              <Button
                variant="primary"
                size="lg"
                width="100%"
                label={`Continue to Pay ${formatPrice(video.discountedPricePaise, video.currency)}`}
                onClick={handleStartCheckout}
              />

              <p className="text-[11px] text-center text-[#615459] flex items-center justify-center gap-1.5">
                <ShieldCheck className="size-3.5 text-emerald-600" />
                Verified server webhook unlock · Zero registration required
              </p>
            </div>
          )}

          {step === "sandbox" && activeOrder && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <Banner
                status="warning"
                title={`Gateway Sandbox Verification · ${activeOrder.orderNumber}`}
                description={`Razorpay live keys are not set in .env.local, so this order uses the verified HMAC-SHA256 webhook gateway simulator (${method}${
                  method === "NETBANKING" ? ` · ${selectedBank}` : ""
                }).`}
                container="card"
              />

              <div className="space-y-2.5">
                <Button
                  variant="primary"
                  size="lg"
                  width="100%"
                  icon={<CheckCircle2 className="size-4" />}
                  label={`Authorize & Verify ${formatPrice(
                    activeOrder.amountPaise,
                    activeOrder.currency
                  )}`}
                  onClick={() => completeSandboxGateway("SUCCESS")}
                />
                <Button
                  variant="secondary"
                  size="md"
                  width="100%"
                  label="Simulate Declined / Failed Payment"
                  onClick={() => completeSandboxGateway("FAILED")}
                />
              </div>
            </motion.div>
          )}

          {step === "verifying" && (
            <div className="py-10 text-center space-y-4">
              <div className="mx-auto size-12 rounded-full border-2 border-[#9E2248] border-t-transparent animate-spin" />
              <div className="space-y-1">
                <h4 className="font-serif text-lg font-semibold text-[#1A1417]">
                  Verifying Payment Signature
                </h4>
                <p className="text-xs text-[#615459]">
                  Confirming webhook authorization and minting your encrypted video access link...
                </p>
              </div>
            </div>
          )}

          {step === "failed" && (
            <div className="py-6 text-center space-y-4">
              <div className="mx-auto size-12 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                <XCircle className="size-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-serif text-lg font-semibold text-[#1A1417]">
                  Payment Not Completed
                </h4>
                <p className="text-xs text-[#615459]">{errorMsg}</p>
              </div>
              <Button
                variant="primary"
                size="lg"
                width="100%"
                label="Try Another Payment Method"
                onClick={() => setStep("select")}
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
