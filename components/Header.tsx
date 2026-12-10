// Runs in the browser because the buttons switch brand
"use client";

// Next.js link for navigation without a full page reload
import Link from "next/link";
// List of all brands
import { brands } from "@/lib/brands";
// The active brand
import { useBrand } from "./BrandProvider";

// Top of the page: logo, menu and brand switcher
export function Header() {
  // Get the active brand and the function to switch it
  const { brand, setBrandId } = useBrand();
  // Draw the header in the brand's primary colour
  return (
    <header className="bg-brand text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        {/* Logo and tagline */}
        <Link href="/">
          <div className="text-3xl font-bold tracking-tight">{brand.name}</div>
          <div className="text-sm opacity-80">{brand.tagline}</div>
        </Link>
        {/* Menu and brand switcher */}
        <nav className="flex items-center gap-4 text-sm">
          {/* Link to purchase */}
          <Link href="/" className="hover:underline">Køb</Link>
          {/* Link to self-service */}
          <Link href="/min-side" className="hover:underline">Min side</Link>
          {/* White-label demo: one button per brand */}
          <div className="flex rounded-full bg-white/15 p-1" aria-label="Switch brand">
            {brands.map((b) => (
              <button
                key={b.id}
                onClick={() => setBrandId(b.id)}
                className={"rounded-full px-3 py-1 " + (b.id === brand.id ? "bg-white text-brand" : "text-white")}
              >
                {b.name}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
