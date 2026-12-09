export enum HttpStatus {
  BAD_REQUEST = 400,
  FORBIDDEN = 403,
  MISSING = 404,
  OK = 200,
  SEE_OTHER = 303,
  UNAUTHORIZED = 401,
}

const securityHeaders: Readonly<Record<string, string>> = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none';",
  "Referrer-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
};

export function htmlResponse(
  body: string,
  status: HttpStatus = HttpStatus.OK,
  cookie: string | null = null,
): Response {
  const headers = new Headers({ ...securityHeaders, "Content-Type": "text/html; charset=utf-8" });
  if (cookie != null) {
    headers.append("Set-Cookie", cookie);
  }
  return new Response(body, { headers, status });
}

export function redirect(location: string, cookie: string | null = null): Response {
  const headers = new Headers({ ...securityHeaders, Location: location });
  if (cookie != null) {
    headers.append("Set-Cookie", cookie);
  }
  return new Response(null, { headers, status: HttpStatus.SEE_OTHER });
}

export function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), {
    headers: { ...securityHeaders, "Content-Type": "application/json; charset=utf-8" },
    status: HttpStatus.OK,
  });
}

export function csvResponse(text: string, fileName: string): Response {
  return new Response(text, {
    headers: {
      ...securityHeaders,
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Content-Type": "text/csv; charset=utf-8",
    },
    status: HttpStatus.OK,
  });
}

export function textResponse(text: string, status: HttpStatus): Response {
  return new Response(text, {
    headers: { ...securityHeaders, "Content-Type": "text/plain; charset=utf-8" },
    status,
  });
}
