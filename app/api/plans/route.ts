// The list of subscription plans
import { plans } from "@/lib/brands";

// GET /api/plans: returns all plans as JSON
export function GET() {
  // Send the plans to the frontend
  return Response.json(plans);
}
