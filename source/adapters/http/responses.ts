const UNSAFE_NAME_PATTERN = /[^\w .-]/gu;
export enum HttpResponseStatus {
  BAD_REQUEST = 400,
  CREATED = 201,
  EMPTY = 204,
  FORBIDDEN = 403,
  MISSING = 404,
  OK = 200,
  OUT_OF_SERVICE = 503,
  SERVER_ERROR = 500,
  SWITCHING_PROTOCOLS = 101,
  UNAUTHORIZED = 401,
}

const securityHeaders: Readonly<Record<string, string>> = {
  'Content-Security-Policy':
    "default-src 'self'; connect-src 'self'; img-src 'self' https://venda-imoveis.caixa.gov.br; base-uri 'none'; form-action 'self'; frame-ancestors 'none';",
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

export function jsonResponse(
  value: unknown,
  responseStatus: HttpResponseStatus = HttpResponseStatus.OK,
): Response {
  return Response.json(value, { headers: securityHeaders, status: responseStatus });
}

export function fileResponse(body: ReadableStream, fileName: string): Response {
  return new Response(body, {
    headers: {
      ...securityHeaders,
      'Content-Disposition': `attachment; filename="${asciiFileName(fileName)}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Content-Type': 'text/csv',
    },
    status: HttpResponseStatus.OK,
  });
}

function asciiFileName(fileName: string): string {
  return fileName.normalize('NFD').replaceAll(UNSAFE_NAME_PATTERN, '_');
}

export function csvResponse(text: string, fileName: string): Response {
  return new Response(text, {
    headers: {
      ...securityHeaders,
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Type': 'text/csv; charset=utf-8',
    },
    status: HttpResponseStatus.OK,
  });
}
