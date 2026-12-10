// GET /api/health: Kubernetes calls this to check that the app is alive
export function GET() {
  // Answer "ok". If the app stops answering, Kubernetes restarts the pod
  return Response.json({ status: "ok", brand: process.env.BRAND || "nordposten" });
}
