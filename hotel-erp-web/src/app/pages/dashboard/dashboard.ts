import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { hotelToday } from '../../core/dates';
import { DaySheet, GuestRequest, Paged, Room } from '../../core/models';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold">{{ greeting }}, {{ auth.user()?.name }}</h1>
          <p class="text-sm text-muted mt-1">{{ today | date: 'EEEE, d MMMM y' }}</p>
        </div>
        <div class="flex gap-3">
          <a routerLink="/reservations" class="h-11 px-5 inline-flex items-center rounded-lg border border-forest text-forest font-semibold hover:bg-mint">Walk-in guest</a>
          <a routerLink="/reservations" class="h-11 px-5 inline-flex items-center rounded-lg bg-forest text-cream font-semibold hover:bg-forest-dark">New booking</a>
        </div>
      </div>

      @if (error()) {
        <div role="alert" class="rounded-lg bg-danger-soft text-danger p-4 flex items-center justify-between gap-4">
          <span>{{ error() }}</span>
          <button (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      } @else if (loading()) {
        <p class="text-muted">Loading today's picture...</p>
      } @else if (daySheet(); as sheet) {
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="rounded-xl border border-line bg-white p-5">
            <div class="text-sm text-muted">Rooms in house</div>
            <div class="text-3xl font-bold">{{ sheet.inHouseRooms }} of {{ rooms().length }}</div>
          </div>
          <div class="rounded-xl border border-line bg-white p-5">
            <div class="text-sm text-muted">Arrivals today</div>
            <div class="text-3xl font-bold">{{ sheet.arrivals.length }}</div>
          </div>
          <div class="rounded-xl border border-line bg-white p-5">
            <div class="text-sm text-muted">Departures today</div>
            <div class="text-3xl font-bold">{{ sheet.departures.length }}</div>
          </div>
          <div class="rounded-xl border border-line bg-white p-5">
            <div class="text-sm text-muted">Open guest requests</div>
            <div class="text-3xl font-bold">{{ openRequests().length }}</div>
          </div>
        </div>

        <section aria-label="Rooms right now" class="rounded-xl border border-line bg-white p-5 space-y-3">
          <h2 class="font-semibold">Rooms right now</h2>
          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            @for (r of rooms(); track r.id) {
              <div class="rounded-lg p-3" [class]="roomClass(r.status)">
                <div class="text-lg font-bold">{{ r.roomNo }}</div>
                <div class="text-xs">{{ r.status === 'OutOfService' ? 'Out of service' : r.status }}</div>
              </div>
            }
          </div>
        </section>

        <div class="grid lg:grid-cols-3 gap-4">
          <section aria-label="Arrivals today" class="rounded-xl border border-line bg-white p-5 space-y-3">
            <h2 class="font-semibold">Arrivals today</h2>
            @for (a of sheet.arrivals; track a.reservationId) {
              <div class="flex items-center justify-between gap-3">
                <div>
                  <div class="font-semibold">{{ a.guestName }}</div>
                  <div class="text-sm text-muted">{{ a.roomTypes }}, {{ a.nights }} nights</div>
                </div>
                @if (a.status === 'Confirmed') {
                  <a routerLink="/reservations" class="h-11 px-4 inline-flex items-center rounded-lg bg-forest text-cream text-sm font-semibold hover:bg-forest-dark">Check in</a>
                } @else {
                  <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-mint text-forest">{{ a.status === 'CheckedIn' ? 'Checked in' : 'Checked out' }}</span>
                }
              </div>
            } @empty {
              <p class="text-sm text-muted">No arrivals today.</p>
            }
          </section>

          <section aria-label="Departures today" class="rounded-xl border border-line bg-white p-5 space-y-3">
            <h2 class="font-semibold">Departures today</h2>
            @for (d of sheet.departures; track d.stayId) {
              <div class="flex items-center justify-between gap-3">
                <div>
                  <div class="font-semibold">{{ d.guestName }}, room {{ d.roomNo }}</div>
                  <div class="text-sm text-muted">Balance due: {{ d.balance | number: '1.0-2' }} ETB</div>
                </div>
                <a routerLink="/stays" class="h-11 px-4 inline-flex items-center rounded-lg border border-forest text-forest text-sm font-semibold hover:bg-mint">Check out</a>
              </div>
            } @empty {
              <p class="text-sm text-muted">Nobody is leaving today.</p>
            }
          </section>

          <section aria-label="Open guest requests" class="rounded-xl border border-line bg-white p-5 space-y-3">
            <h2 class="font-semibold">Open guest requests</h2>
            @for (q of openRequests(); track q.id) {
              <div class="flex items-center justify-between gap-3">
                <div>
                  <div class="font-semibold">{{ q.requestType }}, room {{ q.roomNo }}</div>
                  <div class="text-sm text-muted">{{ q.assignedToName ? 'Assigned to ' + q.assignedToName : 'Not assigned yet' }}</div>
                </div>
                <span class="text-xs font-semibold px-2.5 py-1 rounded-full"
                      [class]="q.priority === 'High' || q.priority === 'Urgent' ? 'bg-amber-soft text-amber-ink' : 'bg-mint text-forest'">
                  {{ q.priority }}
                </span>
              </div>
            } @empty {
              <p class="text-sm text-muted">No open requests.</p>
            }
          </section>
        </div>
      }
    </div>
  `,
})
export class Dashboard {
  private api = inject(ApiClient);
  auth = inject(AuthService);

  today = new Date();
  greeting = this.today.getHours() < 12 ? 'Good morning' : this.today.getHours() < 18 ? 'Good afternoon' : 'Good evening';

  loading = signal(true);
  error = signal('');
  rooms = signal<Room[]>([]);
  daySheet = signal<DaySheet | null>(null);
  requests = signal<GuestRequest[]>([]);

  openRequests = computed(() =>
    this.requests().filter((r) => r.status === 'Open' || r.status === 'InProgress')
  );

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');

    forkJoin({
      rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID }),
      daySheet: this.api.get<DaySheet>('/api/reports/day-sheet', { propertyId: PROPERTY_ID, date: hotelToday() }),
      requests: this.api.get<Paged<GuestRequest>>('/api/guest-requests', { propertyId: PROPERTY_ID, pageSize: 100 }),
    }).subscribe({
      next: (data) => {
        this.rooms.set(data.rooms);
        this.daySheet.set(data.daySheet);
        this.requests.set(data.requests.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  // Status always comes with a word on the chip, the colour only helps
  roomClass(status: string): string {
    switch (status) {
      case 'Occupied': return 'bg-forest text-cream';
      case 'Clean': return 'bg-mint text-forest border border-forest';
      case 'Dirty': return 'bg-amber-soft text-amber-ink';
      default: return 'bg-line text-muted';
    }
  }
}