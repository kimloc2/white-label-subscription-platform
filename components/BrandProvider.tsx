// Denne fil kører i browseren, fordi brugeren kan skifte brand
"use client";

// Henter React-funktioner til fælles tilstand
import { createContext, useContext, useState } from "react";
// Henter brand-typen og opslagsfunktionen
import { Brand, findBrand } from "@/lib/brands";

// Det, som alle sider kan læse: aktivt brand og en funktion til at skifte
type BrandState = { brand: Brand; setBrandId: (id: string) => void };

// En fælles "kasse", som deler brandet med alle komponenter
const BrandContext = createContext<BrandState | null>(null);

// Lægger brandet rundt om hele appen og sætter farverne som CSS-variabler
export function BrandProvider(props: { defaultBrandId: string; children: React.ReactNode }) {
  // Starter med brandet fra serveren (fra Kubernetes ConfigMap eller Docker)
  const [brandId, setBrandId] = useState(props.defaultBrandId);
  // Slår hele brandet op ud fra id
  const brand = findBrand(brandId);
  // CSS-variablerne, som Tailwind-klasserne (bg-brand, bg-accent osv.) peger på
  const style = {
    "--brand-primary": brand.primary,
    "--brand-accent": brand.accent,
    "--brand-bg": brand.background,
    "--brand-font": brand.font,
  } as React.CSSProperties;
  // Deler brandet med alle børn og farver siden
  return (
    <BrandContext.Provider value={{ brand, setBrandId }}>
      <div style={style} className="min-h-screen bg-page font-brand text-neutral-900">
        {props.children}
      </div>
    </BrandContext.Provider>
  );
}

// Lille hjælper, så en side kan skrive: const { brand } = useBrand()
export function useBrand(): BrandState {
  // Læser den fælles tilstand
  const value = useContext(BrandContext);
  // Fejler tydeligt, hvis BrandProvider mangler
  if (!value) throw new Error("useBrand skal bruges inde i BrandProvider");
  // Returnerer brandet
  return value;
}
