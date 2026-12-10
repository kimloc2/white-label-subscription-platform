// Kører i browseren, fordi siden har knapper og formularer
"use client";

// React-funktioner til tilstand og indlæsning
import { useEffect, useState } from "react";
// Link til "Min side"
import Link from "next/link";
// Det aktive brand
import { useBrand } from "@/components/BrandProvider";

// Et abonnement, som API'et sender
type Plan = { id: string; name: string; price: number; features: string[] };
// Svar fra API'et, når en ordre er oprettet
type OrderResult = { id: string; status: "BETALT" | "AFVIST"; email: string; mailSent: boolean };

// Købsflowet: vælg abonnement → skriv e-mail og betal → kvittering
export default function BuyPage() {
  // Det aktive brand
  const { brand } = useBrand();
  // Abonnementerne fra API'et
  const [plans, setPlans] = useState<Plan[]>([]);
  // Det abonnement, brugeren har valgt
  const [selected, setSelected] = useState<string | null>(null);
  // Brugerens e-mail
  const [email, setEmail] = useState("");
  // Sand, mens betalingen er i gang
  const [busy, setBusy] = useState(false);
  // Fejlbesked til brugeren
  const [error, setError] = useState("");
  // Resultatet af betalingen
  const [result, setResult] = useState<OrderResult | null>(null);

  // Henter abonnementerne fra REST API'et, når siden åbnes
  useEffect(() => {
    // Kalder GET /api/plans og gemmer svaret
    fetch("/api/plans").then((r) => r.json()).then(setPlans);
  }, []);

  // Sender ordren til POST /api/orders
  async function pay() {
    // Viser "Behandler..." og nulstiller gammel fejl
    setBusy(true);
    setError("");
    // Sender ordren som JSON
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: selected, email: email, brand: brand.id }),
    });
    // Læser svaret
    const data = await response.json();
    // Færdig med at vente
    setBusy(false);
    // 400 (forkert input) eller 503 (database nede): vis fejlen og bliv på siden
    if (data.error) {
      setError(data.error);
      return;
    }
    // 201 (betalt) eller 402 (afvist): vis resultatet
    setResult(data);
  }

  // Trin 3: betaling lykkedes
  if (result && result.status === "BETALT") {
    return (
      <section className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center shadow">
        <h1 className="text-3xl font-bold text-brand">Tak for dit køb!</h1>
        <p className="mt-3">Velkommen til {brand.name}. Ordrenummer: <b>{result.id}</b></p>
        {/* Fortæller ærligt, om kvitteringen blev sendt */}
        <p className="mt-2 text-sm text-neutral-600">
          {result.mailSent
            ? "Kvitteringen er sendt til " + result.email
            : "Vi kunne ikke sende en kvittering lige nu, men dit køb er gemt."}
        </p>
        <Link href="/min-side" className="mt-6 inline-block rounded-full bg-accent px-6 py-3 text-white">Gå til Min side</Link>
      </section>
    );
  }

  // Trin 3: betaling afvist. Brugeren mister intet og kan prøve igen med det samme
  if (result && result.status === "AFVIST") {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border-2 border-red-500 bg-white p-8 text-center shadow">
        <h1 className="text-2xl font-bold text-red-600">Betalingen blev afvist</h1>
        <p className="mt-3">Du er ikke blevet trukket. Dit valg og din e-mail er gemt.</p>
        <button onClick={() => setResult(null)} className="mt-6 rounded-full bg-accent px-6 py-3 text-white">Prøv igen</button>
      </section>
    );
  }

  // Trin 1 og 2: vælg abonnement og betal
  return (
    <section>
      <h1 className="text-4xl font-bold text-brand">Vælg dit abonnement</h1>
      <p className="mt-2 text-neutral-600">Ingen binding. Opsig når som helst på Min side.</p>

      {/* Ét kort pr. abonnement */}
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <button
            key={plan.id}
            onClick={() => setSelected(plan.id)}
            className={"rounded-2xl bg-white p-6 text-left shadow transition hover:-translate-y-1 " + (selected === plan.id ? "ring-4 ring-accent" : "")}
          >
            <div className="text-xl font-bold text-brand">{plan.name}</div>
            <div className="mt-2 text-3xl font-bold">{plan.price} kr.<span className="text-base font-normal">/md.</span></div>
            <ul className="mt-4 space-y-1 text-sm text-neutral-700">
              {plan.features.map((f) => <li key={f}>✓ {f}</li>)}
            </ul>
          </button>
        ))}
      </div>

      {/* Betaling vises først, når et abonnement er valgt */}
      {selected && (
        <div className="mt-8 flex flex-col gap-3 rounded-2xl bg-white p-6 shadow md:flex-row">
          <input
            type="email"
            placeholder="Din e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 rounded-full border px-5 py-3"
          />
          <button onClick={pay} disabled={busy} className="rounded-full bg-accent px-8 py-3 font-bold text-white disabled:opacity-50">
            {busy ? "Behandler..." : "Betal"}
          </button>
        </div>
      )}
      {/* Fejlbesked ved forkert input */}
      {error && <p className="mt-3 text-red-600">{error}</p>}
    </section>
  );
}
