// Ethiopia is UTC+3 all year, like the hotel. Returns today as 2026-12-15.
export function hotelToday(): string {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}