import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { addDays, hotelToday } from '../../core/dates';
import { Paged, ReservationListItem, Room } from '../../core/models';
import { CalendarTabs } from './calendar-tabs';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Cell {
  date: string;
  day: number;
  inMonth: boolean;
  arrivals: number;
  departures: number;
  percent: number;
}

@Component({
  selector: 'app-month-calendar',
  imports: [DatePipe, RouterLink, CalendarTabs],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">Calendar</h1>
        <div class="flex items-center gap-2">
          <button type="button" class="btn-outline" (click)="move(-1)">Previous</button>
          <b class="min-w-[130px] text-center" aria-live="polite">{{ firstOfMonth() | date: 'MMMM y' }}</b>
          <button type="button" class="btn-outline" (click)="move(1)">Next</button>
          <button type="button" class="btn-outline" (click)="goToday()">Today</button>
        </div>
      </div>
      <app-calendar-tabs />

      @if (error()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
          <span>{{ error() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      }
      @if (truncated()) {
        <p class="rounded-md bg-amber-soft p-2.5 text-[13px] text-amber-ink">This period has many bookings. Only the first 100 are counted.</p>
      }

      <div class="grid items-start gap-4 lg:grid-cols-[1fr_330px]">
        <!-- The grid -->
        <section class="card min-w-0 overflow-hidden" aria-label="Month">
          <div class="grid grid-cols-7 border-b border-line bg-surface-alt text-xs font-semibold text-muted">
            @for (w of weekdays; track w) {
              <div class="px-2 py-2">{{ w }}</div>
            }
          </div>
          <div class="grid grid-cols-7" [class.opacity-60]="loading()">
            @for (c of cells(); track c.date) {
              <button
                type="button"
                (click)="selected.set(c.date)"
                [attr.aria-label]="label(c)"
                [attr.aria-pressed]="selected() === c.date"
                class="min-h-[84px] border-b border-r border-line p-1.5 text-left align-top hover:bg-surface-alt sm:min-h-[92px] sm:p-2"
                [class]="cellClass(c)"
              >
                <div class="flex items-center justify-between text-[13px]">
                  <b>{{ c.day }}</b>
                  @if (c.date === today) {
                    <span class="text-[11px] font-semibold text-forest">Today</span>
                  }
                </div>
                <div class="mt-1 text-xs leading-5">
                  @if (c.arrivals > 0) { <div>In {{ c.arrivals }}</div> }
                  @if (c.departures > 0) { <div>Out {{ c.departures }}</div> }
                  @if (c.percent > 0) { <div class="text-muted">Occ {{ c.percent }}%</div> }
                </div>
              </button>
            }
          </div>
        </section>

        <!-- The day -->
        <aside class="card space-y-3 p-4" aria-label="Day detail">
          <div>
            <b class="text-base">{{ selected() | date: 'EEEE d MMMM' }}</b>
            <div class="text-[13px] text-muted">{{ day().occupied }} of {{ roomsOnSale() }} rooms booked, {{ day().percent }}%</div>
          </div>

          <div>
            <h2 class="font-semibold">Arrivals ({{ day().arrivals.length }})</h2>
            @for (r of day().arrivals; track r.id) {
              <div class="mt-2 flex items-center justify-between gap-2 text-[13px]">
                <div>
                  <a routerLink="/reservations" [queryParams]="{ q: r.reservationNo }" class="font-semibold text-forest hover:underline">{{ r.guestName }}</a>
                  <div class="text-muted">{{ r.roomCount }} {{ r.roomCount === 1 ? 'room' : 'rooms' }}, {{ r.nights }} nights</div>
                </div>
                @if (r.status === 'Confirmed' && r.checkIn === today) {
                  <a [routerLink]="['/reservations', r.id, 'check-in']" class="btn-primary">Check in</a>
                } @else {
                  <span [class]="statusPill(r.status)">{{ statusLabel(r.status) }}</span>
                }
              </div>
            } @empty {
              <p class="mt-1 text-[13px] text-muted">Nobody arrives.</p>
            }
          </div>

          <div>
            <h2 class="font-semibold">Departures ({{ day().departures.length }})</h2>
            @for (r of day().departures; track r.id) {
              <div class="mt-2 flex items-center justify-between gap-2 text-[13px]">
                <div>
                  <a routerLink="/reservations" [queryParams]="{ q: r.reservationNo }" class="font-semibold text-forest hover:underline">{{ r.guestName }}</a>
                  <div class="text-muted">{{ r.roomCount }} {{ r.roomCount === 1 ? 'room' : 'rooms' }}</div>
                </div>
                <span [class]="statusPill(r.status)">{{ statusLabel(r.status) }}</span>
              </div>
            } @empty {
              <p class="mt-1 text-[13px] text-muted">Nobody leaves.</p>
            }
          </div>

          <p class="border-t border-line pt-3 text-[13px] text-muted">
            In means arrivals, Out means departures, Occ is the share of the rooms in service that are booked that night.
          </p>
        </aside>
      </div>
    </div>
  `,
})
export class MonthCalendar {
  private api = inject(ApiClient);

  readonly weekdays = WEEKDAYS;
  readonly today = hotelToday();

  month = signal(hotelToday().slice(0, 7)); // 2026-12
  selected = signal(hotelToday());

  loading = signal(true);
  error = signal('');
  truncated = signal(false);
  reservations = signal<ReservationListItem[]>([]);
  roomsOnSale = signal(0);

  firstOfMonth = computed(() => `${this.month()}-01`);

  // The grid starts on a Monday, and covers whole weeks
  private grid = computed(() => {
    const [year, monthNumber] = this.month().split('-').map(Number);
    const first = this.firstOfMonth();
    const offset = (new Date(first + 'T00:00:00Z').getUTCDay() + 6) % 7;
    const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const weeks = Math.ceil((offset + length) / 7);
    const start = addDays(first, -offset);
    return { start, end: addDays(start, weeks * 7 - 1), count: weeks * 7 };
  });

  private active = computed(() => this.reservations().filter((r) => r.status !== 'Cancelled'));

  private summary(date: string) {
    const list = this.active();
    const rooms = this.roomsOnSale();
    const occupied = list
      .filter((r) => r.checkIn <= date && date < r.checkOut)
      .reduce((sum, r) => sum + r.roomCount, 0);
    return {
      arrivals: list.filter((r) => r.checkIn === date),
      departures: list.filter((r) => r.checkOut === date),
      occupied,
      percent: rooms > 0 ? Math.round((occupied * 100) / rooms) : 0,
    };
  }

  cells = computed<Cell[]>(() => {
    const { start, count } = this.grid();
    return Array.from({ length: count }, (_, i) => {
      const date = addDays(start, i);
      const s = this.summary(date);
      return {
        date,
        day: Number(date.slice(8)),
        inMonth: date.startsWith(this.month()),
        arrivals: s.arrivals.length,
        departures: s.departures.length,
        percent: s.percent,
      };
    });
  });

  day = computed(() => this.summary(this.selected()));

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    const { start, end } = this.grid();

    forkJoin({
      // Bookings that arrive in the grid, plus those that arrived up to 60 days earlier and may still leave in it
      reservations: this.api.get<Paged<ReservationListItem>>('/api/reservations', {
        propertyId: PROPERTY_ID,
        arrivingFrom: addDays(start, -60),
        arrivingTo: end,
        pageSize: 100,
      }),
      rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID }),
    }).subscribe({
      next: (data) => {
        this.reservations.set(data.reservations.items);
        this.truncated.set(data.reservations.total > data.reservations.items.length);
        this.roomsOnSale.set(data.rooms.filter((r) => r.status !== 'OutOfService').length);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  move(delta: number) {
    const [year, monthNumber] = this.month().split('-').map(Number);
    const moved = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
    const next = moved.toISOString().slice(0, 7);
    this.month.set(next);
    this.selected.set(next === this.today.slice(0, 7) ? this.today : `${next}-01`);
    this.load();
  }

  goToday() {
    const sameMonth = this.month() === this.today.slice(0, 7);
    this.month.set(this.today.slice(0, 7));
    this.selected.set(this.today);
    if (!sameMonth) this.load();
  }

  cellClass(c: Cell): string {
    const classes: string[] = [];
    if (!c.inMonth) classes.push('bg-surface-alt text-muted');
    if (c.date === this.today) classes.push('bg-mint');
    if (this.selected() === c.date) classes.push('outline outline-2 -outline-offset-2 outline-forest');
    return classes.join(' ');
  }

  label(c: Cell): string {
    const parts = [`${c.day}`];
    if (c.arrivals) parts.push(`${c.arrivals} ${c.arrivals === 1 ? 'arrival' : 'arrivals'}`);
    if (c.departures) parts.push(`${c.departures} ${c.departures === 1 ? 'departure' : 'departures'}`);
    if (c.percent) parts.push(`${c.percent} percent booked`);
    return parts.join(', ');
  }

  statusPill(status: string): string {
    switch (status) {
      case 'Confirmed': return 'pill-info';
      case 'CheckedIn': return 'pill-ok';
      default: return 'pill-neutral';
    }
  }

  statusLabel(status: string): string {
    switch (status) {
      case 'CheckedIn': return 'Checked in';
      case 'CheckedOut': return 'Checked out';
      default: return status;
    }
  }
}