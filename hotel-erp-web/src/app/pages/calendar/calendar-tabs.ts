import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-calendar-tabs',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="flex gap-5 border-b border-line" aria-label="Calendar views">
      <a routerLink="/calendar" routerLinkActive="border-forest font-semibold text-forest" [routerLinkActiveOptions]="{ exact: true }"
        class="-mb-px border-b-2 border-transparent py-2 text-muted">Month</a>
      <a routerLink="/calendar/rooms" routerLinkActive="border-forest font-semibold text-forest"
        class="-mb-px border-b-2 border-transparent py-2 text-muted">Rooms</a>
    </nav>
  `,
})
export class CalendarTabs {}