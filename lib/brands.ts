// En beskrivelse af, hvad et brand skal indeholde
export type Brand = {
  // Kort id, der bruges i URL, cookie og Kubernetes-konfiguration
  id: string;
  // Navnet, som brugeren ser
  name: string;
  // Kort salgstekst under logoet
  tagline: string;
  // Hovedfarve (header og overskrifter)
  primary: string;
  // Accentfarve (knapper)
  accent: string;
  // Baggrundsfarve for siden
  background: string;
  // Skrifttype
  font: string;
};

// Alle brands samlet ét sted. Et nyt brand = én ny blok her, ingen ny kode andre steder
export const brands: Brand[] = [
  {
    // Seriøs morgenavis: mørkeblå og klassisk skrift
    id: "nordposten",
    name: "Nordposten",
    tagline: "Grundig journalistik hver morgen",
    primary: "#12263f",
    accent: "#2f6fde",
    background: "#f5f3ee",
    font: "Georgia, 'Times New Roman', serif",
  },
  {
    // Hurtigt tabloid-brand: rød og gul med fed, moderne skrift
    id: "bypuls",
    name: "BYPULS",
    tagline: "Nyhederne, mens de sker",
    primary: "#d6001c",
    accent: "#111111",
    background: "#fff8d6",
    font: "Arial Black, Helvetica, Arial, sans-serif",
  },
];

// Finder et brand ud fra id. Findes det ikke, bruges det første brand som sikker standard
export function findBrand(id: string | undefined): Brand {
  // Leder efter et brand med det id
  const found = brands.find((b) => b.id === id);
  // Returnerer fundet brand, ellers standard-brandet
  return found ? found : brands[0];
}

// Abonnementer, som alle brands sælger (priser i kr. pr. måned)
export const plans = [
  // Billigste: kun digital adgang
  { id: "digital", name: "Digital", price: 99, features: ["Alle artikler online", "App på mobil og tablet"] },
  // Mellem: digital plus weekendavis
  { id: "weekend", name: "Digital + Weekend", price: 149, features: ["Alt i Digital", "Avis lørdag og søndag"] },
  // Dyreste: alt inkluderet
  { id: "alt", name: "Alt inklusive", price: 249, features: ["Alt i Weekend", "Daglig avis", "Del med 3 i husstanden"] },
];
