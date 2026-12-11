import type { PhotoFile } from '#source/application/ports';

export enum HttpStatus {
  BAD_REQUEST = 400,
  CREATED = 201,
  EMPTY = 204,
  FORBIDDEN = 403,
  MISSING = 404,
  OK = 200,
  SERVER_ERROR = 500,
  SWITCHING_PROTOCOLS = 101,
  UNAUTHORIZED = 401,
}

const PHOTO_CACHE_SECONDS = 86_400;
const securityHeaders: Readonly<Record<string, string>> = {
  'Content-Security-Policy':
    "default-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none';",
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

export function jsonResponse(value: unknown, status: HttpStatus = HttpStatus.OK): Response {
  return Response.json(value, { headers: securityHeaders, status });
}

export function fileResponse(body: ReadableStream, fileName: string): Response {
  return new Response(body, {
    headers: {
      ...securityHeaders,
      'Content-Disposition': `attachment; filename="${asciiFileName(fileName)}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      'Content-Type': 'text/csv',
    },
    status: HttpStatus.OK,
  });
}

function asciiFileName(fileName: string): string {
  return fileName.normalize('NFD').replaceAll(/[^\w .-]/gu, '_');
}

export function photoResponse(file: PhotoFile): Response {
  return new Response(new Uint8Array(file.content), {
    headers: {
      ...securityHeaders,
      'Cache-Control': `private, max-age=${String(PHOTO_CACHE_SECONDS)}`,
      'Content-Type': file.contentType,
    },
    status: HttpStatus.OK,
  });
}

export function csvResponse(text: string, fileName: string): Response {
  return new Response(text, {
    headers: {
      ...securityHeaders,
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Type': 'text/csv; charset=utf-8',
    },
    status: HttpStatus.OK,
  });
}
