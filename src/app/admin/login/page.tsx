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

  const [email, setEmail] = useState("");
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
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Incorrect email or password.");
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
            ADMIN PANEL
          </Text>
        </VStack>

        <Card padding={6} width="100%" elevation="med">
          <form onSubmit={handleSubmit}>
            <VStack gap={5}>
              <VStack gap={1}>
                <Heading level={1} type="display-3">
                  Sign in
                </Heading>
                <Text size="sm" color="secondary">
                  Manage videos, the bundle offer and verified purchases.
                </Text>
              </VStack>

              {error && (
                <Banner status="error" title={error} container="section" />
              )}

              <TextInput
                type="email"
                label="Email"
                value={email}
                onChange={setEmail}
                isRequired
                hasAutoFocus
                width="100%"
              />
              <TextInput
                type="password"
                label="Password"
                value={password}
                onChange={setPassword}
                isRequired
                width="100%"
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                width="100%"
                isLoading={loading}
                label={loading ? "Signing in…" : "Sign in"}
              />

              <HStack gap={2} hAlign="center" vAlign="center">
                <ShieldCheck className="size-3.5 text-emerald-400" />
                <Text size="sm" color="secondary">
                  Secure session · 5 attempts per 15 minutes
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
    <Suspense fallback={<Center minHeight="100vh"><Text color="secondary">Loading…</Text></Center>}>
      <LoginFormInner />
    </Suspense>
  );
}
