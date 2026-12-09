import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";

interface DesireLogoProps {
  brandName?: string;
  logoUrl?: string;
  href?: string;
  compact?: boolean;
  className?: string;
}

export function DesireLogo({
  brandName = "DesireVault",
  logoUrl = "/brand/logo-full.png",
  href = "/",
  compact = false,
  className,
}: DesireLogoProps) {
  const isDefaultBrand = !logoUrl || logoUrl === "/brand/logo-full.png";
  const isCustomLocal = logoUrl.startsWith("/api/media/");

  const content = isDefaultBrand ? (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Image
        src="/brand/logo-app.png"
        alt={brandName}
        width={40}
        height={40}
        className={cn(
          "rounded-xl object-contain shadow-sm shrink-0",
          compact ? "size-8" : "size-9 sm:size-10"
        )}
        priority
      />
      <span
        className={cn(
          "font-serif font-semibold tracking-tight text-[#1A1417]",
          compact ? "text-lg" : "text-xl sm:text-2xl"
        )}
      >
        {brandName}
      </span>
    </span>
  ) : (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Image
        src={logoUrl}
        alt={brandName}
        width={150}
        height={40}
        unoptimized={isCustomLocal}
        className="h-8 sm:h-9 w-auto object-contain rounded-lg"
        priority
      />
      <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#1A1417]">
        {brandName}
      </span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
