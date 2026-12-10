// Henter abonnementer og brand-opslag
import { plans, findBrand } from "@/lib/brands";
// Henter funktionerne til at gemme og finde ordrer i Postgres
import { saveOrder, findOrders } from "@/lib/store";
// Henter funktionen, der sender kvitteringsmailen
import { sendReceipt } from "@/lib/mail";

// POST /api/orders: opretter en ordre, simulerer betalingen og sender kvittering
export async function POST(request: Request) {
  // Læser JSON fra browseren
  const body = await request.json();
  // Finder det valgte abonnement
  const plan = plans.find((p) => p.id === body.planId);
  // Afviser ugyldigt abonnement eller manglende e-mail med 400 Bad Request
  if (!plan || !body.email || !String(body.email).includes("@")) {
    // Fortæller frontend, hvad der er galt
    return Response.json({ error: "Vælg et abonnement og skriv en gyldig e-mail" }, { status: 400 });
  }
  // Simulerer betaling: 80 % lykkes, 20 % afvises (samme regel som payment-service i Kafka-lab)
  const paid = Math.random() < 0.8;
  // Bygger ordren
  const order = {
    // Ordrenummer: tidspunkt + 3 tilfældige tegn, så to ordrer i samme millisekund ikke får samme nummer
    id: "ORD-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(),
    // Sikrer, at brandet findes
    brand: findBrand(body.brand).id,
    // Det valgte abonnement
    planId: plan.id,
    // Kundens e-mail i små bogstaver
    email: String(body.email).toLowerCase(),
    // Resultatet af betalingen
    status: paid ? ("BETALT" as const) : ("AFVIST" as const),
    // Tidspunkt i ISO-format
    createdAt: new Date().toISOString(),
  };
  // Prøver at gemme ordren i databasen
  try {
    await saveOrder(order);
  } catch (error) {
    // Databasen svarer ikke: log fejlen og sig det ærligt til brugeren med 503
    console.error("Kunne ikke gemme ordre", error);
    return Response.json({ error: "Vi kan ikke gemme ordrer lige nu. Prøv igen om lidt." }, { status: 503 });
  }
  // Kvittering sendes kun ved betalt ordre. Fejler mailen, er ordren stadig gemt
  const mailSent = paid ? await sendReceipt(order) : false;
  // 201 Created ved succes, 402 Payment Required ved afvist betaling. mailSent fortæller, om mailen gik
  return Response.json({ ...order, mailSent: mailSent }, { status: paid ? 201 : 402 });
}

// GET /api/orders?email=...&brand=...: henter kundens ordrer til "Min side"
export async function GET(request: Request) {
  // Læser parametrene fra URL'en
  const url = new URL(request.url);
  // E-mail i små bogstaver
  const email = (url.searchParams.get("email") || "").toLowerCase();
  // Brandets id
  const brand = findBrand(url.searchParams.get("brand") || undefined).id;
  // Prøver at hente ordrerne
  try {
    // Sender kundens ordrer tilbage
    return Response.json(await findOrders(email, brand));
  } catch (error) {
    // Databasen svarer ikke: 503 i stedet for at appen går ned
    console.error("Kunne ikke hente ordrer", error);
    return Response.json({ error: "Vi kan ikke hente dine ordrer lige nu." }, { status: 503 });
  }
}
