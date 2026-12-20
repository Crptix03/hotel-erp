import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { Paged, StayListItem } from '../../core/models';

const PAGE_SIZE = 15;

const FILTERS = [
  { value: 'CheckedIn', label: 'In house' },
  { value: 'CheckedOut', label: 'Checked out' },
  { value: '', label: 'All' },
];

@Component({
  selector: 'app-stays',
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <div class="space-y-4">
      <h1 class="text-xl font-bold">Stays and bills</h1>

      <div class="flex flex-wrap items-end gap-3">
        <div class="flex gap-2" role="group" aria-label="Show">
          @for (f of filters; track f.value) {
            <button type="button" (click)="setStatus(f.value)" [attr.aria-pressed]="status() === f.value"
              class="rounded-full px-3 py-1.5 text-[13px] font-semibold"
              [class]="status() === f.value ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink hover:bg-line'">
              {{ f.label }}
            </button>
          }
        </div>
        <div>
          <label for="q" class="mb-1 block text-xs text-muted">Guest, room or reservation</label>
          <input id="q" type="search" class="field w-64" [value]="q()" placeholder="Search" (input)="search$.next($any($event.target).value)" />
        </div>
      </div>

      <section class="card" aria-label="Stays">
        @if (listError()) {
          <div role="alert" class="m-3 flex items-center justify-between gap-3 rounded-md bg-danger-soft p-3 text-danger">
            <span>{{ listError() }}</span>
            <button type="button" (click)="loadList()" class="font-semibold underline">Try again</button>
          </div>
        }
        <div class="overflow-x-auto">
          <table class="table-erp">
            <thead>
              <tr><th>Guest</th><th>Room</th><th>Leaves</th><th>Status</th><th class="text-right">Balance</th><th></th></tr>
            </thead>
            <tbody>
              @for (s of list()?.items ?? []; track s.id) {
                <tr>
                  <td><b>{{ s.guestName }}</b><div class="text-[13px] text-muted">{{ s.reservationNo }}</div></td>
                  <td>{{ s.roomNo }} <span class="text-[13px] text-muted">{{ s.roomTypeName }}</span></td>
                  <td>{{ s.checkOutDate | date: 'd MMM' }}</td>
                  <td><span [class]="s.status === 'CheckedIn' ? 'pill-ok' : 'pill-neutral'">{{ s.status === 'CheckedIn' ? 'In house' : 'Checked out' }}</span></td>
                  <td class="text-right">{{ s.balance | number: '1.0-2' }}</td>
                  <td class="text-right"><a [routerLink]="['/stays', s.id]" class="btn-outline">Open bill</a></td>
                </tr>
              } @empty {
                @if (!loadingList()) {
                  <tr><td colspan="6" class="text-muted">No stays found.</td></tr>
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
    </div>
  `,
})
export class Stays {
  private api = inject(ApiClient);
  private route = inject(ActivatedRoute);

  readonly filters = FILTERS;
  search$ = new Subject<string>();

  list = signal<Paged<StayListItem> | null>(null);
  loadingList = signal(true);
  listError = signal('');
  status = signal('CheckedIn');
  q = signal('');
  page = signal(1);

  totalPages = computed(() => Math.max(1, Math.ceil((this.list()?.total ?? 0) / PAGE_SIZE)));
  rangeText = computed(() => {
    const total = this.list()?.total ?? 0;
    if (total === 0) return '0 stays';
    const first = (this.page() - 1) * PAGE_SIZE + 1;
    const last = Math.min(this.page() * PAGE_SIZE, total);
    return `${first} to ${last} of ${total} stays`;
  });

  constructor() {
    // A link such as /stays?q=RES-2026-000001 opens already searched
    const fromLink = this.route.snapshot.queryParamMap.get('q');
    if (fromLink) {
      this.q.set(fromLink);
      this.status.set('');
    }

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
      .get<Paged<StayListItem>>('/api/stays', {
        propertyId: PROPERTY_ID,
        status: this.status(),
        q: this.q(),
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

  setStatus(value: string) {
    this.status.set(value);
    this.page.set(1);
    this.loadList();
  }

  goTo(page: number) {
    this.page.set(page);
    this.loadList();
  }
}