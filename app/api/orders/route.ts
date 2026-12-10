// Plans and brand lookup
import { plans, findBrand } from "@/lib/brands";
// Functions to save and find orders in Postgres
import { saveOrder, findOrders } from "@/lib/store";
// Function that sends the receipt e-mail
import { sendReceipt } from "@/lib/mail";

// POST /api/orders: creates an order, simulates the payment and sends a receipt
export async function POST(request: Request) {
  // Read the JSON from the browser
  const body = await request.json();
  // Find the selected plan
  const plan = plans.find((p) => p.id === body.planId);
  // Reject an unknown plan or a missing e-mail with 400 Bad Request
  if (!plan || !body.email || !String(body.email).includes("@")) {
    // Tell the frontend what is wrong (Danish, because it is shown to the customer)
    return Response.json({ error: "Vælg et abonnement og skriv en gyldig e-mail" }, { status: 400 });
  }
  // Simulate payment: 80 % succeed, 20 % are declined (same rule as the payment-service in Kafka-lab)
  const paid = Math.random() < 0.8;
  // Build the order
  const order = {
    // Order number: timestamp + 3 random characters, so two orders in the same millisecond never collide
    id: "ORD-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
    // Make sure the brand exists
    brand: findBrand(body.brand).id,
    // The selected plan
    planId: plan.id,
    // Customer e-mail in lower case
    email: String(body.email).toLowerCase(),
    // Result of the payment
    status: paid ? ("BETALT" as const) : ("AFVIST" as const),
    // Timestamp in ISO format
    createdAt: new Date().toISOString(),
  };
  // Try to save the order in the database
  try {
    await saveOrder(order);
  } catch (error) {
    // Database not responding: log the error and tell the user honestly with 503
    console.error("Could not save order", error);
    return Response.json({ error: "Vi kan ikke gemme ordrer lige nu. Prøv igen om lidt." }, { status: 503 });
  }
  // Only send a receipt for paid orders. If the e-mail fails, the order is still saved
  const mailSent = paid ? await sendReceipt(order) : false;
  // 201 Created on success, 402 Payment Required when declined. mailSent tells whether the e-mail went out
  return Response.json({ ...order, mailSent: mailSent }, { status: paid ? 201 : 402 });
}

// GET /api/orders?email=...&brand=...: returns the customer's orders for "Min side"
export async function GET(request: Request) {
  // Read the parameters from the URL
  const url = new URL(request.url);
  // E-mail in lower case
  const email = (url.searchParams.get("email") || "").toLowerCase();
  // Brand id
  const brand = findBrand(url.searchParams.get("brand") || undefined).id;
  // Try to fetch the orders
  try {
    // Send the customer's orders back
    return Response.json(await findOrders(email, brand));
  } catch (error) {
    // Database not responding: 503 instead of crashing the app
    console.error("Could not fetch orders", error);
    return Response.json({ error: "Vi kan ikke hente dine ordrer lige nu." }, { status: 503 });
  }
}
