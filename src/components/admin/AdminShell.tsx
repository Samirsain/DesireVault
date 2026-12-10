"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, Film, LogOut, Menu, PlusCircle, Settings, ShoppingBag } from "lucide-react";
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
  { href: "/admin", label: "Videos", icon: Film },
  { href: "/admin/videos/new", label: "Add video", icon: PlusCircle },
  { href: "/admin/purchases", label: "Purchases", icon: ShoppingBag },
  { href: "/admin/settings", label: "Homepage & bundle", icon: Settings },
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
    if (href === "/admin") return pathname === "/admin" || pathname.endsWith("/edit");
    return pathname === href;
  }

  const navItems = (
    <SideNavSection title="Manage">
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
            ADMIN PANEL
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
            label="View site"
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
            label="View site"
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
      label="Admin navigation"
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
