// Nodemailer sender e-mails via en SMTP-server (Mailpit lokalt eller Gmail)
import nodemailer from "nodemailer";
// Brands og abonnementer, så mailen får det rigtige navn og den rigtige pris
import { findBrand, plans } from "./brands";
// Typen for en ordre
import type { Order } from "./store";

// Mailserverens adresse. Uden SMTP_HOST sendes der ingen mail (praktisk til npm run dev)
const host = process.env.SMTP_HOST;
// Port: 1025 til Mailpit, 465 til Gmail
const port = Number(process.env.SMTP_PORT || "1025");
// Brugernavn og adgangskode. Tomme til Mailpit, udfyldt til Gmail
const user = process.env.SMTP_USER || "";
const pass = process.env.SMTP_PASS || "";
// Afsenderadressen, som kunden ser
const from = process.env.MAIL_FROM || "kundeservice@demo.local";

// Forbindelsen til mailserveren, kun hvis SMTP_HOST er sat
const transporter = host
  ? nodemailer.createTransport({
      // Hvilken server og port
      host: host,
      port: port,
      // Port 465 kræver krypteret forbindelse fra start (Gmail)
      secure: port === 465,
      // Log kun ind, hvis der er et brugernavn
      auth: user ? { user: user, pass: pass } : undefined,
      // Giv op efter 5 sekunder, så kunden ikke venter for længe
      connectionTimeout: 5000,
    })
  : null;

// Sender en kvittering for en betalt ordre. Returnerer true, hvis mailen blev sendt
export async function sendReceipt(order: Order): Promise<boolean> {
  // Ingen mailserver sat op: spring over
  if (!transporter) return false;
  // Finder brandets navn og abonnementets navn og pris
  const brand = findBrand(order.brand);
  const plan = plans.find((p) => p.id === order.planId);
  // Prøver at sende mailen
  try {
    await transporter.sendMail({
      // Afsender vises med brandets navn
      from: '"' + brand.name + '" <' + from + ">",
      // Modtager er kundens e-mail
      to: order.email,
      // Emnelinje
      subject: "Kvittering for dit abonnement hos " + brand.name,
      // Selve mailen som almindelig tekst
      text:
        "Tak for dit køb!\n\n" +
        "Ordrenummer: " + order.id + "\n" +
        "Abonnement: " + (plan ? plan.name : order.planId) + "\n" +
        "Pris: " + (plan ? plan.price : "?") + " kr./md.\n\n" +
        "Du kan se dine abonnementer på Min side.\n\n" +
        "Venlig hilsen\n" + brand.name,
    });
    // Mailen er sendt
    return true;
  } catch (error) {
    // Afsendelsen fejlede: log fejlen. Ordren er stadig gemt, så kunden mister intet
    console.error("Kunne ikke sende kvittering", error);
    return false;
  }
}
