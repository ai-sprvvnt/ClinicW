import { environment } from '../persistence/prisma.mjs';

export async function request(method, pathname, { body, rawBody, form, cookie, ip } = {}) {
  const headers = new Headers();
  let payload;
  if (form) payload = form;
  else if (rawBody !== undefined) { headers.set('content-type', 'application/json'); payload = rawBody; }
  else if (body !== undefined) { headers.set('content-type', 'application/json'); payload = JSON.stringify(body); }
  if (cookie) headers.set('cookie', cookie);
  if (ip) headers.set('x-forwarded-for', ip);
  const response = await fetch(new URL(pathname, environment.baseUrl), { method, headers, body: payload, redirect: 'manual' });
  const text = await response.text();
  let json = null;
  if (response.headers.get('content-type')?.includes('application/json')) { try { json = JSON.parse(text); } catch {} }
  return {
    status: response.status,
    text,
    json,
    headers: {
      contentType: response.headers.get('content-type'),
      contentDisposition: response.headers.get('content-disposition'),
      cacheControl: response.headers.get('cache-control'),
      location: response.headers.get('location'),
      setCookie: response.headers.get('set-cookie'),
    },
  };
}

export async function login(email, password, ip) {
  const response = await request('POST', '/api/auth/login', { body: { email, password }, ip });
  const raw = response.headers.setCookie || '';
  const match = raw.match(/(?:^|,\s*)clinic_session=([^;,]*)/);
  const attributes = raw.split(';').slice(1).map((x) => x.trim().toLowerCase());
  return {
    ...response,
    cookie: match ? `clinic_session=${match[1]}` : null,
    cookieMeta: {
      present: Boolean(match), httpOnly: attributes.includes('httponly'), secure: attributes.includes('secure'),
      sameSiteLax: attributes.includes('samesite=lax'), pathRoot: attributes.includes('path=/'), hasExpires: attributes.some((x) => x.startsWith('expires=')),
      clearsCookie: /clinic_session=;/i.test(raw) && attributes.some((x) => x.startsWith('expires=thu, 01 jan 1970')),
    },
  };
}