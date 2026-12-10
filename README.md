# White-label Subscription Platform

**Purpose:** Show full-stack and white-label development in practice: one Next.js image that runs as two different newspaper brands, stores orders in Postgres and sends receipt e-mails. The only thing that separates the brands is configuration. The brands are fictional, and the user interface is in Danish because the target customers are Danish.

## What this project demonstrates

| Capability | How it is shown |
| --- | --- |
| React / Next.js | Next.js (App Router), TypeScript and Tailwind |
| REST API | `/api/plans`, `/api/orders`, `/api/health` |
| White-label | One image, two brands. Only the configuration changes |
| Purchase and self-service | Choose plan → Pay → Receipt → My page |
| Docker | 3-stage image, runs as non-root. Docker Compose starts everything with one command |
| Kubernetes | Deployments with 2 pods, Services, ConfigMaps, Secret, StatefulSet for Postgres, probes, rolling updates and autoscaling |
| Postgres | Orders in the `orders` table, data survives restarts, protected against SQL injection |
| Receipt e-mail | Sent for paid orders. Mailpit catches e-mails locally, Gmail can be enabled via `.env` |
| Failure handling | Mail server down → the order is still saved. Database down → HTTP 503 and a friendly message, the app does not crash and recovers by itself. Payment declined → the user can retry without losing their choice |
| Event-driven architecture | Next step: publish the order as an event to Kafka |

## Architecture

```
                  Docker image: ordre-web-next:1.2.0  (built once)
                                   │
              ┌────────────────────┴────────────────────┐
     ConfigMap BRAND=nordposten               ConfigMap BRAND=bypuls
              │                                          │
   Deployment nordposten (2 pods)          Deployment bypuls (2 pods)
              │                                          │
   Service :30001                           Service :30002
              │                                          │
              └──────────► Next.js (App Router) ◄────────┘
                  Choose plan → Pay → Receipt → My page
                                   │
                     REST API: /api/plans  /api/orders  /api/health
                                   │
                     Simulated payment: 80 % PAID, 20 % DECLINED
                                   │
                  Postgres (StatefulSet + 1 GB disk)   Mailpit / Gmail (receipt)
```

## Data model (ER diagram)

```
┌────────────────────────────────────────┐
│ orders                                 │
├────────────────────────────────────────┤
│ PK id          TEXT                    │  e.g. ORD-MXHDP2RCHLI
│    brand       TEXT     NOT NULL       │  nordposten | bypuls
│    plan_id     TEXT     NOT NULL       │  digital | weekend | alt
│    email       TEXT     NOT NULL       │
│    status      TEXT     NOT NULL       │  CHECK: BETALT | AFVIST
│    created_at  TIMESTAMPTZ NOT NULL    │
├────────────────────────────────────────┤
│ INDEX (email, brand)  → fast My page   │
└────────────────────────────────────────┘
```
Plans and brands live in code (`lib/brands.ts`) because they rarely change. The table is created automatically on the first request. Status values are Danish: `BETALT` = paid, `AFVIST` = declined.

## Design decisions

| Decision | Why |
| --- | --- |
| Brands in one file (`lib/brands.ts`) | A new brand needs one new block and no new code. This is the core of white-label. |
| Colours as CSS variables + Tailwind | Components use `bg-brand`. The brand decides which colour that is. |
| Brand selected by the `BRAND` environment variable | The same image runs as every brand. Build and test once. |
| Postgres instead of NoSQL | An order has fixed fields and needs safe transactions. That fits a table. |
| One database, `brand` column | Simple for the demo. In production each brand could get its own database. |
| Parameters `$1, $2` in SQL | Protects against SQL injection. |
| Advisory lock when creating the table | Two pods starting at the same time cannot collide. |
| HTTP 503 when the database is down | The user gets an honest message and the app does not crash. Tested: the app recovers by itself when the database is back. |
| Receipt failure does not fail the order | The payment is the important part. A missing e-mail is logged, the order is kept. |
| Secret for the database password | The password is not in the Deployment files. |
| `output: standalone` + 3-stage Docker build | Small image without source code or dev packages. Runs as user `node`, not root. |
| 2 pods, rolling update, probes | No downtime during updates. Kubernetes restarts a pod that stops answering. |

## Known limitations (on purpose, this is a demo)

- **My page has no login.** Anyone who knows an e-mail can see its orders. Next step: send a login link by e-mail.
- The database password `ordre123` is in plain text. In production it would come from a secret manager (e.g. Azure Key Vault or AWS Secrets Manager).
- One Postgres pod without backup. In production a managed database would be used (e.g. AWS RDS).
- The payment is simulated. Next step: publish the order as an event to Kafka (order-service → payment-service).

## Run with Docker Compose (recommended)

```
docker compose up --build
```
- Nordposten: http://localhost:3001
- BYPULS: http://localhost:3002
- Mail inbox (Mailpit): http://localhost:8025
- Postgres: localhost:5432 (user `ordre`, password `ordre123`)

**Real e-mail via Gmail:** copy `.env.example` to `.env`, fill in your Gmail address and an app password, and run `docker compose up -d`.

Orders survive `docker compose down` and `up`. To delete them, run `docker compose down -v`.

## Run in Kubernetes (Docker Desktop)

1. Enable Kubernetes in Docker Desktop (Settings → Kubernetes).
2. Build the image and deploy the demo:
```
docker build -t ordre-web-next:1.2.0 .
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/
kubectl get pods -n ordre-web
```
3. Open http://localhost:30001 (Nordposten), http://localhost:30002 (BYPULS) and http://localhost:30025 (mail inbox).

If you see `ErrImagePull`, the cluster cannot see your local image. Choose "kubeadm" as the cluster type in Docker Desktop.
`30-hpa.yaml` (autoscaling) requires metrics-server. Without it, the file does no harm but does not scale either.

## Move to another machine without internet

```
docker compose build
docker save -o ordre-web-next.tar ordre-web-next:1.2.0 postgres:16-alpine axllent/mailpit:latest
```
On the other machine: `docker load -i ordre-web-next.tar`, then `docker compose up` (without `--build`).

## Run without Docker

```
npm install
npm run dev
```
Without `DATABASE_URL`, orders are kept in memory. Handy for quick development.

## API

| Method | URL | Response |
| --- | --- | --- |
| GET | `/api/plans` | List of subscription plans |
| POST | `/api/orders` | `{ planId, email, brand }` → 201 paid, 402 declined, 400 invalid input, 503 database down |
| GET | `/api/orders?email=&brand=` | The customer's orders for My page |
| GET | `/api/health` | Used by the Kubernetes probes |
