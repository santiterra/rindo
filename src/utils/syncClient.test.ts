import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SyncConflictError,
  createSyncSession,
  fetchSyncSnapshot,
  formatSyncCode,
  getSyncApiBaseUrl,
  isValidSyncCode,
  maskSyncCode,
  mergeSyncState,
  normalizeSyncCode,
  pushSyncSnapshot,
  sanitizeSyncPayload,
  summarizeSyncState,
  type SyncStatePayload,
} from './syncClient';
import { generateMergedIcsContent, type SyncedCalendarItem } from './uruguayCalendar';

function makePayload(overrides: Partial<SyncStatePayload> = {}): SyncStatePayload {
  return {
    mode: 'parciales',
    semester: 1,
    partial: 1,
    examPeriod: 'febrero',
    selectedByGroup: {
      'parciales-s1': ['cdiv', 'gal1'],
      'parciales-s2': [],
      'examenes-febrero': [],
      'examenes-julio': [],
      'examenes-diciembre': [],
    },
    startDateBySchedule: {
      'parciales-s1-p1': '2026-05-04',
    },
    customEvaluations: [
      {
        id: 'custom-1',
        name: 'Taller de Programación',
        evaluationType: 'Defensa',
        isoDate: '2026-05-12',
        colorIndex: 2,
        startTime: '14:00',
        durationMinutes: 120,
        room: 'Aulario Salón B01',
      },
    ],
    courseOverrides: {
      'parciales-s1-p1:cdiv': {
        startTime: '08:30',
        durationMinutes: 180,
        room: 'Salón 101',
      },
    },
    ...overrides,
  };
}

describe('sync code helpers', () => {
  it('normalizes, validates, formats, and masks 6- and 8-character alphanumeric codes', () => {
    // Legacy 6-character codes
    expect(normalizeSyncCode(' k7m-9p2 ')).toBe('K7M9P2');
    expect(isValidSyncCode('k7m-9p2')).toBe(true);
    expect(isValidSyncCode('K7M 9P2')).toBe(true);
    expect(formatSyncCode('k7m9p2')).toBe('K7M-9P2');
    expect(maskSyncCode('K7M9P2')).toBe('•••-•••');

    // New 8-character codes
    expect(normalizeSyncCode(' k7m9-p2qr ')).toBe('K7M9P2QR');
    expect(isValidSyncCode('k7m9-p2qr')).toBe(true);
    expect(formatSyncCode('k7m9p2qr')).toBe('K7M9-P2QR');
    expect(maskSyncCode('K7M9P2QR')).toBe('••••-••••');

    // Rejects ambiguous characters (0, O, 1, I) and unsupported lengths
    expect(isValidSyncCode('O0I123')).toBe(false);
    expect(isValidSyncCode('O0I12345')).toBe(false);
    expect(isValidSyncCode('ABC12')).toBe(false);
    expect(isValidSyncCode('ABC2345')).toBe(false); // 7 chars
    expect(isValidSyncCode('ABC234567')).toBe(false); // 9 chars
  });

  it('falls back to default Worker URL when VITE_SYNC_API_URL is empty string', () => {
    vi.stubEnv('VITE_SYNC_API_URL', '');
    expect(getSyncApiBaseUrl()).toBe('https://rindo-sync.santiterra.workers.dev');
    vi.unstubAllEnvs();
  });
});

describe('sanitizeSyncPayload, mergeSyncState & summarizeSyncState', () => {
  it('sanitizes valid payloads and discards invalid dates, times, prototype keys, or malformed entries', () => {
    const rawCourseOverrides = JSON.parse(
      '{"__proto__":{"room":"evil"},"constructor":{"room":"evil"},"examenes-diciembre:redes":{"startTime":"09:00","durationMinutes":120},"bad\\r\\nkey":{"room":"x"},"empty:override":{}}'
    );

    const clean = sanitizeSyncPayload({
      mode: 'examenes',
      semester: 2,
      partial: 2,
      examPeriod: 'diciembre',
      selectedByGroup: {
        'examenes-diciembre': ['redes', 'redes', 123, 'bad\r\nid'],
      },
      startDateBySchedule: {
        'examenes-diciembre': '2026-12-04',
        'invalid-key': '2026-12-04',
        'parciales-s1-p1': 'not-a-date',
      },
      customEvaluations: [
        {
          id: 'c1',
          name: 'Proyecto',
          evaluationType: 'Defensa',
          isoDate: '2026-12-10',
          colorIndex: 3,
          startTime: '09:30',
          endTime: '25:99\r\nINJECT:YES',
          durationMinutes: 90,
        },
        {
          id: 'evil\r\nUID:injected',
          name: 'Evil',
          evaluationType: 'X',
          isoDate: '2026-12-10',
        },
        { id: 'bad', name: '', evaluationType: 'X', isoDate: '2026-12-10' },
      ],
      courseOverrides: rawCourseOverrides,
    });

    expect(clean).not.toBeNull();
    expect(clean!.selectedByGroup['examenes-diciembre']).toEqual(['redes']);
    expect(clean!.startDateBySchedule).toEqual({ 'examenes-diciembre': '2026-12-04' });
    expect(clean!.customEvaluations).toHaveLength(1);
    expect(clean!.customEvaluations[0].startTime).toBe('09:30');
    expect(clean!.customEvaluations[0].endTime).toBeUndefined();
    expect(clean!.courseOverrides).toEqual({
      'examenes-diciembre:redes': { startTime: '09:00', durationMinutes: 120, room: undefined },
    });
    expect(Object.prototype.hasOwnProperty.call(clean!.courseOverrides, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean!.courseOverrides, 'constructor')).toBe(false);
  });

  it('prevents CRLF injection in ICS export even if malformed items reach generator', () => {
    const map = new Map<string, SyncedCalendarItem[]>([
      [
        '2026-05-12',
        [
          {
            id: 'evil\r\nBEGIN:VALARM',
            name: 'Taller',
            shortName: 'Taller',
            perpetualDay: 0,
            colorIndex: 0,
            startTime: '10:00\r\nURL:https://evil.test',
            scheduleKey: 'custom',
            scheduleTitle: 'Entrega',
            scheduleShortLabel: 'Entrega',
            isoDate: '2026-05-12',
            isCustom: true,
          },
        ],
      ],
    ]);

    const ics = generateMergedIcsContent('Rindo', map, () => true);
    expect(ics).not.toContain('BEGIN:VALARM');
    expect(ics).not.toContain('URL:https://evil.test');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260512');
  });

  it('merges two states without duplicating courses or identical custom evaluations', () => {
    const local = makePayload();
    const remote = makePayload({
      selectedByGroup: {
        'parciales-s1': ['gal1', 'prog1'],
        'parciales-s2': ['gal2'],
        'examenes-febrero': [],
        'examenes-julio': [],
        'examenes-diciembre': [],
      },
      startDateBySchedule: {
        'parciales-s2-p1': '2026-09-14',
      },
      customEvaluations: [
        // Same fingerprint as local custom-1 -> deduplicated
        {
          id: 'custom-remote-dup',
          name: 'Taller de Programación',
          evaluationType: 'Defensa',
          isoDate: '2026-05-12',
          colorIndex: 4,
        },
        {
          id: 'custom-2',
          name: 'Seminario',
          evaluationType: 'Prueba final',
          isoDate: '2026-06-01',
          colorIndex: 5,
        },
      ],
    });

    const merged = mergeSyncState(local, remote);
    expect(merged.selectedByGroup['parciales-s1']).toEqual(['cdiv', 'gal1', 'prog1']);
    expect(merged.selectedByGroup['parciales-s2']).toEqual(['gal2']);
    expect(merged.startDateBySchedule).toEqual({
      'parciales-s1-p1': '2026-05-04',
      'parciales-s2-p1': '2026-09-14',
    });
    expect(merged.customEvaluations).toHaveLength(2);

    const summary = summarizeSyncState(merged);
    expect(summary).toEqual({
      totalCourses: 4,
      activePeriodsCount: 2,
      customEvaluationsCount: 2,
      overridesCount: 1,
    });
  });
});

describe('sync HTTP client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates, fetches, and pushes snapshots against the Worker API', async () => {
    const payload = makePayload();
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'K7M9P2QR', updatedAt: 1000 }), { status: 201 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'K7M9P2QR', payload, updatedAt: 1000 }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'K7M9P2QR', updatedAt: 2000 }), { status: 200 })
      );

    const created = await createSyncSession(payload, {
      baseUrl: 'https://rindo-sync.example.workers.dev',
      turnstileToken: 'test-token-123',
    });
    expect(created).toEqual({ code: 'K7M9P2QR', updatedAt: 1000 });
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({
      turnstileToken: 'test-token-123',
    });

    const fetched = await fetchSyncSnapshot('k7m9-p2qr', 'https://rindo-sync.example.workers.dev');
    expect(fetched.code).toBe('K7M9P2QR');
    expect(fetched.payload.customEvaluations).toHaveLength(1);

    const pushed = await pushSyncSnapshot('K7M9-P2QR', payload, {
      baseUrl: 'https://rindo-sync.example.workers.dev',
      baseUpdatedAt: 1000,
    });
    expect(pushed).toEqual({ code: 'K7M9P2QR', updatedAt: 2000 });
    expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body))).toMatchObject({
      baseUpdatedAt: 1000,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('throws SyncConflictError with remote snapshot on 409 Conflict', async () => {
    const local = makePayload();
    const remote = makePayload({ semester: 2 });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: 'Conflicto de versión',
          code: 'K7M9P2QR',
          payload: remote,
          updatedAt: 5000,
        }),
        { status: 409 }
      )
    );

    try {
      await pushSyncSnapshot('K7M9-P2QR', local, {
        baseUrl: 'https://rindo-sync.example.workers.dev',
        baseUpdatedAt: 1000,
      });
      expect.unreachable('Expected SyncConflictError');
    } catch (err) {
      expect(err).toBeInstanceOf(SyncConflictError);
      const conflict = err as SyncConflictError;
      expect(conflict.remote.updatedAt).toBe(5000);
      expect(conflict.remote.payload.semester).toBe(2);
    }
  });

  it('throws clear Spanish error when code is not found (404)', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Not found' }), { status: 404 })
    );

    await expect(
      fetchSyncSnapshot('K7M-9P2', 'https://rindo-sync.example.workers.dev')
    ).rejects.toThrow('No encontramos ningún cronograma con ese código.');
  });
});
