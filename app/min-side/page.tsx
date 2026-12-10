// Runs in the browser because the page has a form
"use client";

// React hook for state
import { useState } from "react";
// The active brand
import { useBrand } from "@/components/BrandProvider";

// An order as returned by the API
type Order = { id: string; planId: string; status: string; createdAt: string };

// Self-service ("Min side" = My page): the customer looks up their orders by e-mail
export default function MinSide() {
  // The active brand
  const { brand } = useBrand();
  // E-mail typed by the customer
  const [email, setEmail] = useState("");
  // The customer's orders, or null before the first search
  const [orders, setOrders] = useState<Order[] | null>(null);
  // Error message if the database does not respond
  const [error, setError] = useState("");

  // Load the orders from GET /api/orders
  async function search() {
    // Build the URL with e-mail and brand
    const url = "/api/orders?email=" + encodeURIComponent(email) + "&brand=" + brand.id;
    // Call the API
    const response = await fetch(url);
    // Read the response
    const data = await response.json();
    // Server error: show the message instead of the list
    if (!response.ok) {
      setOrders(null);
      setError(data.error);
      return;
    }
    // Success: clear the error and show the orders
    setError("");
    setOrders(data);
  }

  // Render the page
  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-bold text-brand">Min side</h1>
      <p className="mt-2 text-neutral-600">Se dine abonnementer hos {brand.name}.</p>

      {/* Search field */}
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

      {/* Error message from the server */}
      {error && <p className="mt-6 text-red-600">{error}</p>}

      {/* No orders found */}
      {orders && orders.length === 0 && <p className="mt-6">Ingen ordrer fundet.</p>}

      {/* List of orders */}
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
