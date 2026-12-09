// Permanent HTTP tombstone for the retired recommendation endpoint under CW-SEC-01C2-D1.1.
const headers = {
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
};

function retired(head = false): Response {
  return new Response(head ? null : JSON.stringify({ error: 'Not Found' }), {
    status: 404,
    headers,
  });
}

export function GET(): Response {
  return retired();
}

export function POST(): Response {
  return retired();
}

export function PUT(): Response {
  return retired();
}

export function PATCH(): Response {
  return retired();
}

export function DELETE(): Response {
  return retired();
}

export function HEAD(): Response {
  return retired(true);
}

export function OPTIONS(): Response {
  return retired();
}
