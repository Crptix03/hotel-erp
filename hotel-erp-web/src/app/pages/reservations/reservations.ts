import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { Paged, ReservationDetail, ReservationListItem } from '../../core/models';

const PAGE_SIZE = 15;

const STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'CheckedIn', label: 'Checked in' },
  { value: 'CheckedOut', label: 'Checked out' },
  { value: 'Cancelled', label: 'Cancelled' },
];

@Component({
  selector: 'app-reservations',
  imports: [DecimalPipe, FormsModule, RouterLink],
  template: `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-bold">Reservations</h1>
        <a routerLink="/reservations/new" class="btn-primary">New booking</a>
      </div>

      <!-- Filters -->
      <div class="flex flex-wrap items-end gap-2.5">
        <div>
          <label for="q" class="mb-1 block text-xs text-muted">Guest or number</label>
          <input id="q" type="search" class="field w-56" placeholder="Search" [value]="q()" (input)="search$.next($any($event.target).value)" />
        </div>
        <div>
          <label for="status" class="mb-1 block text-xs text-muted">Status</label>
          <select id="status" class="field w-40" [ngModel]="status()" (ngModelChange)="setStatus($event)">
            @for (s of statuses; track s.value) {
              <option [value]="s.value">{{ s.label }}</option>
            }
          </select>
        </div>
        <div>
          <label for="from" class="mb-1 block text-xs text-muted">Arriving from</label>
          <input id="from" type="date" class="field w-40" [ngModel]="from()" (ngModelChange)="setFrom($event)" />
        </div>
        <div>
          <label for="to" class="mb-1 block text-xs text-muted">Arriving to</label>
          <input id="to" type="date" class="field w-40" [ngModel]="to()" (ngModelChange)="setTo($event)" />
        </div>
        <button type="button" class="pb-2 font-semibold text-forest underline" (click)="clearFilters()">Clear filters</button>
      </div>

      <div class="grid items-start gap-4 lg:grid-cols-[1fr_380px]">
        <!-- The list -->
        <section class="card min-w-0" aria-label="Reservation list">
          @if (listError()) {
            <div role="alert" class="m-3 flex items-center justify-between gap-3 rounded-md bg-danger-soft p-3 text-danger">
              <span>{{ listError() }}</span>
              <button type="button" (click)="loadList()" class="font-semibold underline">Try again</button>
            </div>
          }
          <div class="overflow-x-auto">
            <table class="table-erp">
              <thead>
                <tr><th>Reservation</th><th>Arrival</th><th>Nights</th><th>Status</th><th class="text-right">Total</th></tr>
              </thead>
              <tbody>
                @for (r of list()?.items ?? []; track r.id) {
                  <tr [class.bg-mint]="detail()?.id === r.id">
                    <td>
                      <button type="button" class="text-left font-semibold hover:underline" (click)="select(r.id)">{{ r.reservationNo }}</button>
                      <div class="text-[13px] text-muted">{{ r.guestName }}</div>
                    </td>
                    <td>{{ r.checkIn }}</td>
                    <td>{{ r.nights }}</td>
                    <td><span [class]="statusPill(r.status)">{{ statusLabel(r.status) }}</span></td>
                    <td class="text-right">{{ r.totalAmount | number: '1.0-2' }}</td>
                  </tr>
                } @empty {
                  @if (!loadingList()) {
                    <tr><td colspan="5" class="text-muted">No reservations found.</td></tr>
                  }
                }
              </tbody>
            </table>
          </div>

          <div class="flex items-center justify-between px-4 py-2.5 text-[13px] text-muted">
            <span>{{ rangeText() }}</span>
            <span class="flex gap-2">
              <button type="button" class="btn-outline" [disabled]="page() <= 1" (click)="goTo(page() - 1)">Previous</button>
              <button type="button" class="btn-outline" [disabled]="page() >= totalPages()" (click)="goTo(page() + 1)">Next</button>
            </span>
          </div>
        </section>

        <!-- The detail panel -->
        <aside class="card space-y-3 p-4" aria-label="Reservation detail">
          @if (panelError()) {
            <div role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ panelError() }}</div>
          }

          @if (detail(); as r) {
            <div class="flex items-start justify-between gap-2">
              <div>
                <b class="text-base">{{ r.reservationNo }}</b>
                <div class="text-[13px] text-muted">{{ r.guestName }}</div>
              </div>
              <span [class]="statusPill(r.status)">{{ statusLabel(r.status) }}</span>
            </div>

            <div class="grid grid-cols-[90px_1fr] gap-1.5 text-[13px]">
              <span class="text-muted">Dates</span><span>{{ r.checkIn }} to {{ r.checkOut }}, {{ r.nights }} nights</span>
              <span class="text-muted">Source</span><span>{{ sourceLabel(r.source) }}</span>
              <span class="text-muted">Created by</span><span>{{ r.createdBy }}</span>
            </div>

            <div class="space-y-2 border-t border-line pt-3">
              <h2 class="font-semibold">Rooms</h2>
              @for (it of r.items; track it.id) {
                <div class="flex justify-between gap-2 text-[13px]">
                  <span>{{ it.roomTypeName }}, {{ it.ratePlanName }}{{ it.roomNo ? ', room ' + it.roomNo : '' }}</span>
                  <span>{{ it.total | number: '1.0-2' }}</span>
                </div>
              }
              <div class="flex items-baseline justify-between border-t border-line pt-2">
                <b>Total</b><b class="text-lg">{{ r.totalAmount | number: '1.0-2' }} ETB</b>
              </div>
            </div>

            <div class="flex flex-wrap gap-2 border-t border-line pt-3">
              @if (r.status === 'Confirmed') {
                <a [routerLink]="['/reservations', r.id, 'check-in']" class="btn-primary">Check in</a>
                @if (!confirmCancel()) {
                  <button type="button" class="btn-outline" (click)="confirmCancel.set(true)">Cancel reservation</button>
                } @else {
                  <span class="text-[13px] text-danger">Cancel this booking?</span>
                  <button type="button" class="btn-primary" [disabled]="busy()" (click)="cancel(r.id)">Yes, cancel</button>
                  <button type="button" class="btn-outline" (click)="confirmCancel.set(false)">No</button>
                }
              }
              @if (r.status === 'CheckedIn') {
                <a routerLink="/stays" [queryParams]="{ q: r.reservationNo }" class="btn-outline">Open bill</a>
              }
            </div>
          } @else {
            <p class="text-[13px] text-muted">Select a reservation to see its details.</p>
          }
        </aside>
      </div>
    </div>
  `,
})
export class Reservations {
  private api = inject(ApiClient);
  private route = inject(ActivatedRoute);

  readonly statuses = STATUSES;
  search$ = new Subject<string>();

  list = signal<Paged<ReservationListItem> | null>(null);
  loadingList = signal(true);
  listError = signal('');

  q = signal('');
  status = signal('');
  from = signal('');
  to = signal('');
  page = signal(1);

  detail = signal<ReservationDetail | null>(null);
  panelError = signal('');
  confirmCancel = signal(false);
  busy = signal(false);

  totalPages = computed(() => Math.max(1, Math.ceil((this.list()?.total ?? 0) / PAGE_SIZE)));
  rangeText = computed(() => {
    const total = this.list()?.total ?? 0;
    if (total === 0) return '0 reservations';
    const first = (this.page() - 1) * PAGE_SIZE + 1;
    const last = Math.min(this.page() * PAGE_SIZE, total);
    return `${first} to ${last} of ${total} reservations`;
  });

  constructor() {
    // A link such as /reservations?status=Confirmed opens with that filter
    this.status.set(this.route.snapshot.queryParamMap.get('status') ?? '');
    this.q.set(this.route.snapshot.queryParamMap.get('q') ?? '');

    this.search$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((text) => {
        this.q.set(text.trim());
        this.page.set(1);
        this.loadList();
      });

    this.loadList();
  }

  loadList() {
    this.loadingList.set(true);
    this.listError.set('');
    this.api
      .get<Paged<ReservationListItem>>('/api/reservations', {
        propertyId: PROPERTY_ID,
        q: this.q(),
        status: this.status(),
        arrivingFrom: this.from(),
        arrivingTo: this.to(),
        page: this.page(),
        pageSize: PAGE_SIZE,
      })
      .subscribe({
        next: (result) => {
          this.list.set(result);
          this.loadingList.set(false);
        },
        error: (err) => {
          this.listError.set(friendlyMessage(err));
          this.loadingList.set(false);
        },
      });
  }

  setStatus(value: string) { this.status.set(value); this.page.set(1); this.loadList(); }
  setFrom(value: string) { this.from.set(value); this.page.set(1); this.loadList(); }
  setTo(value: string) { this.to.set(value); this.page.set(1); this.loadList(); }

  clearFilters() {
    this.q.set('');
    this.status.set('');
    this.from.set('');
    this.to.set('');
    this.page.set(1);
    this.loadList();
  }

  goTo(page: number) {
    this.page.set(page);
    this.loadList();
  }

  select(id: number) {
    this.panelError.set('');
    this.confirmCancel.set(false);
    this.api.get<ReservationDetail>(`/api/reservations/${id}`).subscribe({
      next: (r) => this.detail.set(r),
      error: (err) => this.panelError.set(friendlyMessage(err)),
    });
  }

  cancel(id: number) {
    this.busy.set(true);
    this.panelError.set('');
    this.api.post<ReservationDetail>(`/api/reservations/${id}/cancel`).subscribe({
      next: (r) => {
        this.detail.set(r);
        this.confirmCancel.set(false);
        this.busy.set(false);
        this.loadList();
      },
      error: (err) => {
        this.panelError.set(friendlyMessage(err));
        this.busy.set(false);
      },
    });
  }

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

  sourceLabel(source: string): string {
    return source === 'WalkIn' ? 'Walk-in' : source;
  }
}