export type Role = 'Manager' | 'FrontDesk' | 'Housekeeping';

// The shape of every list the API returns
export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}