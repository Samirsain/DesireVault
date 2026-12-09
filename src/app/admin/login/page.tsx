"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { DesireLogo } from "@/components/brand/DesireLogo";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setError("Network error signing in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Center minHeight="100vh" padding={6}>
      <VStack gap={5} width="100%" maxWidth={440} as="main">
        <VStack gap={2} hAlign="center">
          <DesireLogo href="/" />
          <Text size="sm" color="accent" weight="semibold">
            STUDIO COMMAND CENTER
          </Text>
        </VStack>

        <Card padding={6} width="100%" elevation="med">
          <form onSubmit={handleSubmit}>
            <VStack gap={5}>
              <VStack gap={1}>
                <Heading level={1} type="display-3">
                  Administrator Access
                </Heading>
                <Text size="sm" color="secondary">
                  Manage releases, inspect verified revenue analytics, and customize landing pages.
                </Text>
              </VStack>

              {error && (
                <Banner status="error" title={error} container="section" />
              )}

              <TextInput
                type="password"
                label="Admin Password"
                placeholder="Enter admin password"
                value={password}
                onChange={setPassword}
                isRequired
                hasAutoFocus
                width="100%"
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                width="100%"
                isLoading={loading}
                label={loading ? "Signing In..." : "Enter Admin Studio"}
              />

              <HStack gap={2} hAlign="center" vAlign="center">
                <ShieldCheck className="size-3.5 text-emerald-400" />
                <Text size="sm" color="secondary">
                  Protected via HMAC-SHA256 HTTP-only session
                </Text>
              </HStack>
            </VStack>
          </form>
        </Card>
      </VStack>
    </Center>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<Center minHeight="100vh"><Text color="secondary">Loading studio...</Text></Center>}>
      <LoginFormInner />
    </Suspense>
  );
}
