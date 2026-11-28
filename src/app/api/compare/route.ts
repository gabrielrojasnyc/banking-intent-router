import { compareQuery } from "@/router/compare";

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const query =
    typeof (body as { query?: unknown })?.query === "string"
      ? (body as { query: string }).query
      : "";

  const comparison = await compareQuery(query, {}, request.signal);
  if (comparison === null) return new Response(null, { status: 204 });

  return Response.json(comparison);
}
