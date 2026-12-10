// Kører i browseren, fordi siden har en formular
"use client";

// React-funktion til tilstand
import { useState } from "react";
// Det aktive brand
import { useBrand } from "@/components/BrandProvider";

// En ordre, som API'et sender
type Order = { id: string; planId: string; status: string; createdAt: string };

// Selvbetjening: kunden slår sine ordrer op med sin e-mail
export default function MinSide() {
  // Det aktive brand
  const { brand } = useBrand();
  // E-mail, som kunden skriver
  const [email, setEmail] = useState("");
  // Kundens ordrer, eller null før første søgning
  const [orders, setOrders] = useState<Order[] | null>(null);
  // Fejlbesked, hvis databasen ikke svarer
  const [error, setError] = useState("");

  // Henter ordrerne fra GET /api/orders
  async function search() {
    // Bygger URL'en med e-mail og brand
    const url = "/api/orders?email=" + encodeURIComponent(email) + "&brand=" + brand.id;
    // Kalder API'et
    const response = await fetch(url);
    // Læser svaret
    const data = await response.json();
    // Fejl fra serveren: vis beskeden i stedet for listen
    if (!response.ok) {
      setOrders(null);
      setError(data.error);
      return;
    }
    // Succes: nulstil fejl og vis ordrerne
    setError("");
    setOrders(data);
  }

  // Tegner siden
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-bold text-brand">Min side</h1>
      <p className="mt-2 text-neutral-600">Se dine abonnementer hos {brand.name}.</p>

      {/* Søgefelt */}
      <div className="mt-6 flex gap-3">
        <input
          type="email"
          placeholder="Din e-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 rounded-full border bg-white px-5 py-3"
        />
        <button onClick={search} className="rounded-full bg-accent px-6 py-3 text-white">Vis</button>
      </div>

      {/* Fejlbesked fra serveren */}
      {error && <p className="mt-6 text-red-600">{error}</p>}

      {/* Ingen ordrer fundet */}
      {orders && orders.length === 0 && <p className="mt-6">Ingen ordrer fundet.</p>}

      {/* Liste over ordrer */}
      <ul className="mt-6 space-y-3">
        {orders && orders.map((o) => (
          <li key={o.id} className="flex justify-between rounded-2xl bg-white p-4 shadow">
            <span><b>{o.id}</b> · {o.planId}</span>
            <span className={o.status === "BETALT" ? "text-green-700" : "text-red-600"}>{o.status}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
