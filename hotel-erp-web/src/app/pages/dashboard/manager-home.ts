import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { addDays, hotelToday } from '../../core/dates';
import { DaySheet, GuestRequest, Paged, PerformanceReport, Room } from '../../core/models';

@Component({
  selector: 'app-manager-home',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">Dashboard</h1>
          <p class="text-[13px] text-muted">{{ today | date: 'EEEE, d MMMM y' }}</p>
        </div>
        <a routerLink="/reservations" class="btn-primary">New booking</a>
      </div>

      @if (error()) {
        <div role="alert" class="flex items-center justify-between gap-4 rounded-lg bg-danger-soft p-4 text-danger">
          <span>{{ error() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      } @else if (loading()) {
        <p class="text-muted">Loading the hotel's picture...</p>
      } @else if (month(); as m) {
        <!-- Figures: today, and the month so far -->
        <div class="card flex flex-wrap">
          <div>
            <div class="px-5 pt-2.5 text-[11px] font-medium uppercase tracking-wider text-muted">Today</div>
            <div class="flex">
              <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">In house<b class="text-xl">{{ inHouseCount() }} / {{ rooms().length }}</b></div>
              <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">Arrivals<b class="text-xl">{{ arrivalsCount() }}</b></div>
              <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">Departures<b class="text-xl">{{ departuresCount() }}</b></div>
            </div>
          </div>
          <div>
            <div class="px-5 pt-2.5 text-[11px] font-medium uppercase tracking-wider text-muted">{{ today | date: 'MMMM' }} so far</div>
            <div class="flex">
              <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">Occupancy<b class="text-xl">{{ m.summary.occupancyPercent | number: '1.0-0' }}%</b></div>
              <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">ADR<b class="text-xl">{{ m.summary.adr | number: '1.0-2' }}</b></div>
              <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">RevPAR<b class="text-xl">{{ m.summary.revPar | number: '1.0-2' }}</b></div>
              <div class="flex flex-col gap-0.5 px-5 py-2.5 text-xs">Room revenue<b class="text-xl">{{ m.summary.roomRevenue | number: '1.0-2' }} ETB</b></div>
            </div>
          </div>
        </div>

        <div class="grid items-start gap-4 lg:grid-cols-[1fr_340px]">
          <div class="space-y-4">
            <!-- 14-day occupancy -->
            @if (forecast(); as f) {
              <section class="card p-4" aria-label="Occupancy, next 14 days">
                <h2 class="font-semibold">Occupancy, next 14 days</h2>
                <p class="mb-3 text-[13px] text-muted">Share of the {{ rooms().length }} rooms booked each night</p>
                <div class="flex h-[150px] items-end gap-1.5 border-b border-edge">
                  @for (d of f.daily; track d.date) {
                    <div class="flex h-full flex-1 items-end justify-center">
                      <div
                        class="w-full max-w-[30px] rounded-t-sm bg-forest"
                        role="img"
                        [attr.aria-label]="(d.date | date: 'd MMM') + ': ' + d.occupiedRooms + ' rooms booked'"
                        [title]="(d.date | date: 'd MMM') + ': ' + d.occupiedRooms + ' of ' + d.availableRooms + ' rooms'"
                        [style.height.%]="d.occupancyPercent"
                      ></div>
                    </div>
                  }
                </div>
                <div class="mt-1 flex gap-1.5">
                  @for (d of f.daily; track d.date) {
                    <span class="flex-1 text-center text-[11px] text-muted">{{ d.date | date: 'd' }}</span>
                  }
                </div>
              </section>
            }

            <!-- Revenue by room type -->
            <section class="card space-y-2.5 p-4" aria-label="Room revenue by type">
              <h2 class="font-semibold">Room revenue by type, {{ today | date: 'MMMM' }} so far</h2>
              @for (t of m.byRoomType; track t.roomTypeId) {
                <div class="grid grid-cols-[90px_1fr_90px] items-center gap-2.5 text-[13px]">
                  <span>{{ t.roomTypeName }}</span>
                  <div class="h-3.5 rounded-sm bg-forest" [style.width.%]="share(t.figures.roomRevenue)"></div>
                  <span class="text-right">{{ t.figures.roomRevenue | number: '1.0-2' }}</span>
                </div>
              }
            </section>
          </div>

          <!-- Needs attention -->
          <section class="card space-y-3 p-4" aria-label="Needs attention">
            <h2 class="font-semibold">Needs attention</h2>

            @for (d of owing(); track d.stayId) {
              <div class="rounded-md bg-amber-soft p-2.5 text-[13px] text-amber-ink">
                <b>Departure owes {{ d.balance | number: '1.0-2' }} ETB</b><br />{{ d.guestName }}, room {{ d.roomNo }}, leaves today
              </div>
            }
            @for (q of unassigned(); track q.id) {
              <div class="rounded-md bg-amber-soft p-2.5 text-[13px] text-amber-ink">
                <b>Request not assigned</b><br />{{ q.requestType }}, room {{ q.roomNo }}
              </div>
            }
            @for (r of outOfService(); track r.id) {
              <div class="rounded-md bg-neutral-soft p-2.5 text-[13px] text-neutral-ink">
                <b>Room {{ r.roomNo }} is out of service</b>
              </div>
            }
            @if (owing().length + unassigned().length + outOfService().length === 0) {
              <p class="text-[13px] text-muted">Nothing needs attention right now.</p>
            }

            <a routerLink="/console" class="block text-[13px] font-semibold text-forest underline">Open the front desk console</a>
          </section>
        </div>
      }
    </div>
  `,
})
export class ManagerHome {
  private api = inject(ApiClient);

  today = new Date();
  loading = signal(true);
  error = signal('');

  rooms = signal<Room[]>([]);
  daySheet = signal<DaySheet | null>(null);
  requests = signal<GuestRequest[]>([]);
  month = signal<PerformanceReport | null>(null);
  forecast = signal<PerformanceReport | null>(null);

  inHouseCount = computed(() => this.daySheet()?.inHouseRooms ?? 0);
  arrivalsCount = computed(() => this.daySheet()?.arrivals.length ?? 0);
  departuresCount = computed(() => this.daySheet()?.departures.length ?? 0);

  owing = computed(() => (this.daySheet()?.departures ?? []).filter((d) => d.balance > 0));
  unassigned = computed(() =>
    this.requests().filter((r) => (r.status === 'Open' || r.status === 'InProgress') && !r.assignedToName)
  );
  outOfService = computed(() => this.rooms().filter((r) => r.status === 'OutOfService'));

  private maxRevenue = computed(() =>
    Math.max(1, ...(this.month()?.byRoomType.map((t) => t.figures.roomRevenue) ?? [0]))
  );

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');

    const today = hotelToday();
    const firstOfMonth = today.slice(0, 8) + '01';

    forkJoin({
      rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID }),
      daySheet: this.api.get<DaySheet>('/api/reports/day-sheet', { propertyId: PROPERTY_ID, date: today }),
      requests: this.api.get<Paged<GuestRequest>>('/api/guest-requests', { propertyId: PROPERTY_ID, pageSize: 100 }),
      month: this.api.get<PerformanceReport>('/api/reports/performance', { propertyId: PROPERTY_ID, from: firstOfMonth, to: today }),
      forecast: this.api.get<PerformanceReport>('/api/reports/performance', { propertyId: PROPERTY_ID, from: today, to: addDays(today, 13) }),
    }).subscribe({
      next: (data) => {
        this.rooms.set(data.rooms);
        this.daySheet.set(data.daySheet);
        this.requests.set(data.requests.items);
        this.month.set(data.month);
        this.forecast.set(data.forecast);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  // The longest revenue bar is 100%, the others are shown relative to it
  share(revenue: number): number {
    return (revenue * 100) / this.maxRevenue();
  }
}