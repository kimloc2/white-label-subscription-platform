// GET /api/health: Kubernetes kalder denne for at se, om appen lever
export function GET() {
  // Svarer "ok". Svarer appen ikke, genstarter Kubernetes poden
  return Response.json({ status: "ok", brand: process.env.BRAND || "nordposten" });
}
