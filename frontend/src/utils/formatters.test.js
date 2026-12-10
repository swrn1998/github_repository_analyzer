import { formatNumber, formatRelativeTime, formatDate, parseRepoInput } from './formatters';

// ---- formatNumber ----

describe('formatNumber', () => {
  test('returns plain string for values below 1000', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(999)).toBe('999');
  });

  test('formats 1000-9999 as 1 decimal K', () => {
    expect(formatNumber(1000)).toBe('1.0K');
    expect(formatNumber(1500)).toBe('1.5K');
    expect(formatNumber(9999)).toBe('10.0K');
  });

  test('formats 10000+ as whole number K', () => {
    expect(formatNumber(10000)).toBe('10K');
    expect(formatNumber(45000)).toBe('45K');
  });

  test('formats millions with M suffix', () => {
    expect(formatNumber(1_000_000)).toBe('1.0M');
    expect(formatNumber(2_500_000)).toBe('2.5M');
  });
});

// ---- formatRelativeTime ----

describe('formatRelativeTime', () => {
  test('returns Never for null or undefined', () => {
    expect(formatRelativeTime(null)).toBe('Never');
    expect(formatRelativeTime(undefined)).toBe('Never');
  });

  test('returns Just now for dates less than 1 hour ago', () => {
    const thirtyMinsAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    expect(formatRelativeTime(thirtyMinsAgo)).toBe('Just now');
  });

  test('returns hours ago for dates within the same day', () => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    expect(formatRelativeTime(twoHoursAgo)).toBe('2h ago');
  });

  test('returns days ago for dates within last month', () => {
    const fiveDaysAgo = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString();
    expect(formatRelativeTime(fiveDaysAgo)).toBe('5d ago');
  });

  test('returns months ago for dates within last year', () => {
    const twoMonthsAgo = new Date(Date.now() - 65 * 24 * 60 * 60 * 1000).toISOString();
    expect(formatRelativeTime(twoMonthsAgo)).toBe('2mo ago');
  });

  test('returns years ago for old dates', () => {
    const twoYearsAgo = new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000).toISOString();
    expect(formatRelativeTime(twoYearsAgo)).toBe('2yr ago');
  });
});

// ---- formatDate ----

describe('formatDate', () => {
  test('returns N/A for null', () => {
    expect(formatDate(null)).toBe('N/A');
  });

  test('formats ISO date as readable string', () => {
    // just check it returns a non-empty string with the year
    const result = formatDate('2023-06-15T00:00:00Z');
    expect(result).toContain('2023');
    expect(result).toMatch(/Jun|June/);
  });
});

// ---- parseRepoInput ----

describe('parseRepoInput', () => {
  test('parses valid owner/repo format', () => {
    expect(parseRepoInput('facebook/react')).toEqual({ owner: 'facebook', repo: 'react' });
  });

  test('trims whitespace around input', () => {
    expect(parseRepoInput('  microsoft/vscode  ')).toEqual({ owner: 'microsoft', repo: 'vscode' });
  });

  test('returns null for missing slash', () => {
    expect(parseRepoInput('noslash')).toBeNull();
  });

  test('returns null for too many slashes', () => {
    expect(parseRepoInput('a/b/c')).toBeNull();
  });

  test('returns null for empty owner or repo', () => {
    expect(parseRepoInput('/react')).toBeNull();
    expect(parseRepoInput('facebook/')).toBeNull();
  });

  test('returns null for invalid characters in owner', () => {
    expect(parseRepoInput('invalid owner/repo')).toBeNull();
    expect(parseRepoInput('user@name/repo')).toBeNull();
  });

  test('returns null for empty string', () => {
    expect(parseRepoInput('')).toBeNull();
  });

  test('allows hyphens, dots, underscores in names', () => {
    expect(parseRepoInput('my-org/my_repo.v2')).toEqual({ owner: 'my-org', repo: 'my_repo.v2' });
  });
});
