import "server-only";
import { z } from "zod";

const MAX_BODY_BYTES = 16 * 1024;

export class BadRequest extends Error {
  constructor(
    message: string,
    public fields?: Record<string, string>,
    public status = 400,
  ) {
    super(message);
  }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** Read a small body as text (for signature checks) with a hard size cap. */
export async function readText(req: Request, max = MAX_BODY_BYTES): Promise<string> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > max) throw new BadRequest("Request too large", undefined, 413);
  const text = await req.text();
  if (Buffer.byteLength(text) > max) throw new BadRequest("Request too large", undefined, 413);
  return text;
}

/** Parse and validate a JSON body against a zod schema. */
export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    throw new BadRequest("Expected JSON", undefined, 415);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(await readText(req));
  } catch (err) {
    if (err instanceof BadRequest) throw err;
    throw new BadRequest("Invalid JSON");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fields[key] ??= issue.message;
    }
    throw new BadRequest("Please check the highlighted fields.", fields);
  }
  return parsed.data;
}

/** Same-origin check for browser POSTs (defence in depth on top of SameSite cookies). */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!host || new URL(origin).host !== host) throw new BadRequest("Cross-origin request blocked", undefined, 403);
}
