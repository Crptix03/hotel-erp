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
  propertyId: number;
  roomTypeId: number;
  roomTypeName: string;
  roomNo: string;
  floor: number;
  status: string;
  neededToday?: boolean;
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
  requestedAt: string;
  completedAt: string | null;
  assignedToId: number | null;
  assignedToName: string | null;
  charge: number | null;
  chargePosted: boolean;
}
export interface AssignableUser {
  id: number;
  name: string;
  role: string;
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
export interface PerformanceFigures {
  availableRoomNights: number;
  occupiedRoomNights: number;
  occupancyPercent: number;
  roomRevenue: number;
  adr: number;
  revPar: number;
}

export interface DailyPerformance {
  date: string;
  availableRooms: number;
  occupiedRooms: number;
  occupancyPercent: number;
  roomRevenue: number;
  adr: number;
  revPar: number;
}

export interface RoomTypePerformance {
  roomTypeId: number;
  roomTypeName: string;
  rooms: number;
  figures: PerformanceFigures;
}

export interface PerformanceReport {
  propertyId: number;
  from: string;
  to: string;
  days: number;
  rooms: number;
  summary: PerformanceFigures;
  daily: DailyPerformance[];
  byRoomType: RoomTypePerformance[];
}

export interface Guest {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  idDocumentCount: number;
}

export interface IdDocument {
  id: number;
  guestId: number;
  idType: string;
  idNumberMasked: string;
  issuingCountry: string;
  expiryDate: string | null;
  isExpired: boolean;
  isVerified: boolean;
  verifiedByName: string | null;
  verifiedAt: string | null;
}

export interface GuestDetail {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  idDocuments: IdDocument[];
}
export interface RateRule {
  id: number;
  ratePlanId: number;
  ruleType: string;
  minNights: number;
  maxNights: number | null;
  adjustmentType: string;
  adjustmentValue: number;
  validFrom: string | null;
  validTo: string | null;
}

export interface RatePlan {
  id: number;
  name: string;
  mealPlan: string;
  price: number;
  validFrom: string;
  validTo: string;
  rules: RateRule[];
}

export interface QuoteSummary {
  ratePlanId: number;
  ratePlanName: string;
  total: number;
  averageNightly: number;
}

export interface RoomTypeAvailability {
  amenities: Amenity[];
  roomTypeId: number;
  roomTypeName: string;
  description: string | null;
  bedType: string;
  bedCount: number;
  maxAdults: number;
  maxChildren: number;
  baseRate: number;
  totalRooms: number;
  reserved: number;
  available: number;
  quote: QuoteSummary | null;
}

export interface Availability {
  propertyId: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  roomTypes: RoomTypeAvailability[];
}

export interface Reservation {
  id: number;
  reservationNo: string;
  guestName: string;
  source: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  status: string;
  totalAmount: number;
}
export interface ReservationListItem {
  id: number;
  reservationNo: string;
  guestName: string;
  source: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  status: string;
  totalAmount: number;
  roomCount: number;
}

export interface ReservationItem {
  id: number;
  roomTypeId: number;
  roomTypeName: string;
  ratePlanId: number;
  ratePlanName: string;
  roomId: number | null;
  roomNo: string | null;
  nights: number;
  nightlyRate: number;
  total: number;
}

export interface ReservationDetail {
  id: number;
  reservationNo: string;
  propertyId: number;
  propertyName: string;
  guestId: number;
  guestName: string;
  source: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  status: string;
  totalAmount: number;
  createdBy: string;
  items: ReservationItem[];
}

export interface StayInfo {
  id: number;
  reservationId: number;
  reservationNo: string;
  guestId: number;
  guestName: string;
  roomId: number;
  roomNo: string;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  actualCheckIn: string;
  actualCheckOut: string | null;
  status: string;
  idType: string;
  idNumberMasked: string;
  idVerifiedBy: string | null;
  folioId: number;
  balance: number;
  payAtCheckout: boolean;
}

export interface CheckInResult {
  reservationId: number;
  reservationNo: string;
  status: string;
  stays: StayInfo[];
}

export interface FolioLine {
  id: number;
  type: string;
  description: string;
  amount: number;
  paymentMethod: string | null;
  postedAt: string;
  postedBy: string | null;
}

export interface Folio {
  id: number;
  stayId: number;
  status: string;
  payAtCheckout: boolean;
  reservationNo: string;
  guestName: string;
  roomNo: string;
  roomTypeName: string;
  propertyName: string;
  checkInDate: string;
  checkOutDate: string;
  lines: FolioLine[];
  totalCharges: number;
  totalPayments: number;
  balance: number;
  isPaidInFull: boolean;
}

export interface FinalBill {
  stayId: number;
  stayStatus: string;
  bill: Folio;
  amountDue: number;
  canCheckOut: boolean;
}

export interface CheckOutResult {
  stayId: number;
  reservationNo: string;
  guestName: string;
  roomNo: string;
  checkedOutAt: string;
  reservationStatus: string;
  receipt: Folio;
}
export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}
export interface Amenity {
  id: number;
  name: string;
  category: string;
}

export interface RoomTypeInfo {
  id: number;
  name: string;
  description: string | null;
  bedType: string;
  bedCount: number;
  sizeSqm: number;
  maxAdults: number;
  maxChildren: number;
  viewType: string | null;
  smokingAllowed: boolean;
  baseRate: number;
  amenities: Amenity[];
}
export interface AppNotification {
  id: number;
  kind: string;
  title: string;
  detail: string | null;
  linkPath: string;
  createdAt: string;
  isRead: boolean;
}