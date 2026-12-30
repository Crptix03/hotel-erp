import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { hotelToday } from '../../core/dates';
import { DaySheet } from '../../core/models';
import { autoRefresh } from '../../core/auto-refresh';

@Component({
  selector: 'app-check-in-out',
  imports: [DecimalPipe, RouterLink],
  template: `
    <div class="space-y-4">
      <div>
        <h1 class="text-xl font-bold">Check-in and out</h1>
        <p class="text-[13px] text-muted">Today's arrivals still to check in, and today's departures still to settle.</p>
      </div>

      @if (error()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
          <span>{{ error() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      } @else if (loading()) {
        <p class="text-muted">Loading today's work...</p>
      } @else if (sheet(); as s) {
        <div class="grid items-start gap-4 lg:grid-cols-2">
          <section class="card" aria-label="To check in">
            <h2 class="px-4 py-3 font-semibold">To check in ({{ toCheckIn().length }})</h2>
            <div class="overflow-x-auto">
              <table class="table-erp">
                <thead><tr><th>Guest</th><th>Rooms</th><th>Nights</th><th></th></tr></thead>
                <tbody>
                  @for (a of toCheckIn(); track a.reservationId) {
                    <tr>
                      <td><b>{{ a.guestName }}</b><div class="text-[13px] text-muted">{{ a.reservationNo }}</div></td>
                      <td>{{ a.roomTypes }}</td>
                      <td>{{ a.nights }}</td>
                      <td class="text-right"><a [routerLink]="['/reservations', a.reservationId, 'check-in']" class="btn-primary">Check in</a></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="4" class="text-muted">Nobody is waiting to check in.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="card" aria-label="To check out">
            <h2 class="px-4 py-3 font-semibold">To check out ({{ s.departures.length }})</h2>
            <div class="overflow-x-auto">
              <table class="table-erp">
                <thead><tr><th>Guest</th><th>Room</th><th class="text-right">Balance due</th><th></th></tr></thead>
                <tbody>
                  @for (d of s.departures; track d.stayId) {
                    <tr>
                      <td><b>{{ d.guestName }}</b><div class="text-[13px] text-muted">{{ d.reservationNo }}</div></td>
                      <td>{{ d.roomNo }}</td>
                      <td class="text-right">{{ d.balance | number: '1.0-2' }}</td>
                      <td class="text-right"><a [routerLink]="['/stays', d.stayId]" class="btn-outline">Check out</a></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="4" class="text-muted">Nobody is leaving today.</td></tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        </div>
      }
    </div>
  `,
})
export class CheckInOut {
  private api = inject(ApiClient);

  loading = signal(true);
  error = signal('');
  sheet = signal<DaySheet | null>(null);

  toCheckIn = computed(() => (this.sheet()?.arrivals ?? []).filter((a) => a.status === 'Confirmed'));

  constructor() {
    this.load();
    autoRefresh(() => this.load(true), 30);
  }

  load(silent = false) {
    if (!silent) {
      this.loading.set(true);
      this.error.set('');
    }
    this.api
      .get<DaySheet>('/api/reports/day-sheet', { propertyId: PROPERTY_ID, date: hotelToday() })
      .subscribe({
        next: (s) => {
          this.sheet.set(s);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(friendlyMessage(err));
          this.loading.set(false);
        },
      });
  }
}