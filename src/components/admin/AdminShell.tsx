"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ExternalLink,
  Film,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
} from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { MobileNav } from "@astryxdesign/core/MobileNav";
import { SideNav, SideNavItem, SideNavSection } from "@astryxdesign/core/SideNav";
import { Text } from "@astryxdesign/core/Text";
import { TopNav } from "@astryxdesign/core/TopNav";
import { VStack } from "@astryxdesign/core/VStack";
import { DesireLogo } from "@/components/brand/DesireLogo";

interface AdminShellProps {
  children: React.ReactNode;
  brandName?: string;
  logoUrl?: string;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Sales Analytics", icon: BarChart3 },
  { href: "/admin/videos", label: "Video Vault", icon: Film },
  { href: "/admin/videos/new", label: "Upload Video", icon: PlusCircle },
  { href: "/admin/settings", label: "Customization", icon: Settings },
];

export function AdminShell({ children, brandName = "DesireVault", logoUrl }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function isNavSelected(href: string) {
    if (href === "/admin") return pathname === "/admin";
    if (href === "/admin/videos") {
      return pathname.startsWith("/admin/videos") && pathname !== "/admin/videos/new";
    }
    return pathname === href;
  }

  const navItems = (
    <SideNavSection title="Studio">
      {NAV_ITEMS.map((item) => (
        <SideNavItem
          key={item.href}
          as={Link}
          href={item.href}
          label={item.label}
          icon={<item.icon className="size-4" />}
          isSelected={isNavSelected(item.href)}
          onClick={() => setMobileOpen(false)}
        />
      ))}
    </SideNavSection>
  );

  const sideNavNode = (
    <SideNav
      header={
        <VStack gap={1}>
          <DesireLogo brandName={brandName} logoUrl={logoUrl} href="/admin" />
          <Text size="sm" color="accent" weight="semibold">
            CREATOR ADMIN STUDIO
          </Text>
        </VStack>
      }
      footer={
        <VStack gap={2} width="100%">
          <Button
            variant="secondary"
            size="sm"
            width="100%"
            icon={<ExternalLink className="size-3.5" />}
            label="Open Storefront"
            href="/"
            target="_blank"
          />
          <Button
            variant="ghost"
            size="sm"
            width="100%"
            icon={<LogOut className="size-3.5" />}
            label="Sign Out"
            onClick={handleLogout}
          />
        </VStack>
      }
    >
      {navItems}
    </SideNav>
  );

  const topNavNode = (
    <TopNav
      startContent={
        <HStack gap={3} vAlign="center">
          <HStack className="lg:hidden">
            <Button
              variant="ghost"
              size="sm"
              isIconOnly
              icon={<Menu className="size-4" />}
              label="Open navigation"
              onClick={() => setMobileOpen(true)}
            />
          </HStack>
          <DesireLogo brandName={brandName} logoUrl={logoUrl} href="/admin" compact />
        </HStack>
      }
      endContent={
        <HStack gap={2} vAlign="center">
          <Button
            variant="secondary"
            size="sm"
            icon={<ExternalLink className="size-3.5" />}
            label="Storefront"
            href="/"
            target="_blank"
          />
          <Button
            variant="ghost"
            size="sm"
            icon={<LogOut className="size-3.5" />}
            label="Sign Out"
            onClick={handleLogout}
          />
        </HStack>
      }
    />
  );

  const mobileNavNode = (
    <MobileNav
      isOpen={mobileOpen}
      onOpenChange={setMobileOpen}
      label="Studio Navigation"
      header={<DesireLogo brandName={brandName} logoUrl={logoUrl} href="/admin" compact />}
    >
      {sideNavNode}
    </MobileNav>
  );

  return (
    <AppShell
      topNav={topNavNode}
      sideNav={sideNavNode}
      mobileNav={mobileNavNode}
      contentPadding={6}
      variant="wash"
    >
      <VStack maxWidth={1280} width="100%" className="mx-auto">
        {children}
      </VStack>
    </AppShell>
  );
}
