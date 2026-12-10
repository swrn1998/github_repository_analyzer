import { gradeToColor, scoreToColor, gradeToLabel, dataSourceMeta, severityToColor } from './scoreHelpers';

// ---- gradeToColor ----

describe('gradeToColor', () => {
  test.each([
    ['A', '#22c55e'],
    ['B', '#84cc16'],
    ['C', '#eab308'],
    ['D', '#f97316'],
    ['F', '#ef4444'],
  ])('grade %s returns correct color', (grade, expected) => {
    expect(gradeToColor(grade)).toBe(expected);
  });

  test('returns fallback color for unknown grade', () => {
    expect(gradeToColor('Z')).toBe('#94a3b8');
  });
});

// ---- scoreToColor ----

describe('scoreToColor', () => {
  test.each([
    [95, '#22c55e'],
    [80, '#84cc16'],
    [65, '#eab308'],
    [50, '#f97316'],
    [20, '#ef4444'],
  ])('score %i returns correct color', (score, expected) => {
    expect(scoreToColor(score)).toBe(expected);
  });

  test('boundary: exactly 90 returns green', () => {
    expect(scoreToColor(90)).toBe('#22c55e');
  });

  test('boundary: exactly 75 returns lime', () => {
    expect(scoreToColor(75)).toBe('#84cc16');
  });
});

// ---- gradeToLabel ----

describe('gradeToLabel', () => {
  test.each([
    ['A', 'Excellent'],
    ['B', 'Good'],
    ['C', 'Fair'],
    ['D', 'Poor'],
    ['F', 'Critical'],
  ])('grade %s returns label %s', (grade, expected) => {
    expect(gradeToLabel(grade)).toBe(expected);
  });

  test('returns Unknown for unrecognised grade', () => {
    expect(gradeToLabel('X')).toBe('Unknown');
  });
});

// ---- dataSourceMeta ----

describe('dataSourceMeta', () => {
  test('LIVE returns live label and green color', () => {
    const meta = dataSourceMeta('LIVE');
    expect(meta.label).toBe('Live');
    expect(meta.color).toBe('#22c55e');
    expect(meta.description).toBeTruthy();
  });

  test('CACHE returns cached label and blue color', () => {
    const meta = dataSourceMeta('CACHE');
    expect(meta.label).toBe('Cached');
    expect(meta.color).toBe('#3b82f6');
  });

  test('STALE returns stale label and yellow color', () => {
    const meta = dataSourceMeta('STALE');
    expect(meta.label).toBe('Stale');
    expect(meta.color).toBe('#eab308');
  });

  test('MOCK returns demo mode label', () => {
    const meta = dataSourceMeta('MOCK');
    expect(meta.label).toBe('Demo Mode');
  });

  test('each source has icon and description', () => {
    ['LIVE', 'CACHE', 'STALE', 'MOCK'].forEach(source => {
      const meta = dataSourceMeta(source);
      expect(meta.icon).toBeTruthy();
      expect(meta.description).toBeTruthy();
    });
  });
});

// ---- severityToColor ----

describe('severityToColor', () => {
  test('INFO returns blue', () => expect(severityToColor('INFO')).toBe('#3b82f6'));
  test('WARNING returns yellow', () => expect(severityToColor('WARNING')).toBe('#eab308'));
  test('CRITICAL returns red', () => expect(severityToColor('CRITICAL')).toBe('#ef4444'));
});
