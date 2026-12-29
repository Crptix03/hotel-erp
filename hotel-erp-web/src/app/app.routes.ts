import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Shell } from './layout/shell';
import { Home } from './pages/dashboard/home';
import { Dashboard } from './pages/dashboard/dashboard';
import { NewBooking } from './pages/reservations/new-booking';
import { CheckIn } from './pages/reservations/check-in';
import { Reservations } from './pages/reservations/reservations';
import { CheckInOut } from './pages/checkin/checkin-out';
import { Stays } from './pages/stays/stays';
import { StayBill } from './pages/stays/stay-bill';
import { Guests } from './pages/guests/guests';
import { Rooms } from './pages/rooms/rooms';
import { RequestsPage } from './pages/requests/requests';
import { ReportsPage } from './pages/reports/reports';
import { StaffPage } from './pages/staff/staff';
import { AccountPage } from './pages/account/account';
import { Tasks } from './pages/tasks/tasks';
import { authGuard } from './core/auth.guard';
import { roleGuard } from './core/role.guard';
import { homeGuard } from './core/home.guard';
import { EVERYONE, STAFF } from './core/nav';
import { RoomTypesPage } from './pages/room-types/room-types';
import { RatePlansPage } from './pages/rate-plans/rate-plans';
import { MonthCalendar } from './pages/calendar/month-calendar';
import { RoomTimeline } from './pages/calendar/room-timeline';

export const routes: Routes = [
  { path: 'login', title: 'Sign in', component: Login },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      // The empty address sends each role to its own first page
      { path: '', pathMatch: 'full', canActivate: [homeGuard], children: [] },

      { path: 'dashboard', title: 'Dashboard', component: Home, canActivate: [roleGuard(...STAFF)] },
      { path: 'console', title: 'Front desk console', component: Dashboard, canActivate: [roleGuard(...STAFF)] },

      { path: 'reservations/new', title: 'New booking', component: NewBooking, canActivate: [roleGuard(...STAFF)] },
      { path: 'reservations/:id/check-in', title: 'Check in', component: CheckIn, canActivate: [roleGuard(...STAFF)] },
      { path: 'reservations', title: 'Reservations', component: Reservations, canActivate: [roleGuard(...STAFF)] },
      { path: 'checkin', title: 'Check-in and out', component: CheckInOut, canActivate: [roleGuard(...STAFF)] },
      { path: 'calendar/rooms', title: 'Calendar: rooms', component: RoomTimeline, canActivate: [roleGuard(...STAFF)] },
      { path: 'calendar', title: 'Calendar', component: MonthCalendar, canActivate: [roleGuard(...STAFF)] },

      { path: 'guests', title: 'Guests', component: Guests, canActivate: [roleGuard(...STAFF)] },
      { path: 'stays', title: 'Stays and bills', component: Stays, canActivate: [roleGuard(...STAFF)] },
      { path: 'stays/:id', title: 'Bill', component: StayBill, canActivate: [roleGuard(...STAFF)] },

      { path: 'rooms', title: 'Rooms', component: Rooms, canActivate: [roleGuard(...EVERYONE)] },
      { path: 'requests', title: 'Guest requests', component: RequestsPage, canActivate: [roleGuard(...EVERYONE)] },
      { path: 'tasks', title: 'My tasks', component: Tasks, canActivate: [roleGuard('Housekeeping')] },

      { path: 'reports', title: 'Reports', component: ReportsPage, canActivate: [roleGuard('Manager')] },
      { path: 'staff', title: 'Staff', component: StaffPage, canActivate: [roleGuard('Manager')] },
      { path: 'room-types', title: 'Room types', component: RoomTypesPage, canActivate: [roleGuard('Manager')] },
      { path: 'rate-plans', title: 'Rate plans', component: RatePlansPage, canActivate: [roleGuard('Manager')] },
      { path: 'account', title: 'My account', component: AccountPage, canActivate: [roleGuard(...EVERYONE)] },
    ],
  },
  { path: '**', redirectTo: '' },
];