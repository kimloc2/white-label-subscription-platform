// Kører i browseren, fordi knapperne skifter brand
"use client";

// Next.js-link til navigation uden genindlæsning
import Link from "next/link";
// Listen over alle brands
import { brands } from "@/lib/brands";
// Det aktive brand
import { useBrand } from "./BrandProvider";

// Toppen af siden: logo, menu og brand-skifter
export function Header() {
  // Henter aktivt brand og funktionen til at skifte
  const { brand, setBrandId } = useBrand();
  // Tegner headeren i brandets hovedfarve
  return (
    <header className="bg-brand text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        {/* Logo og salgstekst */}
        <Link href="/">
          <div className="text-3xl font-bold tracking-tight">{brand.name}</div>
          <div className="text-sm opacity-80">{brand.tagline}</div>
        </Link>
        {/* Menu og brand-skifter */}
        <nav className="flex items-center gap-4 text-sm">
          {/* Link til køb */}
          <Link href="/" className="hover:underline">Køb</Link>
          {/* Link til selvbetjening */}
          <Link href="/min-side" className="hover:underline">Min side</Link>
          {/* White-label demo: én knap pr. brand */}
          <div className="flex rounded-full bg-white/15 p-1" aria-label="Skift brand">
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
