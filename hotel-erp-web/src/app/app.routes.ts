import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Shell } from './layout/shell';
import { Dashboard } from './pages/dashboard/dashboard';
import { ComingSoon } from './pages/coming-soon/coming-soon';
import { authGuard } from './core/auth.guard';
import { roleGuard } from './core/role.guard';
import { homeGuard } from './core/home.guard';
import { EVERYONE, STAFF } from './core/nav';
import { Home } from './pages/dashboard/home';
import { Tasks } from './pages/tasks/tasks';
import { Rooms } from './pages/rooms/rooms';
import { Guests } from './pages/guests/guests';
import { NewBooking } from './pages/reservations/new-booking';
import { Reservations } from './pages/reservations/reservations';
import { CheckIn } from './pages/reservations/check-in';
import { Stays } from './pages/stays/stays';
import { StayBill } from './pages/stays/stay-bill';
import { RequestsPage } from './pages/requests/requests';
import { ReportsPage } from './pages/reports/reports';
import { StaffPage } from './pages/staff/staff';
import { AccountPage } from './pages/account/account';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '',
    component: Shell,
    canActivate: [authGuard],
    children: [
      // The empty address sends each role to its own first page
      { path: '', pathMatch: 'full', canActivate: [homeGuard], children: [] },

      { path: 'dashboard', component: Home, canActivate: [roleGuard(...STAFF)] },
      { path: 'console', component: Dashboard, canActivate: [roleGuard(...STAFF)] },

      // Placeholders: each later part replaces one of these with the real screen
      { path: 'reservations/new', component: NewBooking, canActivate: [roleGuard(...STAFF)] },
      { path: 'reservations/new', component: NewBooking, canActivate: [roleGuard(...STAFF)] },
      { path: 'reservations/:id/check-in', component: CheckIn, canActivate: [roleGuard(...STAFF)] },
      { path: 'reservations', component: Reservations, canActivate: [roleGuard(...STAFF)] },
      { path: 'stays', component: Stays, canActivate: [roleGuard(...STAFF)] },
      { path: 'stays/:id', component: StayBill, canActivate: [roleGuard(...STAFF)] },
      { path: 'guests', component: Guests, canActivate: [roleGuard(...STAFF)] },
      { path: 'rooms', component: Rooms, canActivate: [roleGuard(...EVERYONE)] },
      { path: 'tasks', component: Tasks, canActivate: [roleGuard('Housekeeping')] },
      { path: 'requests', component: RequestsPage, canActivate: [roleGuard(...EVERYONE)] },
      { path: 'reports', component: ReportsPage, canActivate: [roleGuard('Manager')] },
      { path: 'staff', component: StaffPage, canActivate: [roleGuard('Manager')] },
      { path: 'checkin', component: ComingSoon, data: { title: 'Check-in and out' }, canActivate: [roleGuard(...STAFF)] },
      { path: 'account', component: AccountPage, canActivate: [roleGuard(...EVERYONE)] },
    ],
  },
  { path: '**', redirectTo: '' },
];