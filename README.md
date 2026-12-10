# ordre-web-next – white-label abonnementsbutik

**Formål:** At vise full-stack og white-label i praksis: ét Next.js-image, der kører som to forskellige avisbrands og gemmer ordrer i Postgres. Det eneste, der adskiller brandsene, er konfigurationen. Brandsene er fiktive.

## Hvad casen beviser

| Krav i jobopslaget | Det viser casen |
| --- | --- |
| React / Next.js | Next.js (App Router), TypeScript og Tailwind |
| REST API | `/api/plans`, `/api/orders`, `/api/health` |
| White-label | Ét image, to brands. Kun konfigurationen skifter |
| Køb og selvbetjening | Køb → Betal → Kvittering → Min side |
| Docker | Image i 3 trin, kører som ikke-root. Docker Compose starter alt med én kommando |
| Kubernetes | Deployments med 2 pods, Services, ConfigMaps, Secret, StatefulSet til Postgres, probes, rolling update og autoskalering |
| Postgres | Ordrer i `orders`-tabellen, data overlever genstart, beskyttet mod SQL-injection |
| Kvitteringsmail | Sendes ved betalt ordre. Mailpit fanger mails lokalt, Gmail kan slås til via `.env` |
| Fejlhåndtering | Mailserver nede → ordren gemmes alligevel. Database nede → HTTP 503 og en venlig besked. Appen går ikke ned og kommer selv tilbage. Afvist betaling → brugeren kan prøve igen uden at miste sit valg |
| Event-baseret arkitektur (plus) | Næste skridt: ordren sendes som event til Kafka-lab |

## Arkitektur

```
                  Docker-image: ordre-web-next:1.2.0  (bygges én gang)
                                   │
              ┌────────────────────┴────────────────────┐
     ConfigMap BRAND=nordposten               ConfigMap BRAND=bypuls
              │                                          │
   Deployment nordposten (2 pods)          Deployment bypuls (2 pods)
              │                                          │
   Service :30001                           Service :30002
              │                                          │
              └──────────► Next.js (App Router) ◄────────┘
                  Køb → Betal → Kvittering → Min side
                                   │
                     REST API: /api/plans  /api/orders  /api/health
                                   │
                     Betaling simuleret: 80 % BETALT, 20 % AFVIST
                                   │
                  Postgres (StatefulSet + 1 GB disk)   Mailpit / Gmail (kvittering)
```

## Datamodel (ER-diagram)

```
┌────────────────────────────────────────┐
│ orders                                 │
├────────────────────────────────────────┤
│ PK id          TEXT                    │  fx ORD-MXHDP2RCHLI
│    brand       TEXT     NOT NULL       │  nordposten | bypuls
│    plan_id     TEXT     NOT NULL       │  digital | weekend | alt
│    email       TEXT     NOT NULL       │
│    status      TEXT     NOT NULL       │  CHECK: BETALT | AFVIST
│    created_at  TIMESTAMPTZ NOT NULL    │
├────────────────────────────────────────┤
│ INDEX (email, brand)  → hurtig Min side│
└────────────────────────────────────────┘
```
Abonnementer og brands ligger i kode (`lib/brands.ts`), fordi de sjældent ændres. Tabellen oprettes automatisk ved første kald.

## Valg og begrundelser

| Valg | Hvorfor |
| --- | --- |
| Brands i én fil (`lib/brands.ts`) | Et nyt brand kræver én ny blok og ingen ny kode. Det er kernen i white-label. |
| Farver som CSS-variabler + Tailwind | Komponenterne skriver `bg-brand`. Hvilken farve det bliver, bestemmer brandet. |
| Brand via miljøvariablen `BRAND` | Samme image kører som alle brands. Man bygger og tester én gang. |
| Postgres frem for NoSQL | En ordre har faste felter og kræver sikre transaktioner. Det passer til en tabel. |
| Én database, kolonnen `brand` | Simpelt til demo. I produktion kunne hvert brand få sin egen database. |
| Parametre `$1, $2` i SQL | Beskytter mod SQL-injection. |
| Advisory lock ved oprettelse af tabel | To pods, der starter samtidig, kan ikke støde sammen. |
| HTTP 503, når databasen er nede | Brugeren får en ærlig besked, og appen går ikke ned. Testet: appen kommer selv tilbage, når databasen er oppe igen. |
| Secret til databasens adgangskode | Adgangskoden står ikke i Deployment-filerne. |
| `output: standalone` + Docker i 3 trin | Lille image uden kildekode og dev-pakker. Kører som bruger `node`, ikke root. |
| 2 pods, rolling update, probes | Ingen nedetid ved opdatering. Kubernetes genstarter en pod, der ikke svarer. |

## Kendte begrænsninger (bevidst, det er en demo)

- Adgangskoden `ordre123` står i klar tekst. I produktion bruges fx Azure Key Vault eller AWS Secrets Manager.
- Én Postgres-pod uden backup. I produktion bruges en managed database (fx AWS RDS).
- Betalingen er simuleret. **Næste skridt:** send ordren som event til Kafka-lab (order-service → payment-service).

## Kør med Docker Compose (anbefalet)

```
docker compose up --build
```
- Nordposten: http://localhost:3001
- BYPULS: http://localhost:3002
- Postgres: localhost:5432 (bruger `ordre`, adgangskode `ordre123`)
- Mail-indbakke (Mailpit): http://localhost:8025

**Rigtig mail til Gmail:** kopiér `.env.example` til `.env`, udfyld din Gmail-adresse og en app-adgangskode, og kør `docker compose up -d`.

Ordrerne overlever `docker compose down` og `up`. Vil du slette dem, kør `docker compose down -v`.

## Kør i Kubernetes (Docker Desktop)

1. Slå Kubernetes til i Docker Desktop (Settings → Kubernetes).
2. Byg imaget og læg demoen i clusteren:
```
docker build -t ordre-web-next:1.2.0 .
kubectl apply -f k8s/00-namespace.yaml
kubectl apply -f k8s/
kubectl get pods -n ordre-web
```
3. Åbn http://localhost:30001 (Nordposten), http://localhost:30002 (BYPULS) og http://localhost:30025 (mail-indbakke).

Ser du `ErrImagePull`, kan clusteren ikke se dit lokale image. Vælg så "kubeadm" som cluster-type i Docker Desktop.
`30-hpa.yaml` (autoskalering) kræver metrics-server. Uden den gør filen ingen skade, men skalerer heller ikke.

## Flyt til en anden pc uden internet

```
docker compose build
docker save -o ordre-web-next.tar ordre-web-next:1.2.0 postgres:16-alpine axllent/mailpit:latest
```
På den anden pc: `docker load -i ordre-web-next.tar` og derefter `docker compose up` (uden `--build`).

## Kør uden Docker

```
npm install
npm run dev
```
Uden `DATABASE_URL` gemmes ordrer i hukommelsen. Det er praktisk til hurtig udvikling.

## API

| Metode | URL | Svar |
| --- | --- | --- |
| GET | `/api/plans` | Liste over abonnementer |
| POST | `/api/orders` | `{ planId, email, brand }` → 201 BETALT, 402 AFVIST, 400 forkert input, 503 database nede |
| GET | `/api/orders?email=&brand=` | Kundens ordrer til Min side |
| GET | `/api/health` | Bruges af Kubernetes-probes |
