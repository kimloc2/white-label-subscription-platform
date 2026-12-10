// Henter listen over abonnementer
import { plans } from "@/lib/brands";

// GET /api/plans: returnerer alle abonnementer som JSON
export function GET() {
  // Sender abonnementerne til frontend
  return Response.json(plans);
}
