import { labPick, type LabPick } from "@/router/labPick";
import { routeQuery, type RouteResponse } from "@/router/route";

export interface CompareResponse {
  jev: RouteResponse;
  lab: LabPick;
}

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const query =
    typeof (body as { query?: unknown })?.query === "string"
      ? (body as { query: string }).query
      : "";

  // Both sides start together so neither latency includes the other's wait.
  const [jev, lab] = await Promise.all([
    routeQuery(query, {}, request.signal),
    labPick(query.trim().slice(0, 280)),
  ]);
  if (jev === null) return new Response(null, { status: 204 });

  return Response.json({ jev, lab } satisfies CompareResponse);
}
