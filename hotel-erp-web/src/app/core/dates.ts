// Ethiopia is UTC+3 all year, like the hotel. Returns today as 2026-12-15.
export function hotelToday(): string {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}
// Adds days to a date written as 2026-12-19
export function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}