export enum HttpStatus {
  BAD_REQUEST = 400,
  CREATED = 201,
  FORBIDDEN = 403,
  MISSING = 404,
  OK = 200,
  SERVER_ERROR = 500,
  UNAUTHORIZED = 401,
}

const securityHeaders: Readonly<Record<string, string>> = {
  'Content-Security-Policy':
    "default-src 'self'; connect-src 'self' https://viacep.com.br https://brasilapi.com.br https://opencep.com https://cep.awesomeapi.com.br https://servicodados.ibge.gov.br; img-src 'self' https://venda-imoveis.caixa.gov.br; base-uri 'none'; form-action 'self'; frame-ancestors 'none';",
  'Referrer-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};

export function jsonResponse(value: unknown, status: HttpStatus = HttpStatus.OK): Response {
  return Response.json(value, { headers: securityHeaders, status });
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
