"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { CheckCircle2, ImagePlus, Loader2, Palette, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Badge } from "@/components/ui/badge";

interface SettingsPayload {
  brandName: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  defaultHeadline: string;
  defaultDescription: string;
  defaultCtaText: string;
  globalPromoBanner: string;
  defaultPreviewSeconds: number;
  socialProofEnabled: boolean;
  socialProofMode: "VERIFIED_ONLY" | "VERIFIED_OR_DEMO";
  socialProofIntervalSec: number;
  currency: "INR" | "USD";
  footerText: string;
  supportEmail: string;
  termsNote: string;
  paymentGatewayMode: "SANDBOX" | "RAZORPAY";
  ageVerificationMode: "DOB_ATTESTATION" | "STRICT_DOB_ID_HOOK";
}

export function AdminSettingsClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [capabilities, setCapabilities] = useState<{
    razorpayConfigured: boolean;
    storageDriver: string;
    cdnConfigured: boolean;
  } | null>(null);

  const [form, setForm] = useState<SettingsPayload>({
    brandName: "DesireVault",
    logoUrl: "/brand/logo-full.png",
    primaryColor: "#9E2248",
    secondaryColor: "#1A1417",
    accentColor: "#C83A65",
    defaultHeadline: "Unlock the Complete Experience",
    defaultDescription:
      "Get instant access to exclusive premium content. Watch in high quality and enjoy uninterrupted playback.",
    defaultCtaText: "UNLOCK FULL VIDEO NOW",
    globalPromoBanner: "LIMITED-TIME SPECIAL OFFER — INSTANT PRIVATE ACCESS",
    defaultPreviewSeconds: 30,
    socialProofEnabled: true,
    socialProofMode: "VERIFIED_ONLY",
    socialProofIntervalSec: 14,
    currency: "INR",
    footerText: "© 2026 DesireVault. Private Digital Content Delivery.",
    supportEmail: "concierge@desirevault.local",
    termsNote: "Instant digital delivery. Zero account registration required.",
    paymentGatewayMode: "SANDBOX",
    ageVerificationMode: "DOB_ATTESTATION",
  });

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/settings", { cache: "no-store" });
        if (!res.ok) throw new Error();
        const data = await res.json();
        setForm({
          ...data.settings,
          globalPromoBanner: data.settings.globalPromoBanner || "",
        });
        setCapabilities(data.capabilities);
      } catch {
        toast.error("Failed to load storefront settings");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", "LOGO");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data.publicUrl) throw new Error("Upload failed");
      setForm((prev) => ({ ...prev, logoUrl: data.publicUrl }));
      toast.success("Custom logo uploaded");
    } catch {
      toast.error("Unable to upload logo");
    } finally {
      setLogoUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          globalPromoBanner: form.globalPromoBanner.trim() || null,
          defaultPreviewSeconds: Number(form.defaultPreviewSeconds) || 30,
          socialProofIntervalSec: Number(form.socialProofIntervalSec) || 14,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Landing page & brand customization saved!");
      router.refresh();
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="h-96 rounded-2xl bg-black/5 animate-pulse" />;
  }

  return (
    <form onSubmit={handleSave} className="max-w-4xl">
      <VStack gap={6}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <VStack gap={1}>
            <Text size="sm" color="accent" weight="bold">
              STOREFRONT & BRAND CONTROLS
            </Text>
            <Heading level={1} type="display-2">
              Landing Page Customization
            </Heading>
          </VStack>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={saving}
            label={saving ? "Saving..." : "Save All Settings"}
          />
        </div>

        {/* Brand Identity & Colors */}
        <Card padding={5} elevation="low" width="100%">
          <VStack gap={4}>
            <VStack gap={1}>
              <HStack gap={2} vAlign="center">
                <Palette className="size-5 text-[#9E2248]" />
                <Heading level={2} type="display-3">
                  Brand Logo & Palette
                </Heading>
              </HStack>
              <Text size="sm" color="secondary">
                Customize your brand name, logo mark, and theme colors across every landing page.
              </Text>
            </VStack>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-black/10 bg-[#FAF7F5] p-4">
              <div className="flex items-center gap-4">
                <div className="h-12 px-3 rounded-xl bg-[#0D0A0C] border border-black/10 flex items-center">
                  <Image
                    src={form.logoUrl}
                    alt={form.brandName}
                    width={150}
                    height={36}
                    unoptimized
                    className="h-8 w-auto object-contain"
                  />
                </div>
                <div className="space-y-0.5">
                  <Text size="sm" weight="medium">
                    Active Brand Logo
                  </Text>
                  <p className="text-[11px] text-[#615459] font-mono">{form.logoUrl}</p>
                </div>
              </div>
              <HStack gap={2} vAlign="center">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-black/5">
                  {logoUploading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="size-3.5" />
                  )}
                  Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {form.logoUrl !== "/brand/logo-full.png" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    label="Reset Default"
                    onClick={() => setForm((p) => ({ ...p, logoUrl: "/brand/logo-full.png" }))}
                  />
                )}
              </HStack>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                label="Brand Name"
                value={form.brandName}
                onChange={(val) => setForm({ ...form, brandName: val })}
                width="100%"
              />
              <Selector
                label="Default Currency"
                value={form.currency}
                onChange={(v) => setForm({ ...form, currency: (v || "INR") as "INR" | "USD" })}
                options={[
                  { value: "INR", label: "INR (₹)" },
                  { value: "USD", label: "USD ($)" },
                ]}
                width="100%"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(
                [
                  ["primaryColor", "Primary Accent"],
                  ["secondaryColor", "Primary Ink"],
                  ["accentColor", "Highlight Accent"],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="flex items-end gap-2">
                  <input
                    type="color"
                    value={form[field]}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                    className="h-9 w-12 rounded-lg bg-white border border-black/15 cursor-pointer shrink-0"
                    aria-label={label}
                  />
                  <div className="flex-1">
                    <TextInput
                      label={label}
                      value={form[field]}
                      onChange={(val) => setForm({ ...form, [field]: val })}
                      width="100%"
                    />
                  </div>
                </div>
              ))}
            </div>
          </VStack>
        </Card>

        {/* Landing Copy & Preview Controls */}
        <Card padding={5} elevation="low" width="100%">
          <VStack gap={4}>
            <HStack gap={2} vAlign="center">
              <Sparkles className="size-5 text-[#9E2248]" />
              <Heading level={2} type="display-3">
                Default Sales Copy & Preview Controls
              </Heading>
            </HStack>

            <TextInput
              label="Default Landing Subheadline"
              value={form.defaultHeadline}
              onChange={(val) => setForm({ ...form, defaultHeadline: val })}
              width="100%"
            />
            <TextArea
              label="Default Description"
              rows={3}
              value={form.defaultDescription}
              onChange={(val) => setForm({ ...form, defaultDescription: val })}
              width="100%"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput
                label="Default CTA Button Text"
                value={form.defaultCtaText}
                onChange={(val) => setForm({ ...form, defaultCtaText: val })}
                width="100%"
              />
              <TextInput
                label="Default Preview Duration (Sec)"
                inputMode="numeric"
                value={String(form.defaultPreviewSeconds)}
                onChange={(val) =>
                  setForm({ ...form, defaultPreviewSeconds: Number(val) || 30 })
                }
                width="100%"
              />
            </div>
            <TextInput
              label="Global Promotional Offer Banner"
              value={form.globalPromoBanner}
              onChange={(val) => setForm({ ...form, globalPromoBanner: val })}
              width="100%"
            />
          </VStack>
        </Card>

        {/* Social Proof, Compliance & Gateway */}
        <Card padding={5} elevation="low" width="100%">
          <VStack gap={4}>
            <HStack gap={2} vAlign="center">
              <ShieldCheck className="size-5 text-[#9E2248]" />
              <Heading level={2} type="display-3">
                Social Proof, Payment Gateway & Age Policy
              </Heading>
            </HStack>

            <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-[#FAF7F5] p-4">
              <div>
                <Text size="sm" weight="semibold">
                  Floating Social Proof Popups
                </Text>
                <Text size="sm" color="secondary">
                  Show recent verified purchase activity on landing pages. Never fakes real orders.
                </Text>
              </div>
              <Switch
                label="Floating Social Proof Popups"
                isLabelHidden
                value={form.socialProofEnabled}
                onChange={(v) => setForm({ ...form, socialProofEnabled: v })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Selector
                label="Social Proof Source Mode"
                value={form.socialProofMode}
                onChange={(v) =>
                  setForm({
                    ...form,
                    socialProofMode: (v || "VERIFIED_ONLY") as
                      | "VERIFIED_ONLY"
                      | "VERIFIED_OR_DEMO",
                  })
                }
                options={[
                  { value: "VERIFIED_ONLY", label: "Verified Real Purchases Only" },
                  {
                    value: "VERIFIED_OR_DEMO",
                    label: "Verified + Clearly Labeled Demo Activity",
                  },
                ]}
                width="100%"
              />
              <TextInput
                label="Popup Interval (Seconds)"
                inputMode="numeric"
                value={String(form.socialProofIntervalSec)}
                onChange={(val) =>
                  setForm({ ...form, socialProofIntervalSec: Number(val) || 14 })
                }
                width="100%"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Selector
                label="Age Verification Mode (18+ Videos)"
                value={form.ageVerificationMode}
                onChange={(v) =>
                  setForm({
                    ...form,
                    ageVerificationMode: (v || "DOB_ATTESTATION") as
                      | "DOB_ATTESTATION"
                      | "STRICT_DOB_ID_HOOK",
                  })
                }
                options={[
                  { value: "DOB_ATTESTATION", label: "DOB Check + Legal Attestation" },
                  {
                    value: "STRICT_DOB_ID_HOOK",
                    label: "Strict DOB + Jurisdictional Attestation",
                  },
                ]}
                width="100%"
              />

              <VStack gap={1}>
                <HStack hAlign="between" vAlign="center">
                  <Text size="sm" weight="medium">
                    Payment Gateway Mode
                  </Text>
                  <Badge variant="outline" className="text-[10px] border-black/15">
                    {capabilities?.razorpayConfigured ? "Razorpay Keys Loaded" : "Sandbox Active"}
                  </Badge>
                </HStack>
                <Selector
                  label="Payment Gateway Mode"
                  isLabelHidden
                  value={form.paymentGatewayMode}
                  onChange={(v) =>
                    setForm({
                      ...form,
                      paymentGatewayMode: (v || "SANDBOX") as "SANDBOX" | "RAZORPAY",
                    })
                  }
                  options={[
                    { value: "SANDBOX", label: "Verified Sandbox Gateway" },
                    { value: "RAZORPAY", label: "Razorpay Live / Test Keys" },
                  ]}
                  width="100%"
                />
              </VStack>
            </div>

            {capabilities && (
              <div className="rounded-xl border border-black/10 bg-[#FAF7F5] px-4 py-3 text-xs text-[#615459] flex flex-wrap gap-4 items-center">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                  <CheckCircle2 className="size-3.5" /> Storage Driver:{" "}
                  {capabilities.storageDriver.toUpperCase()}
                </span>
                <span>
                  CDN Base:{" "}
                  {capabilities.cdnConfigured ? "Configured" : "Direct Private Streaming"}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-black/10">
              <TextInput
                label="Footer Brand Notice"
                value={form.footerText}
                onChange={(val) => setForm({ ...form, footerText: val })}
                width="100%"
              />
              <TextInput
                label="Customer Support Email"
                type="email"
                value={form.supportEmail}
                onChange={(val) => setForm({ ...form, supportEmail: val })}
                width="100%"
              />
            </div>

            <TextInput
              label="Footer Delivery / Terms Note"
              value={form.termsNote}
              onChange={(val) => setForm({ ...form, termsNote: val })}
              width="100%"
            />
          </VStack>
        </Card>
      </VStack>
    </form>
  );
}
