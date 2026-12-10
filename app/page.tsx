// Runs in the browser because the page has buttons and forms
"use client";

// React hooks for state and loading
import { useEffect, useState } from "react";
// Link to "Min side" (My page)
import Link from "next/link";
// The active brand
import { useBrand } from "@/components/BrandProvider";

// A subscription plan as returned by the API
type Plan = { id: string; name: string; price: number; features: string[] };
// API response when an order has been created
type OrderResult = { id: string; status: "BETALT" | "AFVIST"; email: string; mailSent: boolean };

// Purchase flow: choose plan → enter e-mail and pay → receipt
export default function BuyPage() {
  // The active brand
  const { brand } = useBrand();
  // Plans loaded from the API
  const [plans, setPlans] = useState<Plan[]>([]);
  // The plan the user has selected
  const [selected, setSelected] = useState<string | null>(null);
  // The user's e-mail
  const [email, setEmail] = useState("");
  // True while the payment is in progress
  const [busy, setBusy] = useState(false);
  // Error message shown to the user
  const [error, setError] = useState("");
  // Result of the payment
  const [result, setResult] = useState<OrderResult | null>(null);

  // Load the plans from the REST API when the page opens
  useEffect(() => {
    // Call GET /api/plans and store the response
    fetch("/api/plans").then((r) => r.json()).then(setPlans);
  }, []);

  // Send the order to POST /api/orders
  async function pay() {
    // Show "Behandler..." (processing) and clear any old error
    setBusy(true);
    setError("");
    // Send the order as JSON
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: selected, email: email, brand: brand.id }),
    });
    // Read the response
    const data = await response.json();
    // Done waiting
    setBusy(false);
    // 400 (invalid input) or 503 (database down): show the error and stay on the page
    if (data.error) {
      setError(data.error);
      return;
    }
    // 201 (paid) or 402 (declined): show the result
    setResult(data);
  }

  // Step 3: payment succeeded
  if (result && result.status === "BETALT") {
    return (
      <section className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center shadow">
        <h1 className="text-3xl font-bold text-brand">Tak for dit køb!</h1>
        <p className="mt-3">Velkommen til {brand.name}. Ordrenummer: <b>{result.id}</b></p>
        {/* Tells the user honestly whether the receipt was sent */}
        <p className="mt-2 text-sm text-neutral-600">
          {result.mailSent
            ? "Kvitteringen er sendt til " + result.email
            : "Vi kunne ikke sende en kvittering lige nu, men dit køb er gemt."}
        </p>
        <Link href="/min-side" className="mt-6 inline-block rounded-full bg-accent px-6 py-3 text-white">Gå til Min side</Link>
      </section>
    );
  }

  // Step 3: payment declined. The user loses nothing and can retry right away
  if (result && result.status === "AFVIST") {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border-2 border-red-500 bg-white p-8 text-center shadow">
        <h1 className="text-2xl font-bold text-red-600">Betalingen blev afvist</h1>
        <p className="mt-3">Du er ikke blevet trukket. Dit valg og din e-mail er gemt.</p>
        <button onClick={() => setResult(null)} className="mt-6 rounded-full bg-accent px-6 py-3 text-white">Prøv igen</button>
      </section>
    );
  }

  // Steps 1 and 2: choose a plan and pay
  return (
    <section>
      <h1 className="text-4xl font-bold text-brand">Vælg dit abonnement</h1>
      <p className="mt-2 text-neutral-600">Ingen binding. Opsig når som helst på Min side.</p>

      {/* One card per plan */}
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

      {/* The payment form only appears once a plan is selected */}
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
      {/* Error message for invalid input or server errors */}
      {error && <p className="mt-3 text-red-600">{error}</p>}
    </section>
  );
}
