import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { hotelToday } from '../../core/dates';
import { DaySheet, GuestRequest, Paged, Room, StayListItem } from '../../core/models';
import { autoRefresh } from '../../core/auto-refresh';

type Tab = 'arrivals' | 'inhouse' | 'departures' | 'requests';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, DecimalPipe],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">Dashboard</h1>
          <p class="text-[13px] text-muted">{{ today | date: 'EEEE, d MMMM y' }}</p>
        </div>
        <div class="flex gap-2">
          <a routerLink="/reservations/new" [queryParams]="{ source: 'WalkIn' }" class="btn-outline">Walk-in</a>
          <a routerLink="/reservations/new" class="btn-primary">New booking</a>
        </div>
      </div>

      @if (error()) {
        <div role="alert" class="flex items-center justify-between gap-4 rounded-lg bg-danger-soft p-4 text-danger">
          <span>{{ error() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      } @else if (loading()) {
        <p class="text-muted">Loading today's picture...</p>
      } @else if (daySheet(); as sheet) {
        <!-- Figures: each one opens the list behind it -->
        <div class="card flex flex-wrap">
          <button type="button" (click)="tab.set('inhouse')" class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-left text-xs hover:bg-surface-alt">
            In house<b class="text-xl">{{ inHouse().length }} / {{ rooms().length }}</b>
          </button>
          <button type="button" (click)="tab.set('arrivals')" class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-left text-xs hover:bg-surface-alt">
            Arrivals today<b class="text-xl">{{ sheet.arrivals.length }}</b>
          </button>
          <button type="button" (click)="tab.set('departures')" class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-left text-xs hover:bg-surface-alt">
            Departures today<b class="text-xl">{{ sheet.departures.length }}</b>
          </button>
          <button type="button" (click)="tab.set('requests')" class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-left text-xs hover:bg-surface-alt">
            Open requests<b class="text-xl">{{ openRequests().length }}</b>
          </button>
          <div class="flex flex-col gap-0.5 px-5 py-2.5 text-xs">
            Occupancy<b class="text-xl">{{ occupancy() }}%</b>
          </div>
        </div>

        <!-- Alerts: only when something needs attention -->
        @if (owing().length > 0 || unassigned().length > 0) {
          <div role="status" class="flex flex-wrap gap-x-7 gap-y-1 rounded-lg border border-[#EBCB9F] bg-amber-soft px-4 py-2 text-[13px] text-amber-ink">
            @if (owing().length > 0) {
              <span>
                <b>{{ plural(owing().length, 'departure') }}</b>
                still {{ owing().length === 1 ? 'owes' : 'owe' }} {{ owingTotal() | number: '1.0-2' }} ETB
              </span>
            }
            @if (unassigned().length > 0) {
              <span><b>{{ plural(unassigned().length, 'request') }}</b> not assigned</span>
            }
          </div>
        }

        <div class="grid items-start gap-4 lg:grid-cols-[1fr_310px]">
          <section class="card min-w-0" aria-label="Today's work">
            <div role="tablist" class="flex gap-5 border-b border-line px-4">
              @for (t of tabs(); track t.id) {
                <button
                  type="button"
                  role="tab"
                  [attr.aria-selected]="tab() === t.id"
                  (click)="tab.set(t.id)"
                  class="-mb-px border-b-2 py-2.5"
                  [class]="tab() === t.id ? 'border-forest font-semibold text-forest' : 'border-transparent text-muted hover:text-ink'"
                >
                  {{ t.label }} ({{ t.count }})
                </button>
              }
            </div>

            <div class="overflow-x-auto">
              @switch (tab()) {
                @case ('arrivals') {
                  <table class="table-erp">
                    <thead>
                      <tr><th>Guest</th><th>Reservation</th><th>Rooms</th><th>Nights</th><th>Status</th><th class="text-right">Total</th><th></th></tr>
                    </thead>
                    <tbody>
                      @for (a of sheet.arrivals; track a.reservationId) {
                        <tr>
                          <td><b>{{ a.guestName }}</b></td>
                          <td>{{ a.reservationNo }}</td>
                          <td>{{ a.roomTypes }}</td>
                          <td>{{ a.nights }}</td>
                          <td><span [class]="statusPill(a.status)">{{ statusLabel(a.status) }}</span></td>
                          <td class="text-right">{{ a.totalAmount | number: '1.0-2' }}</td>
                          <td class="text-right">
                            @if (a.status === 'Confirmed') {
                              <a routerLink="/checkin" class="btn-primary">Check in</a>
                            } @else {
                              <a routerLink="/stays" class="btn-outline">Open bill</a>
                            }
                          </td>
                        </tr>
                      } @empty {
                        <tr><td colspan="7" class="text-muted">No arrivals today.</td></tr>
                      }
                    </tbody>
                  </table>
                }
                @case ('inhouse') {
                  <table class="table-erp">
                    <thead>
                      <tr><th>Guest</th><th>Room</th><th>Type</th><th>Leaves</th><th class="text-right">Balance</th><th></th></tr>
                    </thead>
                    <tbody>
                      @for (s of inHouse(); track s.id) {
                        <tr>
                          <td><b>{{ s.guestName }}</b><div class="text-[13px] text-muted">{{ s.reservationNo }}</div></td>
                          <td>{{ s.roomNo }}</td>
                          <td>{{ s.roomTypeName }}</td>
                          <td>{{ s.checkOutDate | date: 'd MMM' }}</td>
                          <td class="text-right">{{ s.balance | number: '1.0-2' }}</td>
                          <td class="text-right"><a [routerLink]="['/stays', s.id]" class="btn-outline">Open bill</a></td>
                        </tr>
                      } @empty {
                        <tr><td colspan="6" class="text-muted">Nobody is in the hotel right now.</td></tr>
                      }
                    </tbody>
                  </table>
                }
                @case ('departures') {
                  <table class="table-erp">
                    <thead>
                      <tr><th>Guest</th><th>Room</th><th>Reservation</th><th class="text-right">Balance due</th><th></th></tr>
                    </thead>
                    <tbody>
                      @for (d of sheet.departures; track d.stayId) {
                        <tr>
                          <td><b>{{ d.guestName }}</b></td>
                          <td>{{ d.roomNo }}</td>
                          <td>{{ d.reservationNo }}</td>
                          <td class="text-right">{{ d.balance | number: '1.0-2' }}</td>
                          <td class="text-right"><a [routerLink]="['/stays', d.stayId]" class="btn-outline">Check out</a></td>
                        </tr>
                      } @empty {
                        <tr><td colspan="5" class="text-muted">Nobody is leaving today.</td></tr>
                      }
                    </tbody>
                  </table>
                }
                @case ('requests') {
                  <table class="table-erp">
                    <thead>
                      <tr><th>Request</th><th>Room</th><th>Priority</th><th>Status</th><th>Assigned to</th></tr>
                    </thead>
                    <tbody>
                      @for (q of openRequests(); track q.id) {
                        <tr>
                          <td><b>{{ q.requestType }}</b><div class="text-[13px] text-muted">{{ q.description }}</div></td>
                          <td>{{ q.roomNo }}</td>
                          <td><span [class]="priorityPill(q.priority)">{{ q.priority }}</span></td>
                          <td><span [class]="q.status === 'Open' ? 'pill-ok' : 'pill-info'">{{ q.status === 'InProgress' ? 'In progress' : q.status }}</span></td>
                          <td [class.text-muted]="!q.assignedToName">{{ q.assignedToName ?? 'Not assigned' }}</td>
                        </tr>
                      } @empty {
                        <tr><td colspan="5" class="text-muted">No open requests.</td></tr>
                      }
                    </tbody>
                  </table>
                }
              }
            </div>
          </section>

          <section class="card p-3.5" aria-label="Rooms">
            <h2 class="mb-2.5 font-semibold">Rooms</h2>
            <div class="grid grid-cols-2 gap-2">
              @for (r of rooms(); track r.id) {
                <div class="rounded-md border border-edge p-2">
                  <div><b>{{ r.roomNo }}</b> <span class="text-[13px] text-muted">{{ r.roomTypeName }}</span></div>
                  <div class="mt-1 flex flex-wrap items-center gap-1.5">
                    <span [class]="roomPill(r.status)">{{ r.status === 'OutOfService' ? 'Out of service' : r.status }}</span>
                    @if (guestByRoom().get(r.roomNo); as guest) {
                      <span class="truncate text-[13px] text-muted">{{ surname(guest) }}</span>
                    }
                  </div>
                </div>
              }
            </div>
          </section>
        </div>
      }
    </div>
  `,
})
export class Dashboard {
  private api = inject(ApiClient);

  today = new Date();
  tab = signal<Tab>('arrivals');
  loading = signal(true);
  error = signal('');

  rooms = signal<Room[]>([]);
  daySheet = signal<DaySheet | null>(null);
  inHouse = signal<StayListItem[]>([]);
  requests = signal<GuestRequest[]>([]);

  openRequests = computed(() =>
    this.requests().filter((r) => r.status === 'Open' || r.status === 'InProgress')
  );
  unassigned = computed(() => this.openRequests().filter((r) => !r.assignedToName));
  owing = computed(() => (this.daySheet()?.departures ?? []).filter((d) => d.balance > 0));
  owingTotal = computed(() => this.owing().reduce((sum, d) => sum + d.balance, 0));
  occupancy = computed(() =>
    this.rooms().length ? Math.round((this.inHouse().length * 100) / this.rooms().length) : 0
  );
  guestByRoom = computed(() => new Map(this.inHouse().map((s) => [s.roomNo, s.guestName])));

  tabs = computed(() => [
    { id: 'arrivals' as Tab, label: 'Arrivals', count: this.daySheet()?.arrivals.length ?? 0 },
    { id: 'inhouse' as Tab, label: 'In house', count: this.inHouse().length },
    { id: 'departures' as Tab, label: 'Departures', count: this.daySheet()?.departures.length ?? 0 },
    { id: 'requests' as Tab, label: 'Requests', count: this.openRequests().length },
  ]);

  constructor() {
    this.load();
    autoRefresh(() => this.load(true), 20);
  }

  load(silent = false) {
    if (!silent) {
      this.loading.set(true);
      this.error.set('');
    }

    forkJoin({
      rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID }),
      daySheet: this.api.get<DaySheet>('/api/reports/day-sheet', { propertyId: PROPERTY_ID, date: hotelToday() }),
      requests: this.api.get<Paged<GuestRequest>>('/api/guest-requests', { propertyId: PROPERTY_ID, pageSize: 100 }),
      stays: this.api.get<Paged<StayListItem>>('/api/stays', { propertyId: PROPERTY_ID, status: 'CheckedIn', pageSize: 100 }),
    }).subscribe({
      next: (data) => {
        this.rooms.set(data.rooms);
        this.daySheet.set(data.daySheet);
        this.requests.set(data.requests.items);
        this.inHouse.set(data.stays.items);
        this.loading.set(false);
      },
      error: (err) => {
        if (!silent) this.error.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  plural(count: number, word: string): string {
    return `${count} ${word}${count === 1 ? '' : 's'}`;
  }

  surname(name: string): string {
    return name.split(' ').pop() ?? name;
  }

  // Every status is shown as a pill with a word; the colour only helps
  statusPill(status: string): string {
    switch (status) {
      case 'Confirmed': return 'pill-info';
      case 'CheckedIn': return 'pill-ok';
      case 'Cancelled': return 'pill-danger';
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

  roomPill(status: string): string {
    switch (status) {
      case 'Occupied': return 'pill-ok';
      case 'Dirty': return 'pill-warn';
      default: return 'pill-neutral';
    }
  }

  priorityPill(priority: string): string {
    return priority === 'High' || priority === 'Urgent' ? 'pill-warn' : 'pill-ok';
  }
}