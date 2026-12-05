interface WorkerEnv extends Env {
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_HOSTNAMES?: string;
}

interface StoredSyncRecord {
  payload: Record<string, unknown>;
  updatedAt: number;
}

interface ParsedSyncRequest {
  payload: Record<string, unknown>;
  baseUpdatedAt?: number;
  turnstileToken?: string;
}

// 32 unambiguous uppercase alphanumeric characters (excludes 0, O, 1, I)
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const NEW_CODE_LENGTH = 8;
const CODE_REGEX = /^(?:[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}|[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8})$/;
const SYNC_PATH_REGEX = /^\/sync\/([A-Za-z0-9-]{6,11})$/;
const MAX_BODY_BYTES = 32 * 1024; // 32 KB
const TTL_SECONDS = 60 * 60 * 24 * 180; // 180 days

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const SAFE_ID_RE = /^[a-zA-Z0-9:_-]{1,64}$/;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const VALID_TOP_LEVEL_PAYLOAD_KEYS = new Set([
  'mode',
  'semester',
  'partial',
  'examPeriod',
  'selectedByGroup',
  'startDateBySchedule',
  'customEvaluations',
  'courseOverrides',
]);

const VALID_GROUPS = new Set([
  'parciales-s1',
  'parciales-s2',
  'examenes-febrero',
  'examenes-julio',
  'examenes-diciembre',
]);

const VALID_SCHEDULE_KEYS = new Set([
  'parciales-s1-p1',
  'parciales-s1-p2',
  'parciales-s2-p1',
  'parciales-s2-p2',
  'examenes-febrero',
  'examenes-julio',
  'examenes-agosto',
  'examenes-diciembre',
]);

const VALID_EXAM_PERIODS = new Set(['febrero', 'julio', 'agosto', 'diciembre']);

const TURNSTILE_EXPECTED_ACTION = 'create_sync';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function normalizeIpKey(ip: string): string {
  const clean = ip.trim().toLowerCase();
  if (!clean.includes(':')) return clean; // IPv4 or 'unknown'
  const [leftRaw, rightRaw] = clean.split('::');
  const left = leftRaw ? leftRaw.split(':') : [];
  const right = rightRaw !== undefined ? (rightRaw ? rightRaw.split(':') : []) : [];
  const missing = rightRaw !== undefined ? Math.max(0, 8 - left.length - right.length) : 0;
  const prefix = [...left, ...Array<string>(missing).fill('0'), ...right]
    .slice(0, 4)
    .map((h) => h.padStart(4, '0'));
  return `${prefix.join(':')}::/64`;
}

function generateSyncCode(): string {
  const bytes = new Uint8Array(NEW_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < NEW_CODE_LENGTH; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

function parseAllowedOrigins(env: WorkerEnv): string[] {
  const raw = (env.ALLOWED_ORIGINS ?? '').trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => Boolean(s) && s !== '*');
}

function getCorsHeaders(request: Request, env: WorkerEnv): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowed = parseAllowedOrigins(env);

  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };

  if (origin && allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

function isOriginAllowed(request: Request, env: WorkerEnv): boolean {
  const allowed = parseAllowedOrigins(env);
  if (allowed.length === 0) return false;
  const origin = request.headers.get('Origin');
  // Allow non-browser / health checks without Origin header only for GET; require valid Origin for writes
  if (!origin) return request.method === 'GET';
  return allowed.includes(origin);
}

function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: Record<string, string>,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

async function readBoundedBytes(request: Request, maxBytes: number): Promise<Uint8Array | null> {
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

function validateSyncShape(p: unknown): p is Record<string, unknown> {
  if (!isPlainObject(p)) return false;

  for (const key of Object.keys(p)) {
    if (!VALID_TOP_LEVEL_PAYLOAD_KEYS.has(key)) return false;
  }

  if (p.mode !== 'parciales' && p.mode !== 'examenes') return false;
  if (p.semester !== 1 && p.semester !== 2) return false;
  if (p.partial !== 1 && p.partial !== 2) return false;
  if (typeof p.examPeriod !== 'string' || !VALID_EXAM_PERIODS.has(p.examPeriod)) return false;

  if (!isPlainObject(p.selectedByGroup)) return false;
  for (const [k, v] of Object.entries(p.selectedByGroup)) {
    if (!VALID_GROUPS.has(k) || !Array.isArray(v) || v.length > 80) return false;
    if (!v.every((id) => typeof id === 'string' && SAFE_ID_RE.test(id))) return false;
  }

  if (p.startDateBySchedule !== undefined) {
    if (!isPlainObject(p.startDateBySchedule)) return false;
    for (const [k, v] of Object.entries(p.startDateBySchedule)) {
      if (!VALID_SCHEDULE_KEYS.has(k)) return false;
      if (typeof v !== 'string') return false;
      if (v !== '' && !ISO_RE.test(v)) return false;
    }
  }

  if (p.customEvaluations !== undefined) {
    if (!Array.isArray(p.customEvaluations) || p.customEvaluations.length > 100) return false;
    for (const ev of p.customEvaluations) {
      if (!isPlainObject(ev)) return false;
      if (typeof ev.id !== 'string' || !SAFE_ID_RE.test(ev.id)) return false;
      if (typeof ev.name !== 'string' || ev.name.trim().length === 0 || ev.name.length > 120) {
        return false;
      }
      if (
        typeof ev.evaluationType !== 'string' ||
        ev.evaluationType.trim().length === 0 ||
        ev.evaluationType.length > 60
      ) {
        return false;
      }
      if (typeof ev.isoDate !== 'string' || !ISO_RE.test(ev.isoDate)) return false;
      if (
        ev.colorIndex !== undefined &&
        (typeof ev.colorIndex !== 'number' || !Number.isFinite(ev.colorIndex))
      ) {
        return false;
      }
      if (ev.startTime !== undefined && (typeof ev.startTime !== 'string' || !TIME_RE.test(ev.startTime))) {
        return false;
      }
      if (ev.endTime !== undefined && (typeof ev.endTime !== 'string' || !TIME_RE.test(ev.endTime))) {
        return false;
      }
      if (
        ev.durationMinutes !== undefined &&
        (typeof ev.durationMinutes !== 'number' ||
          !Number.isFinite(ev.durationMinutes) ||
          ev.durationMinutes <= 0 ||
          ev.durationMinutes > 1440)
      ) {
        return false;
      }
      if (ev.room !== undefined && (typeof ev.room !== 'string' || ev.room.length > 120)) {
        return false;
      }
    }
  }

  if (p.courseOverrides !== undefined) {
    if (!isPlainObject(p.courseOverrides)) return false;
    const entries = Object.entries(p.courseOverrides);
    if (entries.length > 150) return false;
    for (const [k, v] of entries) {
      if (FORBIDDEN_KEYS.has(k) || !SAFE_ID_RE.test(k)) return false;
      if (!isPlainObject(v)) return false;
      if (v.startTime !== undefined && (typeof v.startTime !== 'string' || !TIME_RE.test(v.startTime))) {
        return false;
      }
      if (
        v.durationMinutes !== undefined &&
        (typeof v.durationMinutes !== 'number' ||
          !Number.isFinite(v.durationMinutes) ||
          v.durationMinutes <= 0 ||
          v.durationMinutes > 1440)
      ) {
        return false;
      }
      if (v.room !== undefined && (typeof v.room !== 'string' || v.room.length > 120)) {
        return false;
      }
    }
  }

  return true;
}

async function readValidatedPayload(
  request: Request
): Promise<ParsedSyncRequest | { error: string; status: number }> {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
      return { error: 'Payload demasiado grande (máx. 32 KB).', status: 413 };
    }
  }

  const bytes = await readBoundedBytes(request, MAX_BODY_BYTES);
  if (!bytes) {
    return { error: 'Payload demasiado grande (máx. 32 KB).', status: 413 };
  }

  let parsed: unknown;
  try {
    const rawText = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes);
    parsed = JSON.parse(rawText);
  } catch {
    return { error: 'JSON inválido.', status: 400 };
  }

  if (!isPlainObject(parsed) || !validateSyncShape(parsed.payload)) {
    return { error: 'Formato de cronograma inválido.', status: 400 };
  }

  const baseUpdatedAt =
    typeof parsed.baseUpdatedAt === 'number' && Number.isFinite(parsed.baseUpdatedAt)
      ? parsed.baseUpdatedAt
      : undefined;

  const turnstileToken =
    typeof parsed.turnstileToken === 'string'
      ? parsed.turnstileToken
      : typeof parsed['cf-turnstile-response'] === 'string'
        ? parsed['cf-turnstile-response']
        : undefined;

  return {
    payload: parsed.payload,
    baseUpdatedAt,
    turnstileToken,
  };
}

function resolveTurnstileHostnames(env: WorkerEnv): Set<string> {
  if (env.TURNSTILE_HOSTNAMES && env.TURNSTILE_HOSTNAMES.trim()) {
    return new Set(
      env.TURNSTILE_HOSTNAMES.split(',')
        .map((h) => h.trim())
        .filter(Boolean)
    );
  }

  const hostnames = new Set<string>();
  for (const origin of parseAllowedOrigins(env)) {
    try {
      hostnames.add(new URL(origin).hostname);
    } catch {
      // Ignore malformed origin entries
    }
  }
  return hostnames;
}

async function verifyTurnstile(
  token: string | undefined,
  clientIp: string,
  env: WorkerEnv
): Promise<{ ok: true } | { ok: false; error: string }> {
  const secret = env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true };
  }

  const expectedHostnames = resolveTurnstileHostnames(env);
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048 || expectedHostnames.size === 0) {
    return { ok: false, error: 'Verificación de seguridad requerida para crear un código.' };
  }

  try {
    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: token,
        remoteip: clientIp,
      }),
    });

    if (!verifyRes.ok) {
      return { ok: false, error: 'No se pudo validar la verificación de seguridad.' };
    }

    const result = (await verifyRes.json()) as {
      success?: unknown;
      action?: unknown;
      hostname?: unknown;
    };

    if (
      result.success !== true ||
      result.action !== TURNSTILE_EXPECTED_ACTION ||
      typeof result.hostname !== 'string' ||
      !expectedHostnames.has(result.hostname)
    ) {
      return { ok: false, error: 'Verificación de seguridad inválida o expirada. Intentá de nuevo.' };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: 'Error al validar la verificación de seguridad.' };
  }
}

function kvErrorResponse(err: unknown, corsHeaders: Record<string, string>): Response {
  const message = err instanceof Error ? err.message : String(err);
  const isQuotaOrRateLimit = /limit|quota|429|too many/i.test(message);
  console.error(JSON.stringify({ event: 'kv_error', isQuotaOrRateLimit, message }));

  if (isQuotaOrRateLimit) {
    return jsonResponse(
      { error: 'Se alcanzó el límite temporal de sincronización. Intentá de nuevo más tarde.' },
      429,
      corsHeaders,
      { 'Retry-After': '60' }
    );
  }

  return jsonResponse(
    { error: 'Servicio de sincronización temporalmente no disponible.' },
    503,
    corsHeaders
  );
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const corsHeaders = getCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      const origin = request.headers.get('Origin');
      const allowed = parseAllowedOrigins(env);
      if (!origin || !allowed.includes(origin)) {
        return jsonResponse({ error: 'Origen no autorizado.' }, 403, corsHeaders);
      }
      return new Response(null, {
        status: 204,
        headers: {
          ...corsHeaders,
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
        },
      });
    }

    if (!isOriginAllowed(request, env)) {
      return jsonResponse({ error: 'Origen no autorizado.' }, 403, corsHeaders);
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '');
    const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const ipKey = normalizeIpKey(clientIp);

    // Health check
    if (request.method === 'GET' && (path === '' || path === '/health')) {
      return jsonResponse({ ok: true, service: 'rindo-sync' }, 200, corsHeaders);
    }

    // POST /sync -> create a new 8-char alphanumeric sync code
    if (request.method === 'POST' && path === '/sync') {
      const { success } = await env.RL_CREATE.limit({ key: ipKey });
      if (!success) {
        return jsonResponse(
          { error: 'Demasiadas solicitudes. Esperá un minuto antes de crear otro código.' },
          429,
          corsHeaders,
          { 'Retry-After': '60' }
        );
      }

      const parsed = await readValidatedPayload(request);
      if ('error' in parsed) {
        return jsonResponse({ error: parsed.error }, parsed.status, corsHeaders);
      }

      const turnstile = await verifyTurnstile(parsed.turnstileToken, clientIp, env);
      if (!turnstile.ok) {
        return jsonResponse({ error: turnstile.error }, 403, corsHeaders);
      }

      try {
        let code = '';
        for (let attempt = 0; attempt < 8; attempt++) {
          const candidate = generateSyncCode();
          const existing = await env.RINDO_SYNC.get(candidate);
          if (!existing) {
            code = candidate;
            break;
          }
        }

        if (!code) {
          return jsonResponse(
            { error: 'No se pudo generar un código único. Intentá de nuevo.' },
            503,
            corsHeaders
          );
        }

        const record: StoredSyncRecord = {
          payload: parsed.payload,
          updatedAt: Date.now(),
        };

        await env.RINDO_SYNC.put(code, JSON.stringify(record), {
          expirationTtl: TTL_SECONDS,
        });

        return jsonResponse({ code, updatedAt: record.updatedAt }, 201, corsHeaders);
      } catch (err) {
        return kvErrorResponse(err, corsHeaders);
      }
    }

    // GET or PUT /sync/:code
    const match = SYNC_PATH_REGEX.exec(path);
    if (match) {
      const normalizedCode = match[1].toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!CODE_REGEX.test(normalizedCode)) {
        return jsonResponse(
          { error: 'Código inválido. Debe tener 6 u 8 caracteres alfanuméricos.' },
          400,
          corsHeaders
        );
      }

      if (request.method === 'GET') {
        const { success } = await env.RL_READ.limit({ key: ipKey });
        if (!success) {
          return jsonResponse(
            { error: 'Demasiadas consultas seguidas. Esperá unos segundos.' },
            429,
            corsHeaders,
            { 'Retry-After': '60' }
          );
        }

        try {
          const raw = await env.RINDO_SYNC.get(normalizedCode);
          if (!raw) {
            return jsonResponse({ error: 'Código no encontrado o expirado.' }, 404, corsHeaders);
          }
          const record = JSON.parse(raw) as StoredSyncRecord;
          return jsonResponse(
            { code: normalizedCode, payload: record.payload, updatedAt: record.updatedAt },
            200,
            corsHeaders
          );
        } catch (err) {
          return kvErrorResponse(err, corsHeaders);
        }
      }

      if (request.method === 'PUT') {
        const { success } = await env.RL_WRITE.limit({ key: ipKey });
        if (!success) {
          return jsonResponse(
            { error: 'Demasiados guardados seguidos. Esperá unos segundos.' },
            429,
            corsHeaders,
            { 'Retry-After': '60' }
          );
        }

        // Validate payload BEFORE hitting KV
        const parsed = await readValidatedPayload(request);
        if ('error' in parsed) {
          return jsonResponse({ error: parsed.error }, parsed.status, corsHeaders);
        }

        try {
          const existingRaw = await env.RINDO_SYNC.get(normalizedCode);
          if (!existingRaw) {
            return jsonResponse({ error: 'Código no encontrado o expirado.' }, 404, corsHeaders);
          }

          const existingRecord = JSON.parse(existingRaw) as StoredSyncRecord;

          // Optimistic concurrency check (zero KV writes on conflict)
          if (
            parsed.baseUpdatedAt !== undefined &&
            typeof existingRecord.updatedAt === 'number' &&
            existingRecord.updatedAt > parsed.baseUpdatedAt
          ) {
            return jsonResponse(
              {
                error: 'Conflicto de versión: hay cambios más recientes en la nube.',
                code: normalizedCode,
                payload: existingRecord.payload,
                updatedAt: existingRecord.updatedAt,
              },
              409,
              corsHeaders
            );
          }

          // Skip redundant KV write when payload is identical
          if (JSON.stringify(existingRecord.payload) === JSON.stringify(parsed.payload)) {
            return jsonResponse(
              { code: normalizedCode, updatedAt: existingRecord.updatedAt },
              200,
              corsHeaders
            );
          }

          const record: StoredSyncRecord = {
            payload: parsed.payload,
            updatedAt: Date.now(),
          };

          await env.RINDO_SYNC.put(normalizedCode, JSON.stringify(record), {
            expirationTtl: TTL_SECONDS,
          });

          return jsonResponse(
            { code: normalizedCode, updatedAt: record.updatedAt },
            200,
            corsHeaders
          );
        } catch (err) {
          return kvErrorResponse(err, corsHeaders);
        }
      }
    }

    return jsonResponse({ error: 'Ruta no encontrada.' }, 404, corsHeaders);
  },
} satisfies ExportedHandler<WorkerEnv>;
