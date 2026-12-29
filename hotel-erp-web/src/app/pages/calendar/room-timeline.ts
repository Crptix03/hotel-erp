import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { addDays, hotelDateOf, hotelToday } from '../../core/dates';
import { Paged, ReservationListItem, Room, StayListItem } from '../../core/models';
import { CalendarTabs } from './calendar-tabs';

const DAYS = 14;

interface Bar {
  key: string;
  label: string;
  title: string;
  left: number;
  width: number;
  cls: string;
  link: unknown[];
  query: Record<string, string> | null;
}

@Component({
  selector: 'app-room-timeline',
  imports: [DatePipe, RouterLink, CalendarTabs],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="text-xl font-bold">Calendar</h1>
        <div class="flex items-center gap-2">
          <button type="button" class="btn-outline" (click)="move(-7)">Previous</button>
          <b class="min-w-[170px] text-center" aria-live="polite">{{ start() | date: 'd MMM' }} to {{ end() | date: 'd MMM y' }}</b>
          <button type="button" class="btn-outline" (click)="move(7)">Next</button>
          <button type="button" class="btn-outline" (click)="goToday()">Today</button>
        </div>
      </div>

      <app-calendar-tabs />

      <div class="flex flex-wrap items-center gap-3 text-xs">
        <span class="rounded bg-forest px-2 py-0.5 font-semibold text-white">Checked in</span>
        <span class="rounded border border-edge bg-neutral-soft px-2 py-0.5 font-semibold text-neutral-ink">Checked out</span>
        <span class="rounded border border-dashed border-info-ink bg-white px-2 py-0.5 font-semibold text-info-ink">Not assigned to a room yet</span>
        <span class="rounded bg-amber-soft px-2 py-0.5 font-semibold text-amber-ink">Out of service now</span>
      </div>

      @if (error()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
          <span>{{ error() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      }

      <section class="card overflow-x-auto" aria-label="Rooms timeline" [class.opacity-60]="loading()">
        <div class="min-w-[760px]">
          <!-- The days -->
          <div class="flex border-b border-line bg-surface-alt text-[11px] font-semibold text-muted">
            <div class="w-[130px] shrink-0 px-3 py-2">Room</div>
            <div class="grid flex-1 grid-cols-[repeat(14,minmax(0,1fr))]">
              @for (d of days(); track d.date) {
                <div class="py-2 text-center" [class]="d.today ? 'bg-mint text-forest' : ''">
                  {{ d.day }}<br />{{ d.weekday }}
                </div>
              }
            </div>
          </div>

          <!-- Bookings with no room yet -->
          <div class="bg-surface-alt px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Not assigned to a room yet</div>
          @for (row of unassigned(); track row.bar.key) {
            <div class="flex border-b border-line">
              <div class="w-[130px] shrink-0 px-3 py-2 text-[13px] text-muted">{{ row.type }}</div>
              <div class="day-lines relative h-9 flex-1">
                <a [routerLink]="row.bar.link" [queryParams]="row.bar.query" [title]="row.bar.title"
                  class="absolute inset-y-1 overflow-hidden whitespace-nowrap rounded px-2 text-xs font-semibold leading-6"
                  [class]="row.bar.cls" [style.left.%]="row.bar.left" [style.width.%]="row.bar.width">{{ row.bar.label }}</a>
              </div>
            </div>
          } @empty {
            <div class="px-3 py-2 text-[13px] text-muted">Every booking in this period has a room, or has not been made yet.</div>
          }

          <!-- Rooms, grouped by type -->
          @for (g of groups(); track g.type) {
            <div class="bg-surface-alt px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{{ g.type }}</div>
            @for (r of g.rooms; track r.roomNo) {
              <div class="flex border-b border-line">
                <div class="w-[130px] shrink-0 px-3 py-2 text-[13px]"><b>{{ r.roomNo }}</b></div>
                <div class="day-lines relative h-9 flex-1">
                  @for (b of r.bars; track b.key) {
                    <a [routerLink]="b.link" [queryParams]="b.query" [title]="b.title"
                      class="absolute inset-y-1 overflow-hidden whitespace-nowrap rounded px-2 text-xs font-semibold leading-6"
                      [class]="b.cls" [style.left.%]="b.left" [style.width.%]="b.width">{{ b.label }}</a>
                  }
                </div>
              </div>
            }
          }
        </div>
      </section>

      <p class="text-[13px] text-muted">
        A booking is for a kind of room. It gets its room at check-in, and until then it waits in the dashed lane at the top.
        Click a bar to open the bill or the booking.
      </p>
    </div>
  `,
})
export class RoomTimeline {
  private api = inject(ApiClient);

  start = signal(hotelToday());
  end = computed(() => addDays(this.start(), DAYS - 1));

  loading = signal(true);
  error = signal('');
  rooms = signal<Room[]>([]);
  stays = signal<StayListItem[]>([]);
  bookings = signal<ReservationListItem[]>([]);

  days = computed(() =>
    Array.from({ length: DAYS }, (_, i) => {
      const date = addDays(this.start(), i);
      const weekday = new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
      return { date, day: Number(date.slice(8)), weekday, today: date === hotelToday() };
    })
  );

  // Where a bar goes: a share of the width, from the first night to the last
  private place(fromDate: string, toDate: string): { left: number; width: number } | null {
    const index = (d: string) => Math.round((Date.parse(d) - Date.parse(this.start())) / 86400000);
    const from = Math.max(0, index(fromDate));
    const to = Math.min(DAYS, index(toDate)); // the check-out day is not a night
    if (to <= from) return null;
    return { left: (from * 100) / DAYS, width: ((to - from) * 100) / DAYS };
  }

  private surname(name: string): string {
    return name.split(' ').pop() ?? name;
  }

  groups = computed(() => {
    const byType = new Map<string, Room[]>();
    for (const room of this.rooms()) byType.set(room.roomTypeName, [...(byType.get(room.roomTypeName) ?? []), room]);

    return [...byType.entries()]
      .map(([type, list]) => ({
        type,
        rooms: list
          .sort((a, b) => a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true }))
          .map((room) => ({ roomNo: room.roomNo, bars: this.barsFor(room) })),
      }))
      .sort((a, b) => a.rooms[0].roomNo.localeCompare(b.rooms[0].roomNo, undefined, { numeric: true }));
  });

  private barsFor(room: Room): Bar[] {
    const bars: Bar[] = [];

    for (const s of this.stays().filter((x) => x.roomNo === room.roomNo)) {
      const from = hotelDateOf(s.actualCheckIn);
      const spot = this.place(from, s.checkOutDate);
      if (!spot) continue;
      bars.push({
        key: 'stay' + s.id,
        label: this.surname(s.guestName),
        title: `${s.guestName}, room ${s.roomNo}, ${from} to ${s.checkOutDate}`,
        ...spot,
        cls: s.status === 'CheckedIn' ? 'bg-forest text-white' : 'border border-edge bg-neutral-soft text-neutral-ink',
        link: ['/stays', s.id],
        query: null,
      });
    }

    if (room.status === 'OutOfService') {
      bars.push({
        key: 'oos' + room.id,
        label: 'Out of service',
        title: `Room ${room.roomNo} is out of service`,
        left: 0,
        width: 100,
        cls: 'bg-amber-soft text-amber-ink',
        link: ['/rooms'],
        query: null,
      });
    }
    return bars;
  }

  unassigned = computed(() =>
    this.bookings()
      .filter((b) => b.status === 'Confirmed')
      .map((b) => ({ b, spot: this.place(b.checkIn, b.checkOut) }))
      .filter((x) => x.spot !== null)
      .map(({ b, spot }) => ({
        type: b.roomCount === 1 ? '1 room' : `${b.roomCount} rooms`,
        bar: {
          key: 'res' + b.id,
          label: this.surname(b.guestName) + (b.roomCount > 1 ? `, ${b.roomCount} rooms` : ''),
          title: `${b.guestName}, ${b.reservationNo}, ${b.checkIn} to ${b.checkOut}`,
          ...spot!,
          cls: 'border border-dashed border-info-ink bg-white text-info-ink',
          link: ['/reservations'],
          query: { q: b.reservationNo },
        } as Bar,
      }))
  );

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID }),
      stays: this.api.get<Paged<StayListItem>>('/api/stays', { propertyId: PROPERTY_ID, pageSize: 100 }),
      bookings: this.api.get<Paged<ReservationListItem>>('/api/reservations', {
        propertyId: PROPERTY_ID,
        status: 'Confirmed',
        arrivingFrom: addDays(this.start(), -60),
        arrivingTo: this.end(),
        pageSize: 100,
      }),
    }).subscribe({
      next: (data) => {
        this.rooms.set(data.rooms);
        this.stays.set(data.stays.items);
        this.bookings.set(data.bookings.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  move(days: number) {
    this.start.set(addDays(this.start(), days));
    this.load();
  }

  goToday() {
    this.start.set(hotelToday());
    this.load();
  }
}