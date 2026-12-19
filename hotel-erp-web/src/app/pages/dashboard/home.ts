import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { Dashboard } from './dashboard';
import { ManagerHome } from './manager-home';

// The manager gets the money and occupancy home; the front desk gets today's console
@Component({
  selector: 'app-home',
  imports: [Dashboard, ManagerHome],
  template: `
    @if (auth.hasRole('Manager')) {
      <app-manager-home />
    } @else {
      <app-dashboard />
    }
  `,
})
export class Home {
  auth = inject(AuthService);
}