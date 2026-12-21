import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { addDays, hotelToday } from '../../core/dates';
import { PerformanceReport } from '../../core/models';

@Component({
  selector: 'app-reports',
  imports: [DatePipe, DecimalPipe, FormsModule],
  template: `
    <div class="space-y-4">
      <h1 class="text-xl font-bold">Reports</h1>

      <!-- The period -->
      <div class="flex flex-wrap items-end gap-2.5">
        <div>
          <label for="from" class="mb-1 block text-xs text-muted">From</label>
          <input id="from" type="date" class="field w-40" [ngModel]="from()" (ngModelChange)="from.set($event)" />
        </div>
        <div>
          <label for="to" class="mb-1 block text-xs text-muted">To</label>
          <input id="to" type="date" class="field w-40" [ngModel]="to()" (ngModelChange)="to.set($event)" />
        </div>
        <button type="button" class="btn-primary h-9" [disabled]="loading()" (click)="load()">Show report</button>

        <div class="flex gap-2 sm:ml-3" role="group" aria-label="Quick periods">
          <button type="button" class="btn-outline h-9" (click)="thisMonth()">This month</button>
          <button type="button" class="btn-outline h-9" (click)="lastMonth()">Last month</button>
          <button type="button" class="btn-outline h-9" (click)="next30()">Next 30 days</button>
        </div>
      </div>

      @if (dateProblem()) {
        <p role="alert" class="text-[13px] font-semibold text-danger">{{ dateProblem() }}</p>
      }

      <details class="text-[13px] text-muted">
        <summary class="cursor-pointer font-semibold text-forest">What do these figures mean?</summary>
        <ul class="mt-2 list-disc space-y-1 pl-5">
          <li><b>Occupancy</b>: rooms sold divided by rooms on sale.</li>
          <li><b>ADR</b> (average daily rate): room revenue divided by rooms sold.</li>
          <li><b>RevPAR</b> (revenue per available room): room revenue divided by rooms on sale.</li>
          <li>A room-night is one room for one night. Revenue is room revenue only (not meals, laundry or tax).</li>
          <li>A guest who leaves early still pays the booked nights, so those nights count as sold.</li>
        </ul>
      </details>

      @if (error()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
          <span>{{ error() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      }

      @if (loading()) {
        <p class="text-muted">Working out the figures...</p>
      } @else if (report(); as r) {
        <!-- Figures -->
        <div class="card flex flex-wrap">
          <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">Rooms on sale<b class="text-xl">{{ r.summary.availableRoomNights | number }}</b></div>
          <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">Rooms sold<b class="text-xl">{{ r.summary.occupiedRoomNights | number }}</b></div>
          <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">Occupancy<b class="text-xl">{{ r.summary.occupancyPercent | number: '1.0-1' }}%</b></div>
          <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">ADR<b class="text-xl">{{ r.summary.adr | number: '1.0-2' }}</b></div>
          <div class="flex flex-col gap-0.5 border-r border-line px-5 py-2.5 text-xs">RevPAR<b class="text-xl">{{ r.summary.revPar | number: '1.0-2' }}</b></div>
          <div class="flex flex-col gap-0.5 px-5 py-2.5 text-xs">Room revenue<b class="text-xl">{{ r.summary.roomRevenue | number: '1.0-2' }} ETB</b></div>
        </div>

        <!-- Chart -->
        <section class="card p-4" aria-label="Day by day chart">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-semibold">{{ metric() === 'occupancy' ? 'Occupancy each night' : 'Room revenue each night' }}</h2>
              <p class="text-[13px] text-muted">{{ r.from | date: 'd MMM y' }} to {{ r.to | date: 'd MMM y' }}, {{ r.rooms }} rooms</p>
            </div>
            <div class="flex gap-2" role="group" aria-label="Chart shows">
              <button type="button" (click)="metric.set('occupancy')" [attr.aria-pressed]="metric() === 'occupancy'"
                class="rounded-full px-3 py-1.5 text-[13px] font-semibold"
                [class]="metric() === 'occupancy' ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink'">Occupancy</button>
              <button type="button" (click)="metric.set('revenue')" [attr.aria-pressed]="metric() === 'revenue'"
                class="rounded-full px-3 py-1.5 text-[13px] font-semibold"
                [class]="metric() === 'revenue' ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink'">Revenue</button>
            </div>
          </div>

          <div class="flex h-[150px] items-end gap-px border-b border-edge">
            @for (d of r.daily; track d.date) {
              <div class="flex h-full min-w-0 flex-1 items-end justify-center">
                <div
                  class="w-full max-w-[26px] rounded-t-sm bg-forest"
                  role="img"
                  [attr.aria-label]="(d.date | date: 'd MMM') + ': ' + d.occupiedRooms + ' rooms sold, ' + (d.roomRevenue | number: '1.0-2') + ' ETB'"
                  [title]="(d.date | date: 'd MMM') + ': ' + d.occupiedRooms + ' of ' + d.availableRooms + ' rooms, ' + (d.roomRevenue | number: '1.0-2') + ' ETB'"
                  [style.height.%]="barHeight(d)"
                ></div>
              </div>
            }
          </div>
          <div class="mt-1 flex gap-px">
            @for (d of r.daily; track d.date; let i = $index) {
              <span class="min-w-0 flex-1 overflow-hidden text-center text-[11px] text-muted">
                {{ i % labelStep() === 0 ? (d.date | date: (r.days > 31 ? 'd MMM' : 'd')) : '' }}
              </span>
            }
          </div>
        </section>

        <!-- By room type -->
        <section class="card" aria-label="By room type">
          <h2 class="px-4 py-3 font-semibold">By room type</h2>
          <div class="overflow-x-auto">
            <table class="table-erp">
              <thead>
                <tr>
                  <th>Type</th><th>Rooms</th><th>On sale</th><th>Sold</th><th>Occupancy</th>
                  <th class="text-right">Revenue</th><th class="text-right">ADR</th><th class="text-right">RevPAR</th>
                </tr>
              </thead>
              <tbody>
                @for (t of r.byRoomType; track t.roomTypeId) {
                  <tr>
                    <td><b>{{ t.roomTypeName }}</b></td>
                    <td>{{ t.rooms }}</td>
                    <td>{{ t.figures.availableRoomNights | number }}</td>
                    <td>{{ t.figures.occupiedRoomNights | number }}</td>
                    <td>{{ t.figures.occupancyPercent | number: '1.0-1' }}%</td>
                    <td class="text-right">{{ t.figures.roomRevenue | number: '1.0-2' }}</td>
                    <td class="text-right">{{ t.figures.adr | number: '1.0-2' }}</td>
                    <td class="text-right">{{ t.figures.revPar | number: '1.0-2' }}</td>
                  </tr>
                }
                <tr class="bg-surface-alt">
                  <td><b>All rooms</b></td>
                  <td>{{ r.rooms }}</td>
                  <td>{{ r.summary.availableRoomNights | number }}</td>
                  <td>{{ r.summary.occupiedRoomNights | number }}</td>
                  <td>{{ r.summary.occupancyPercent | number: '1.0-1' }}%</td>
                  <td class="text-right">{{ r.summary.roomRevenue | number: '1.0-2' }}</td>
                  <td class="text-right">{{ r.summary.adr | number: '1.0-2' }}</td>
                  <td class="text-right">{{ r.summary.revPar | number: '1.0-2' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Day by day figures -->
        <details class="card">
          <summary class="cursor-pointer px-4 py-3 font-semibold">Day by day figures</summary>
          <div class="max-h-96 overflow-auto">
            <table class="table-erp">
              <thead>
                <tr><th>Date</th><th>Sold</th><th>Occupancy</th><th class="text-right">Revenue</th><th class="text-right">ADR</th><th class="text-right">RevPAR</th></tr>
              </thead>
              <tbody>
                @for (d of r.daily; track d.date) {
                  <tr>
                    <td>{{ d.date | date: 'EEE d MMM' }}</td>
                    <td>{{ d.occupiedRooms }} of {{ d.availableRooms }}</td>
                    <td>{{ d.occupancyPercent | number: '1.0-1' }}%</td>
                    <td class="text-right">{{ d.roomRevenue | number: '1.0-2' }}</td>
                    <td class="text-right">{{ d.adr | number: '1.0-2' }}</td>
                    <td class="text-right">{{ d.revPar | number: '1.0-2' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </details>
      }
    </div>
  `,
})
export class ReportsPage {
  private api = inject(ApiClient);

  from = signal(hotelToday().slice(0, 8) + '01');
  to = signal(hotelToday());
  metric = signal<'occupancy' | 'revenue'>('occupancy');

  report = signal<PerformanceReport | null>(null);
  loading = signal(false);
  error = signal('');

  days = computed(() => Math.round((Date.parse(this.to()) - Date.parse(this.from())) / 86400000) + 1);

  // The same rules as the server, so nobody waits for an answer to learn about them
  dateProblem = computed(() => {
    if (!this.from() || !this.to()) return 'Choose both dates.';
    if (this.days() < 1) return 'The end date must not be before the start date.';
    if (this.days() > 366) return 'A report can cover at most 366 days.';
    return '';
  });

  private maxRevenue = computed(() =>
    Math.max(1, ...(this.report()?.daily.map((d) => d.roomRevenue) ?? [0]))
  );

  // Show about 15 labels under the chart, however long the period is
  labelStep = computed(() => Math.max(1, Math.ceil((this.report()?.daily.length ?? 1) / 15)));

  constructor() {
    this.load();
  }

  load() {
    this.error.set('');
    if (this.dateProblem()) return;

    this.loading.set(true);
    this.api
      .get<PerformanceReport>('/api/reports/performance', {
        propertyId: PROPERTY_ID,
        from: this.from(),
        to: this.to(),
      })
      .subscribe({
        next: (r) => {
          this.report.set(r);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(friendlyMessage(err));
          this.loading.set(false);
        },
      });
  }

  barHeight(d: { occupancyPercent: number; roomRevenue: number }): number {
    return this.metric() === 'occupancy' ? d.occupancyPercent : (d.roomRevenue * 100) / this.maxRevenue();
  }

  private setRange(from: string, to: string) {
    this.from.set(from);
    this.to.set(to);
    this.load();
  }

  thisMonth() {
    const today = hotelToday();
    this.setRange(today.slice(0, 8) + '01', today);
  }

  lastMonth() {
    const firstOfThis = hotelToday().slice(0, 8) + '01';
    const last = addDays(firstOfThis, -1);
    this.setRange(last.slice(0, 8) + '01', last);
  }

  // A look ahead: the bookings already made for the next 30 days
  next30() {
    const today = hotelToday();
    this.setRange(today, addDays(today, 29));
  }
}