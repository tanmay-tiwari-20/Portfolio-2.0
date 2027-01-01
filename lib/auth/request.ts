import "next/dist/compiled/server-only";

const FORBIDDEN_JSON_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export type BoundedJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; error: string };

/**
 * Reads and parses an admin JSON request body with strict Content-Type,
 * streaming byte-size enforcement, and prototype-pollution key stripping.
 */
export async function readBoundedJson(
  req: Request,
  maxBytes: number,
): Promise<BoundedJsonResult> {
  const contentType = req.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.startsWith("application/json")) {
    return { ok: false, status: 400, error: "Invalid content type." };
  }

  const declaredLength = Number(req.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, status: 413, error: "Request body is too large." };
  }

  if (!req.body) {
    return { ok: false, status: 400, error: "Invalid request body." };
  }

  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        text += decoder.decode();
        break;
      }
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return { ok: false, status: 413, error: "Request body is too large." };
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return { ok: false, status: 400, error: "Invalid request body." };
  } finally {
    reader.releaseLock();
  }

  try {
    const data: unknown = JSON.parse(text, (key, value) =>
      FORBIDDEN_JSON_KEYS.has(key) ? undefined : value,
    );
    return { ok: true, data };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload." };
  }
}

export function isSafeRecordId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 1 &&
    value.length <= 160 &&
    !/[\u0000-\u001f\u007f]/.test(value)
  );
}

export function isSafeCloudinaryPublicId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 200 &&
    /^portfolio\/[a-zA-Z0-9/_-]+$/.test(value) &&
    !value.includes("..") &&
    !value.includes("//")
  );
}
