// Postgres-klienten. Pool genbruger forbindelser, så hver forespørgsel ikke skal logge ind forfra
import { Pool } from "pg";

// En ordre, som den gemmes
export type Order = {
  // Unikt ordrenummer
  id: string;
  // Hvilket brand ordren er købt under
  brand: string;
  // Hvilket abonnement der er købt
  planId: string;
  // Kundens e-mail
  email: string;
  // Resultatet af betalingen
  status: "BETALT" | "AFVIST";
  // Hvornår ordren blev oprettet
  createdAt: string;
};

// Adressen til databasen kommer fra Docker Compose eller Kubernetes
const databaseUrl = process.env.DATABASE_URL;

// Forbindelsen til Postgres. Mangler DATABASE_URL, bruges hukommelsen (praktisk til npm run dev)
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;

// Afbrydes en ledig forbindelse (fx ved genstart af databasen), logges det i stedet for at appen går ned
if (pool) {
  pool.on("error", (error) => console.error("Databaseforbindelse afbrudt", error.message));
}

// Reserve-lager i hukommelsen, kun når der ingen database er
const memory: Order[] = [];

// Husker, om tabellen allerede er oprettet, så det kun sker én gang pr. pod
let tableReady = false;

// Opretter tabellen, hvis den ikke findes. Sikkert at køre mange gange
async function ensureTable(db: Pool) {
  // Springer over, hvis det allerede er gjort
  if (tableReady) return;
  // Laver tabellen og et indeks til hurtig søgning på Min side.
  // Låsen (advisory lock) sikrer, at to pods ikke opretter tabellen samtidig og får en fejl
  await db.query(`
    BEGIN;
    SELECT pg_advisory_xact_lock(4242);
    CREATE TABLE IF NOT EXISTS orders (
      id         TEXT PRIMARY KEY,
      brand      TEXT NOT NULL,
      plan_id    TEXT NOT NULL,
      email      TEXT NOT NULL,
      status     TEXT NOT NULL CHECK (status IN ('BETALT', 'AFVIST')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS orders_email_brand_idx ON orders (email, brand);
    COMMIT;
  `);
  // Husker, at tabellen findes
  tableReady = true;
}

// Gemmer en ny ordre
export async function saveOrder(order: Order) {
  // Uden database: læg ordren forrest i hukommelsen
  if (!pool) {
    memory.unshift(order);
    return;
  }
  // Sikrer, at tabellen findes
  await ensureTable(pool);
  // Indsætter ordren. $1, $2 ... beskytter mod SQL-injection
  await pool.query(
    "INSERT INTO orders (id, brand, plan_id, email, status, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [order.id, order.brand, order.planId, order.email, order.status, order.createdAt]
  );
}

// Henter alle ordrer for én e-mail under ét brand, nyeste først
export async function findOrders(email: string, brand: string): Promise<Order[]> {
  // Uden database: filtrér listen i hukommelsen
  if (!pool) {
    return memory.filter((o) => o.email === email && o.brand === brand);
  }
  // Sikrer, at tabellen findes
  await ensureTable(pool);
  // Henter ordrerne og omdøber kolonnerne, så de passer til frontend
  const result = await pool.query(
    `SELECT id, brand, plan_id AS "planId", email, status, created_at AS "createdAt"
       FROM orders WHERE email = $1 AND brand = $2 ORDER BY created_at DESC`,
    [email, brand]
  );
  // Returnerer rækkerne
  return result.rows;
}
