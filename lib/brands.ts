// Describes what a brand must contain
export type Brand = {
  // Short id used in URLs, configuration and Kubernetes
  id: string;
  // Name shown to the user
  name: string;
  // Short tagline under the logo
  tagline: string;
  // Primary colour (header and headings)
  primary: string;
  // Accent colour (buttons)
  accent: string;
  // Page background colour
  background: string;
  // Font family
  font: string;
};

// All brands in one place. A new brand = one new block here, no new code anywhere else
export const brands: Brand[] = [
  {
    // Serious morning newspaper: dark blue and a classic serif font
    id: "nordposten",
    name: "Nordposten",
    tagline: "Grundig journalistik hver morgen",
    primary: "#12263f",
    accent: "#2f6fde",
    background: "#f5f3ee",
    font: "Georgia, 'Times New Roman', serif",
  },
  {
    // Fast tabloid brand: red and yellow with a bold, modern font
    id: "bypuls",
    name: "BYPULS",
    tagline: "Nyhederne, mens de sker",
    primary: "#d6001c",
    accent: "#111111",
    background: "#fff8d6",
    font: "Arial Black, Helvetica, Arial, sans-serif",
  },
];

// Find a brand by id. If it does not exist, fall back to the first brand as a safe default
export function findBrand(id: string | undefined): Brand {
  // Look for a brand with that id
  const found = brands.find((b) => b.id === id);
  // Return the brand found, otherwise the default brand
  return found ? found : brands[0];
}

// Subscription plans sold by every brand (prices in DKK per month)
export const plans = [
  // Cheapest: digital access only
  { id: "digital", name: "Digital", price: 99, features: ["Alle artikler online", "App på mobil og tablet"] },
  // Middle: digital plus the weekend paper
  { id: "weekend", name: "Digital + Weekend", price: 149, features: ["Alt i Digital", "Avis lørdag og søndag"] },
  // Most expensive: everything included
  { id: "alt", name: "Alt inklusive", price: 249, features: ["Alt i Weekend", "Daglig avis", "Del med 3 i husstanden"] },
];
