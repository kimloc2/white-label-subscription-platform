// Henter de globale styles (Tailwind og brand-farver)
import "./globals.css";
// Komponenten, der deler brandet med alle sider
import { BrandProvider } from "@/components/BrandProvider";
// Toppen af siden
import { Header } from "@/components/Header";

// Læs miljøvariabler ved hver forespørgsel, så samme Docker-image kan køre som forskellige brands
export const dynamic = "force-dynamic";

// Titel i browserfanen
export const metadata = { title: "Abonnement – white-label demo" };

// Rammen om alle sider
export default function RootLayout(props: { children: React.ReactNode }) {
  // Brandet kommer fra miljøvariablen BRAND (sat af Docker eller Kubernetes ConfigMap)
  const defaultBrand = process.env.BRAND || "nordposten";
  // Bygger HTML-siden
  return (
    <html lang="da">
      <body>
        <BrandProvider defaultBrandId={defaultBrand}>
          <Header />
          <main className="mx-auto max-w-5xl px-6 py-10">{props.children}</main>
        </BrandProvider>
      </body>
    </html>
  );
}
