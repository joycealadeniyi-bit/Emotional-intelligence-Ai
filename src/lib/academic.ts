import { CLASSIFICATIONS, GRADE_SCALE } from './constants';
import type { ResultRow } from './types';

export function gradeFor(score: number) {
  return (
    GRADE_SCALE.find((g) => score >= g.min && score <= g.max) || GRADE_SCALE[GRADE_SCALE.length - 1]
  );
}

export function gradePoint(score: number) {
  return gradeFor(score).point;
}

export function calculateGpa(rows: ResultRow[]) {
  let points = 0;
  let units = 0;
  rows.forEach((row) => {
    points += Number(row.point) * Number(row.units);
    units += Number(row.units);
  });
  return units ? points / units : 0;
}

export function classify(cgpa: number) {
  return (
    CLASSIFICATIONS.find((c) => cgpa >= c.min && cgpa <= c.max + 0.0001) ||
    CLASSIFICATIONS[CLASSIFICATIONS.length - 1]
  );
}

export function nextClassification(cgpa: number) {
  const higher = CLASSIFICATIONS.filter((c) => c.min > cgpa).sort((a, b) => a.min - b.min)[0];
  return higher ? { label: higher.label, gap: higher.min - cgpa } : null;
}

export function groupByTerm(rows: ResultRow[]) {
  const map = new Map<string, ResultRow[]>();
  rows.forEach((row) => {
    const key = `${row.session} - ${row.semester}`;
    const list = map.get(key) || [];
    list.push(row);
    map.set(key, list);
  });
  return Array.from(map.entries()).map(([term, list]) => ({ term, rows: list }));
}
