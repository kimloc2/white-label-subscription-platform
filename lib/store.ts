// Postgres client. A Pool reuses connections so each request does not have to log in again
import { Pool } from "pg";

// An order as it is stored
export type Order = {
  // Unique order number
  id: string;
  // Brand the order was placed under
  brand: string;
  // Subscription plan that was bought
  planId: string;
  // Customer e-mail
  email: string;
  // Result of the payment
  status: "BETALT" | "AFVIST";
  // When the order was created
  createdAt: string;
};

// Database address, set by Docker Compose or Kubernetes
const databaseUrl = process.env.DATABASE_URL;

// Connection to Postgres. Without DATABASE_URL, orders are kept in memory (handy for npm run dev)
const pool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;

// If an idle connection is dropped (e.g. the database restarts), log it instead of crashing the app
if (pool) {
  pool.on("error", (error) => console.error("Database connection lost", error.message));
}

// In-memory fallback, only used when there is no database
const memory: Order[] = [];

// Remembers whether the table has been created, so it only happens once per pod
let tableReady = false;

// Create the table if it does not exist. Safe to run many times
async function ensureTable(db: Pool) {
  // Skip if it has already been done
  if (tableReady) return;
  // Create the table and an index for fast lookups on "Min side".
  // The advisory lock makes sure two pods starting at the same time do not collide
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
  // Remember that the table exists
  tableReady = true;
}

// Save a new order
export async function saveOrder(order: Order) {
  // No database: put the order first in memory
  if (!pool) {
    memory.unshift(order);
    return;
  }
  // Make sure the table exists
  await ensureTable(pool);
  // Insert the order. $1, $2 ... protect against SQL injection
  await pool.query(
    "INSERT INTO orders (id, brand, plan_id, email, status, created_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [order.id, order.brand, order.planId, order.email, order.status, order.createdAt]
  );
}

// Get all orders for one e-mail under one brand, newest first
export async function findOrders(email: string, brand: string): Promise<Order[]> {
  // No database: filter the in-memory list
  if (!pool) {
    return memory.filter((o) => o.email === email && o.brand === brand);
  }
  // Make sure the table exists
  await ensureTable(pool);
  // Fetch the orders and rename the columns to match the frontend
  const result = await pool.query(
    `SELECT id, brand, plan_id AS "planId", email, status, created_at AS "createdAt"
       FROM orders WHERE email = $1 AND brand = $2 ORDER BY created_at DESC`,
    [email, brand]
  );
  // Return the rows
  return result.rows;
}
