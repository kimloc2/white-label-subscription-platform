// Global styles (Tailwind and brand colours)
import "./globals.css";
// Component that shares the active brand with every page
import { BrandProvider } from "@/components/BrandProvider";
// Page header
import { Header } from "@/components/Header";

// Read environment variables on every request, so the same Docker image can run as different brands
export const dynamic = "force-dynamic";

// Title in the browser tab
export const metadata = { title: "White-label Subscription Platform" };

// The frame around every page
export default function RootLayout(props: { children: React.ReactNode }) {
  // The brand comes from the BRAND environment variable (set by Docker or a Kubernetes ConfigMap)
  const defaultBrand = process.env.BRAND || "nordposten";
  // Build the HTML page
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
