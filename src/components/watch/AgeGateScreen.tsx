"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle2, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { DesireLogo } from "@/components/brand/DesireLogo";

interface AgeGateScreenProps {
  videoId: string;
  title: string;
  contentAdvisory: string | null;
  safeTeaserUrl: string | null;
  brandName: string;
  logoUrl: string;
  ageVerificationMode: string;
  initiallyBlocked: boolean;
}

export function AgeGateScreen({
  videoId,
  title,
  contentAdvisory,
  brandName,
  logoUrl,
  ageVerificationMode,
  initiallyBlocked,
}: AgeGateScreenProps) {
  const router = useRouter();
  const [step, setStep] = useState<"notice" | "verify">(initiallyBlocked ? "verify" : "notice");
  const [blocked, setBlocked] = useState(initiallyBlocked);
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [attestation, setAttestation] = useState(false);
  const [jurisdictionAck, setJurisdictionAck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const birthDay = Number.parseInt(day, 10);
    const birthMonth = Number.parseInt(month, 10);
    const birthYear = Number.parseInt(year, 10);

    if (!birthDay || !birthMonth || !birthYear) {
      setError("Please enter your complete date of birth (DD / MM / YYYY).");
      return;
    }
    if (!attestation) {
      setError("Please confirm the legal age attestation checkbox to continue.");
      return;
    }
    if (ageVerificationMode === "STRICT_DOB_ID_HOOK" && !jurisdictionAck) {
      setError("Please confirm jurisdictional adult access compliance.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/age-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDay,
          birthMonth,
          birthYear,
          attestationAccepted: true,
          jurisdictionAck: ageVerificationMode === "STRICT_DOB_ID_HOOK" ? jurisdictionAck : true,
          videoId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.blocked) {
          setBlocked(true);
        }
        setError(data.error || "Age verification could not be completed.");
        return;
      }

      router.refresh();
    } catch {
      setError("Network error while verifying age. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-8 sm:px-6 bg-[#FAF7F5] text-[#1A1417]">
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between">
        <DesireLogo brandName={brandName} logoUrl={logoUrl} href="/" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9E2248]/25 bg-[#F9EDF1] px-3 py-1 text-xs font-semibold tracking-wider uppercase text-[#8E1C3F]">
          <ShieldAlert className="size-3.5" />
          18+ Restricted
        </span>
      </header>

      <main className="max-w-xl w-full mx-auto my-auto py-8">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35 }}
        >
          <Card padding={6} elevation="med" width="100%">
            {blocked ? (
              <VStack gap={5} hAlign="center">
                <div className="size-16 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                  <AlertTriangle className="size-8" />
                </div>
                <Heading level={1} type="display-3" justify="center">
                  Access Restricted
                </Heading>
                <Text size="sm" color="secondary" justify="center">
                  This release is strictly intended for adults aged 18 and above. Based on your
                  session verification, access to restricted content has been locked.
                </Text>
                <Button
                  variant="secondary"
                  size="lg"
                  width="100%"
                  label="Return to Safe Catalog"
                  onClick={() => router.push("/")}
                />
              </VStack>
            ) : (
              <AnimatePresence mode="wait">
                {step === "notice" ? (
                  <motion.div
                    key="notice"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <VStack gap={5} hAlign="center">
                      <div className="size-16 rounded-2xl bg-[#F9EDF1] border border-[#9E2248]/25 flex items-center justify-center text-[#9E2248]">
                        <Lock className="size-7" />
                      </div>

                      <VStack gap={2} hAlign="center">
                        <Text size="sm" color="accent" weight="bold">
                          ADULTS ONLY – 18+
                        </Text>
                        <Heading level={1} type="display-3" justify="center">
                          Age Verification Required
                        </Heading>
                        <Text size="sm" color="secondary" justify="center">
                          This content (<strong className="text-[#1A1417]">{title}</strong>) is
                          intended exclusively for adults aged 18 and above. All previews and
                          restricted media remain hidden until verification is completed.
                        </Text>
                      </VStack>

                      <div className="w-full rounded-2xl border border-black/10 bg-[#FAF7F5] p-4 text-left space-y-1.5">
                        <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#615459]">
                          <span>Content Classification</span>
                          <span className="font-bold text-[#9E2248]">NC-18 / Mature</span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#3B3135]">
                          {contentAdvisory ||
                            "Viewer Advisory: Contains mature adult themes intended solely for consenting adults (18+)."}
                        </p>
                      </div>

                      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <Button
                          variant="primary"
                          size="lg"
                          width="100%"
                          label="YES, I AM 18+"
                          onClick={() => setStep("verify")}
                        />
                        <Button
                          variant="secondary"
                          size="lg"
                          width="100%"
                          label="EXIT"
                          onClick={() => router.push("/")}
                        />
                      </div>
                    </VStack>
                  </motion.div>
                ) : (
                  <motion.form
                    key="verify"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    onSubmit={handleVerify}
                  >
                    <VStack gap={4}>
                      <HStack gap={3} vAlign="center">
                        <div className="size-11 rounded-xl bg-[#F9EDF1] border border-[#9E2248]/25 flex items-center justify-center text-[#9E2248] shrink-0">
                          <ShieldCheck className="size-5" />
                        </div>
                        <VStack gap={0}>
                          <Text size="sm" color="accent" weight="bold">
                            VERIFIED AGE GATE
                          </Text>
                          <Heading level={2} type="display-3">
                            Confirm Date of Birth
                          </Heading>
                        </VStack>
                      </HStack>

                      <Text size="sm" color="secondary">
                        To protect minors and comply with adult-content viewing requirements, please
                        verify your date of birth. Your birth date is validated server-side and
                        never shared publicly.
                      </Text>

                      <div className="grid grid-cols-3 gap-3">
                        <TextInput
                          label="Day"
                          inputMode="numeric"
                          placeholder="DD"
                          value={day}
                          onChange={setDay}
                          isRequired
                          width="100%"
                        />
                        <TextInput
                          label="Month"
                          inputMode="numeric"
                          placeholder="MM"
                          value={month}
                          onChange={setMonth}
                          isRequired
                          width="100%"
                        />
                        <TextInput
                          label="Year"
                          inputMode="numeric"
                          placeholder="YYYY"
                          value={year}
                          onChange={setYear}
                          isRequired
                          width="100%"
                        />
                      </div>

                      <div className="rounded-xl border border-black/10 bg-[#FAF7F5] p-3.5">
                        <CheckboxInput
                          value={attestation}
                          onChange={(checked) => setAttestation(Boolean(checked))}
                          label="I legally affirm that I am at least 18 years of age (or the age of majority in my jurisdiction) and consent to viewing restricted adult material."
                        />
                      </div>

                      {ageVerificationMode === "STRICT_DOB_ID_HOOK" && (
                        <div className="rounded-xl border border-[#9E2248]/25 bg-[#F9EDF1] p-3.5">
                          <CheckboxInput
                            value={jurisdictionAck}
                            onChange={(checked) => setJurisdictionAck(Boolean(checked))}
                            label="Strict Verification Policy: I confirm adult media access is lawful in my current jurisdiction."
                          />
                        </div>
                      )}

                      {error && <Banner status="error" title={error} container="section" />}

                      <HStack gap={3} vAlign="center">
                        <Button
                          type="submit"
                          variant="primary"
                          size="lg"
                          width="100%"
                          isLoading={submitting}
                          icon={<CheckCircle2 className="size-4" />}
                          label={submitting ? "Verifying..." : "Verify Age & Enter"}
                        />
                        <Button
                          variant="ghost"
                          size="lg"
                          label="Exit"
                          onClick={() => router.push("/")}
                        />
                      </HStack>
                    </VStack>
                  </motion.form>
                )}
              </AnimatePresence>
            )}
          </Card>
        </motion.div>
      </main>

      <footer className="max-w-3xl w-full mx-auto text-center text-xs text-[#615459]">
        Restricted previews and promotional media remain server-locked prior to verified age confirmation.
      </footer>
    </div>
  );
}
