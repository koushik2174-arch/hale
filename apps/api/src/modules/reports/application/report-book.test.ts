import { describe, expect, it } from 'vitest';
import type { Clock } from '../../../shared/application/clock';
import {
  ConflictError,
  NotFoundError,
  RuleViolationError,
} from '../../../shared/domain/domain-error';
import type { MarkerResult } from '../domain/report';
import { ReportBook } from './report-book';
import type {
  ActiveFocus,
  FocusRepository,
  ReportReader,
  ReportRepository,
  SavedReport,
} from './ports';

function memoryReports(): ReportRepository {
  const rows: (SavedReport & { userId: string })[] = [];
  return {
    add: (userId, takenOn, results: MarkerResult[]) => {
      const row = {
        userId,
        id: `r${String(rows.length + 1)}`,
        takenOn,
        createdAt: new Date(),
        results,
      };
      rows.push(row);
      return Promise.resolve(row);
    },
    list: (userId, limit) =>
      Promise.resolve(
        rows
          .filter((r) => r.userId === userId)
          .sort((a, b) => b.takenOn.localeCompare(a.takenOn))
          .slice(0, limit),
      ),
    find: (userId, id) =>
      Promise.resolve(rows.find((r) => r.userId === userId && r.id === id) ?? null),
    remove: (userId, id) => {
      const i = rows.findIndex((r) => r.userId === userId && r.id === id);
      if (i >= 0) rows.splice(i, 1);
      return Promise.resolve(i >= 0);
    },
  };
}

function memoryFocus(): FocusRepository {
  let areas: ActiveFocus[] = [];
  return {
    list: () => Promise.resolve(areas),
    replace: (_user, next) => {
      areas = next.map((a) => ({ ...a, since: new Date() }));
      return Promise.resolve(areas);
    },
  };
}

const reader: ReportReader = {
  read: () =>
    Promise.resolve({
      takenOn: '2026-12-01',
      problem: null,
      markers: Array.from({ length: 90 }, (_, i) => ({
        name: `Marker ${String(i)}`,
        value: i,
        unit: 'mg/dL',
        labLow: null,
        labHigh: null,
      })),
    }),
};

const clock: Clock = { now: () => new Date('2026-12-20T06:00:00Z') };
const line = (name: string, value: number, unit = 'mg/dL') => ({
  name,
  value,
  unit,
  labLow: null,
  labHigh: null,
});

function book(sex: 'female' | 'male' | null = 'female') {
  return new ReportBook(
    reader,
    memoryReports(),
    memoryFocus(),
    { sexOf: () => Promise.resolve(sex) },
    clock,
  );
}

describe('ReportBook', () => {
  it('caps what a reading returns, and names the markers it knows', async () => {
    const reading = await book().read({ base64: 'JVBERi0xLjQK', mimeType: 'application/pdf' });
    expect(reading.markers).toHaveLength(80);
    expect(reading.markers[0]?.markerId).toBeNull();
  });

  it('spots a password-protected PDF without asking the AI', async () => {
    const locked = Buffer.from('%PDF-1.7 trailer << /Encrypt 5 0 R >>').toString('base64');
    expect(await book().read({ base64: locked, mimeType: 'application/pdf' })).toEqual({
      takenOn: null,
      markers: [],
      problem: 'locked',
    });
  });

  it('refuses the same report twice', async () => {
    const reports = book();
    await reports.save('u1', '2026-12-01', [line('LDL', 140)]);
    await expect(reports.save('u1', '2026-12-01', [line('LDL', 140)])).rejects.toBeInstanceOf(
      ConflictError,
    );
    await expect(reports.save('u1', '2026-12-01', [line('LDL', 141)])).resolves.toBeDefined();
  });

  it('shows the previous value for each marker, from an earlier report', async () => {
    const reports = book();
    await reports.save('u1', '2026-06-01', [line('LDL', 171)]);
    const latest = await reports.save('u1', '2026-12-01', [line('LDL', 148), line('HDL', 52)]);
    expect(latest.results[0]).toMatchObject({
      markerId: 'ldl',
      previous: { value: 171, takenOn: '2026-06-01' },
    });
    expect(latest.results[1]?.previous).toBeNull();
    expect(latest.suggestedFocus).toEqual([
      { id: 'fat_cap', marker: 'ldl' },
      { id: 'fiber_floor', marker: 'ldl' },
    ]);
  });

  it('needs a plan, and a believable test date', async () => {
    await expect(book(null).save('u1', '2026-12-01', [line('LDL', 140)])).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(book().save('u1', '2027-02-01', [line('LDL', 140)])).rejects.toBeInstanceOf(
      RuleViolationError,
    );
  });

  it('keeps one of each focus', async () => {
    const focus = await book().setFocus('u1', [
      { id: 'fat_cap', marker: 'ldl' },
      { id: 'fat_cap', marker: 'total_cholesterol' },
    ]);
    expect(focus.map((f) => f.id)).toEqual(['fat_cap']);
  });

  it('only finds and removes your own reports', async () => {
    const reports = book();
    const saved = await reports.save('u1', '2026-12-01', [line('LDL', 140)]);
    await expect(reports.get('u2', saved.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(reports.remove('u2', saved.id)).rejects.toBeInstanceOf(NotFoundError);
    await reports.remove('u1', saved.id);
    await expect(reports.get('u1', saved.id)).rejects.toBeInstanceOf(NotFoundError);
  });
});
