export type Role = 'Manager' | 'FrontDesk' | 'Housekeeping';

// The shape of every list the API returns
export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface Room {
  id: number;
  roomTypeName: string;
  roomNo: string;
  floor: number;
  status: string;
}

export interface Arrival {
  reservationId: number;
  reservationNo: string;
  guestName: string;
  status: string;
  rooms: number;
  roomTypes: string;
  nights: number;
  totalAmount: number;
}

export interface Departure {
  stayId: number;
  reservationNo: string;
  guestName: string;
  roomNo: string;
  balance: number;
}

export interface DaySheet {
  date: string;
  inHouseRooms: number;
  arrivals: Arrival[];
  departures: Departure[];
}

export interface GuestRequest {
  id: number;
  stayId: number;
  reservationNo: string;
  guestName: string;
  roomNo: string;
  requestType: string;
  description: string;
  priority: string;
  status: string;
  assignedToName: string | null;
  charge: number | null;
}
export interface StayListItem {
  id: number;
  reservationNo: string;
  guestName: string;
  roomNo: string;
  roomTypeName: string;
  checkOutDate: string;
  actualCheckIn: string;
  status: string;
  balance: number;
}