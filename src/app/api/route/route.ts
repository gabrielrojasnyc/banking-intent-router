import { routeQuery } from "@/router/route";

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const query =
    typeof (body as { query?: unknown })?.query === "string"
      ? (body as { query: string }).query
      : "";

  const response = await routeQuery(query, {}, request.signal);
  if (response === null) return new Response(null, { status: 204 });

  return Response.json(response);
}
