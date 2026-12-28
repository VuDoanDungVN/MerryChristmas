// Cloudflare Worker for the shared music library.
//
//   GET    /api/music/:id   public   streams the song from R2 (supports Range, so the player can seek)
//   PUT    /api/music/:id   admin    stores the uploaded file in R2
//   DELETE /api/music/:id   admin    removes it
//   /api/ny-music/:id       the same three calls for the Happy New Year event: its admins live in another Firebase
//                           project (FIREBASE_PROJECT_ID_NY) and its songs are kept under a separate R2 prefix.
//
// Everything else is served from the static assets (the Vite build). The list of songs (names, order) lives in
// Firestore (`music` collection, admin-only writes); this Worker only holds the audio bytes.
//
// "Admin" is checked without any secret: the caller's Firebase ID token is used to read the caller's own
// `users/{uid}` document through the Firestore REST API. Firestore itself validates the token and the rules only
// allow a user to read their own document, so a forged or expired token simply cannot read it.

const MAX_BYTES = 60 * 1024 * 1024;
const ID_RE = /^[a-zA-Z0-9_-]{6,64}$/;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Range, If-None-Match',
  'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges, Content-Length, ETag',
  'Access-Control-Max-Age': '86400',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });
}

function decodePayload(token) {
  try {
    const part = token.split('.')[1];
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const pad = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    return JSON.parse(atob(pad));
  } catch {
    return null;
  }
}

/** true only if the bearer token is a valid Firebase token of a user whose users/{uid}.role is "admin". */
async function isAdmin(request, project, databaseId) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return false;
  const p = decodePayload(token);
  if (!p || p.aud !== project || p.iss !== `https://securetoken.google.com/${project}`) return false;
  if (typeof p.exp !== 'number' || p.exp * 1000 < Date.now()) return false;
  const uid = p.sub;
  if (typeof uid !== 'string' || !/^[A-Za-z0-9]{1,128}$/.test(uid)) return false;
  const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/${databaseId}/documents/users/${uid}`;
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return false;
    const doc = await res.json();
    return doc?.fields?.role?.stringValue === 'admin';
  } catch {
    return false;
  }
}

async function getTrack(request, env, key) {
  const object = await env.MUSIC.get(key, { range: request.headers, onlyIf: request.headers });
  if (!object) return new Response('Not found', { status: 404, headers: CORS });

  const headers = new Headers(CORS);
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable'); // ids are never reused

  if (!('body' in object) || object.body === undefined) {
    return new Response(null, { status: 304, headers }); // conditional request: unchanged
  }
  let status = 200;
  if (object.range) {
    const size = object.size;
    let offset = object.range.offset ?? 0;
    let length = object.range.length ?? size - offset;
    if (object.range.suffix !== undefined) {
      length = Math.min(object.range.suffix, size);
      offset = size - length;
    }
    headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${size}`);
    headers.set('Content-Length', String(length));
    status = 206;
  } else {
    headers.set('Content-Length', String(object.size));
  }
  return new Response(object.body, { status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/api\/(music|ny-music)\/([^/]+)$/);
    if (!m) {
      if (url.pathname.startsWith('/api/')) return json({ error: 'not found' }, 404);
      return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
    }

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    const ny = m[1] === 'ny-music';
    const project = ny ? env.FIREBASE_PROJECT_ID_NY : env.FIREBASE_PROJECT_ID;
    const databaseId = ny ? env.FIRESTORE_DATABASE_ID_NY : env.FIRESTORE_DATABASE_ID;
    const id = m[2];
    if (!ID_RE.test(id)) return json({ error: 'bad id' }, 400);
    const key = `${ny ? 'music-ny' : 'music'}/${id}`;

    if (request.method === 'GET' || request.method === 'HEAD') return getTrack(request, env, key);

    if (request.method === 'PUT') {
      if (!(await isAdmin(request, project, databaseId))) return json({ error: 'forbidden' }, 403);
      const type = request.headers.get('Content-Type') || '';
      if (!type.startsWith('audio/')) return json({ error: 'audio files only' }, 415);
      const len = Number(request.headers.get('Content-Length') || 0);
      if (!len || len > MAX_BYTES) return json({ error: 'file too large (60MB max)' }, 413);
      await env.MUSIC.put(key, request.body, { httpMetadata: { contentType: type } });
      return json({ ok: true });
    }

    if (request.method === 'DELETE') {
      if (!(await isAdmin(request, project, databaseId))) return json({ error: 'forbidden' }, 403);
      await env.MUSIC.delete(key);
      return json({ ok: true });
    }

    return json({ error: 'method not allowed' }, 405);
  },
};
