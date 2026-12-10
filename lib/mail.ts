// Nodemailer sends e-mails through an SMTP server (Mailpit locally or Gmail)
import nodemailer from "nodemailer";
// Brands and plans, so the e-mail gets the right name and price
import { findBrand, plans } from "./brands";
// The order type
import type { Order } from "./store";

// Mail server address. Without SMTP_HOST no e-mail is sent (handy for npm run dev)
const host = process.env.SMTP_HOST;
// Port: 1025 for Mailpit, 465 for Gmail
const port = Number(process.env.SMTP_PORT || "1025");
// Username and password. Empty for Mailpit, filled in for Gmail
const user = process.env.SMTP_USER || "";
const pass = process.env.SMTP_PASS || "";
// Sender address shown to the customer
const from = process.env.MAIL_FROM || "kundeservice@demo.local";

// Connection to the mail server, only if SMTP_HOST is set
const transporter = host
  ? nodemailer.createTransport({
      // Which server and port
      host: host,
      port: port,
      // Port 465 requires an encrypted connection from the start (Gmail)
      secure: port === 465,
      // Only log in if there is a username
      auth: user ? { user: user, pass: pass } : undefined,
      // Give up after 5 seconds so the customer does not wait too long
      connectionTimeout: 5000,
    })
  : null;

// Send a receipt for a paid order. Returns true if the e-mail was sent
export async function sendReceipt(order: Order): Promise<boolean> {
  // No mail server configured: skip
  if (!transporter) return false;
  // Look up the brand name and the plan name and price
  const brand = findBrand(order.brand);
  const plan = plans.find((p) => p.id === order.planId);
  // Try to send the e-mail
  try {
    await transporter.sendMail({
      // Sender shown with the brand name
      from: '"' + brand.name + '" <' + from + ">",
      // Recipient is the customer's e-mail
      to: order.email,
      // Subject line (Danish, because the customers are Danish)
      subject: "Kvittering for dit abonnement hos " + brand.name,
      // The e-mail body as plain text
      text:
        "Tak for dit køb!\n\n" +
        "Ordrenummer: " + order.id + "\n" +
        "Abonnement: " + (plan ? plan.name : order.planId) + "\n" +
        "Pris: " + (plan ? plan.price : "?") + " kr./md.\n\n" +
        "Du kan se dine abonnementer på Min side.\n\n" +
        "Venlig hilsen\n" + brand.name,
    });
    // The e-mail was sent
    return true;
  } catch (error) {
    // Sending failed: log the error. The order is still saved, so the customer loses nothing
    console.error("Could not send receipt", error);
    return false;
  }
}
