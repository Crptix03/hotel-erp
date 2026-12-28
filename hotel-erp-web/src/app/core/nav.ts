import { Role } from './models';

export interface NavItem {
  label: string;
  path: string;
  group: string;
  roles: Role[];
}

export const STAFF: Role[] = ['Manager', 'FrontDesk'];
export const EVERYONE: Role[] = ['Manager', 'FrontDesk', 'Housekeeping'];

// The groups are named after the kind of work, not after the roles
export const NAV: NavItem[] = [
  { label: 'Dashboard', path: 'dashboard', group: 'Daily work', roles: STAFF },
  { label: 'Reservations', path: 'reservations', group: 'Daily work', roles: STAFF },
  { label: 'Check-in and out', path: 'checkin', group: 'Daily work', roles: STAFF },
  { label: 'Calendar', path: 'calendar', group: 'Daily work', roles: STAFF },
  { label: 'Guests', path: 'guests', group: 'Guests', roles: STAFF },
  { label: 'Stays and bills', path: 'stays', group: 'Guests', roles: STAFF },
  { label: 'Room types', path: 'room-types', group: 'Administration', roles: ['Manager'] },
  { label: 'Rate plans', path: 'rate-plans', group: 'Administration', roles: ['Manager'] },
  { label: 'Rooms', path: 'rooms', group: 'Rooms', roles: EVERYONE },
  { label: 'Guest requests', path: 'requests', group: 'Rooms', roles: EVERYONE },
  { label: 'Reports', path: 'reports', group: 'Insights', roles: ['Manager'] },
  { label: 'Staff', path: 'staff', group: 'Administration', roles: ['Manager'] },
  { label: 'My tasks', path: 'tasks', group: 'Rooms', roles: ['Housekeeping'] },
];