// Runs in the browser because the user can switch brand
"use client";

// React functions for shared state
import { createContext, useContext, useState } from "react";
// The brand type and the lookup function
import { Brand, findBrand } from "@/lib/brands";

// What every page can read: the active brand and a function to switch it
type BrandState = { brand: Brand; setBrandId: (id: string) => void };

// A shared "box" that passes the brand to all components
const BrandContext = createContext<BrandState | null>(null);

// Wraps the whole app and sets the brand colours as CSS variables
export function BrandProvider(props: { defaultBrandId: string; children: React.ReactNode }) {
  // Start with the brand from the server (Kubernetes ConfigMap or Docker)
  const [brandId, setBrandId] = useState(props.defaultBrandId);
  // Look up the full brand from its id
  const brand = findBrand(brandId);
  // CSS variables that the Tailwind classes (bg-brand, bg-accent, ...) point to
  const style = {
    "--brand-primary": brand.primary,
    "--brand-accent": brand.accent,
    "--brand-bg": brand.background,
    "--brand-font": brand.font,
  } as React.CSSProperties;
  // Share the brand with all children and colour the page
  return (
    <BrandContext.Provider value={{ brand, setBrandId }}>
      <div style={style} className="min-h-screen bg-page font-brand text-neutral-900">
        {props.children}
      </div>
    </BrandContext.Provider>
  );
}

// Small helper so a page can write: const { brand } = useBrand()
export function useBrand(): BrandState {
  // Read the shared state
  const value = useContext(BrandContext);
  // Fail clearly if BrandProvider is missing
  if (!value) throw new Error("useBrand must be used inside BrandProvider");
  // Return the brand
  return value;
}
