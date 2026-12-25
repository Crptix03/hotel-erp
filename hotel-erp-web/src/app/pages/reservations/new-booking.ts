import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { addDays, hotelToday } from '../../core/dates';
import { Availability, Guest, GuestDetail, Paged, RatePlan, Reservation, RoomTypeAvailability } from '../../core/models';
import { CompareRooms } from './compare-rooms';

const SOURCES = [
  { value: 'Phone', label: 'Phone' },
  { value: 'WalkIn', label: 'Walk-in' },
  { value: 'Online', label: 'Online' },
];

@Component({
  selector: 'app-new-booking',
  imports: [FormsModule, DecimalPipe, RouterLink, CompareRooms],
  template: `
    <div class="space-y-4">
      <h1 class="text-xl font-bold">New booking</h1>

      @if (created(); as booking) {
        <section class="card max-w-xl space-y-3 p-5" aria-live="polite">
          <h2 class="text-base font-semibold">Booking confirmed</h2>
          <div class="grid grid-cols-[110px_1fr] gap-1.5 text-[13px]">
            <span class="text-muted">Number</span><b>{{ booking.reservationNo }}</b>
            <span class="text-muted">Guest</span><span>{{ booking.guestName }}</span>
            <span class="text-muted">Dates</span><span>{{ booking.checkIn }} to {{ booking.checkOut }}, {{ booking.nights }} nights</span>
            <span class="text-muted">Status</span><span class="pill-info w-fit">{{ booking.status }}</span>
            <span class="text-muted">Total</span><b>{{ booking.totalAmount | number: '1.0-2' }} ETB</b>
          </div>
          <p class="text-[13px] text-muted">The guest checks in on arrival. The rooms are held for them from now.</p>
          <div class="flex gap-2">
            <button type="button" class="btn-primary" (click)="reset()">Book another</button>
            <a routerLink="/dashboard" class="btn-outline">Back to dashboard</a>
          </div>
        </section>
      } @else {
        <div class="grid items-start gap-4 lg:grid-cols-[1fr_330px]">
          <div class="min-w-0 space-y-4">
            <!-- 1. Guest -->
            <section class="card space-y-2.5 p-4" aria-label="Guest">
              <h2 class="font-semibold">Guest</h2>

              @if (guest(); as g) {
                <div class="flex items-center justify-between gap-3">
                  <div><b>{{ g.fullName }}</b><div class="text-[13px] text-muted">{{ g.phone }}</div></div>
                  <button type="button" class="font-semibold text-forest underline" (click)="guest.set(null)">Change guest</button>
                </div>
              } @else {
                <label for="guestSearch" class="block text-xs text-muted">Search by name, phone or email</label>
                <input id="guestSearch" class="field" autocomplete="off" placeholder="Type at least 2 letters" (input)="search$.next($any($event.target).value)" />

                @for (r of guestResults(); track r.id) {
                  <button type="button" class="block w-full rounded-md border border-line px-3 py-2 text-left hover:bg-mint" (click)="chooseGuest(r)">
                    <b>{{ r.fullName }}</b> <span class="text-[13px] text-muted">{{ r.phone }}</span>
                  </button>
                }
                @if (searched() && guestResults().length === 0) {
                  <p class="text-[13px] text-muted">No guest found.</p>
                }

                @if (!showNewGuest()) {
                  <button type="button" class="font-semibold text-forest underline" (click)="showNewGuest.set(true)">New guest</button>
                } @else {
                  <form class="space-y-2.5 rounded-md bg-surface-alt p-3" (ngSubmit)="createGuest()">
                    <div>
                      <label for="ngName" class="mb-1 block text-xs text-muted">Full name</label>
                      <input id="ngName" name="ngName" class="field" required [(ngModel)]="newGuest.fullName" />
                    </div>
                    <div>
                      <label for="ngPhone" class="mb-1 block text-xs text-muted">Phone</label>
                      <input id="ngPhone" name="ngPhone" class="field" required [(ngModel)]="newGuest.phone" />
                    </div>
                    <div class="flex gap-2">
                      <button type="submit" class="btn-primary" [disabled]="saving()">Save guest</button>
                      <button type="button" class="btn-outline" (click)="showNewGuest.set(false)">Cancel</button>
                    </div>
                  </form>
                }
              }
            </section>

            <!-- 2. Stay -->
            <section class="card grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Stay">
              <div>
                <label for="checkIn" class="mb-1 block text-xs text-muted">Check-in</label>
                <input id="checkIn" type="date" class="field" [ngModel]="checkIn()" (ngModelChange)="setCheckIn($event)" />
              </div>
              <div>
                <label for="checkOut" class="mb-1 block text-xs text-muted">Check-out</label>
                <input id="checkOut" type="date" class="field" [ngModel]="checkOut()" (ngModelChange)="setCheckOut($event)" />
              </div>
              <div>
                <span class="mb-1 block text-xs text-muted">Nights</span>
                <div class="flex h-9 items-center font-semibold">{{ nights() > 0 ? nights() : '-' }}</div>
              </div>
              <div>
                <label for="source" class="mb-1 block text-xs text-muted">Source</label>
                <select id="source" class="field" [ngModel]="source()" (ngModelChange)="setSource($event)">
                  @for (s of sources; track s.value) {
                    <option [value]="s.value">{{ s.label }}</option>
                  }
                </select>
              </div>
              @if (source() === 'WalkIn') {
                <p class="text-[13px] text-muted sm:col-span-2 xl:col-span-4">A walk-in guest must arrive today.</p>
              }
            </section>

            <!-- 3. Package -->
            <fieldset class="card p-4">
              <legend class="px-1 font-semibold">Package</legend>
              <div class="mt-2 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                @for (p of plans(); track p.id) {
                  <label class="flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3"
                    [class]="planId() === p.id ? 'border-forest bg-mint' : 'border-edge'">
                    <span class="flex items-center gap-2 font-semibold">
                      <input type="radio" name="plan" [checked]="planId() === p.id" (change)="choosePlan(p.id)" />
                      {{ p.name }}
                    </span>
                    <span class="text-[13px] text-muted">{{ mealText(p.mealPlan) }}, +{{ p.price | number: '1.0-0' }} per night</span>
                  </label>
                }
              </div>
            </fieldset>
            
            <app-compare-rooms />
            
            <!-- 4. Rooms -->
            <section class="card" aria-label="Rooms">
              <div class="px-4 py-3 font-semibold">Rooms available for these dates</div>
              @if (availError()) {
                <p role="alert" class="mx-4 mb-3 rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ availError() }}</p>
              }
              <div class="overflow-x-auto">
                <table class="table-erp">
                  <thead>
                    <tr><th>Room type</th><th>Free</th><th class="text-right">Per night</th><th class="text-right">Stay total</th><th class="text-right">Rooms</th></tr>
                  </thead>
                  <tbody>
                    @for (t of availability()?.roomTypes ?? []; track t.roomTypeId) {
                      <tr [class.bg-mint]="count(t) > 0">
                        <td>
                          <b>{{ t.roomTypeName }}</b>
                          <div class="text-[13px] text-muted">{{ t.bedCount }} {{ t.bedType }}, up to {{ t.maxAdults }} adults</div>
                          <div class="text-[13px] text-muted">{{ included(t) }}</div>
                        </td>
                        <td>{{ t.available }}</td>
                        <td class="text-right">{{ t.quote ? (t.quote.averageNightly | number: '1.0-2') : '-' }}</td>
                        <td class="text-right">{{ t.quote ? (t.quote.total | number: '1.0-2') : '-' }}</td>
                        <td class="text-right">
                          <button type="button" class="h-8 w-8 rounded-md border border-edge" [attr.aria-label]="'Fewer ' + t.roomTypeName" [disabled]="count(t) === 0" (click)="change(t, -1)">-</button>
                          <b class="inline-block w-6 text-center">{{ count(t) }}</b>
                          <button type="button" class="h-8 w-8 rounded-md border border-edge" [attr.aria-label]="'More ' + t.roomTypeName" [disabled]="count(t) >= t.available" (click)="change(t, 1)">+</button>
                        </td>
                      </tr>
                    } @empty {
                      <tr><td colspan="5" class="text-muted">{{ loadingAvail() ? 'Checking availability...' : 'Choose valid dates to see the rooms.' }}</td></tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <!-- Summary -->
          <aside class="card space-y-2.5 p-4" aria-label="Summary">
            <h2 class="font-semibold">Summary</h2>
            <div class="text-[13px] text-muted">
              {{ guest()?.fullName ?? 'No guest chosen' }}<br />
              {{ checkIn() }} to {{ checkOut() }}{{ nights() > 0 ? ', ' + nights() + ' nights' : '' }}
            </div>

            @for (l of lines(); track l.roomTypeId) {
              <div class="flex justify-between gap-2 text-[13px]">
                <span>{{ l.name }} x {{ l.qty }}</span><span>{{ l.total | number: '1.0-2' }}</span>
              </div>
            } @empty {
              <p class="text-[13px] text-muted">Add at least one room.</p>
            }

            <div class="flex items-baseline justify-between border-t border-line pt-2.5">
              <b>Total</b><b class="text-xl">{{ total() | number: '1.0-2' }} ETB</b>
            </div>

            @if (saveError()) {
              <p role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ saveError() }}</p>
            }

            <button type="button" class="btn-primary h-10 w-full" [disabled]="!canConfirm() || saving()" (click)="confirm()">
              {{ saving() ? 'Saving...' : 'Confirm booking' }}
            </button>
            <p class="text-[13px] text-muted">The rooms are held the moment you confirm, so nobody can sell them twice.</p>
          </aside>
        </div>
      }
    </div>
  `,
})
export class NewBooking {
  private api = inject(ApiClient);
  private route = inject(ActivatedRoute);

  readonly sources = SOURCES;
  search$ = new Subject<string>();

  // guest
  guest = signal<Guest | null>(null);
  guestResults = signal<Guest[]>([]);
  searched = signal(false);
  showNewGuest = signal(false);
  newGuest = { fullName: '', phone: '' };

  // stay
  checkIn = signal(hotelToday());
  checkOut = signal(addDays(hotelToday(), 1));
  source = signal('Phone');

  // package and rooms
  plans = signal<RatePlan[]>([]);
  planId = signal<number | null>(null);
  availability = signal<Availability | null>(null);
  loadingAvail = signal(false);
  availError = signal('');
  qty = signal<Record<number, number>>({});

  saving = signal(false);
  saveError = signal('');
  created = signal<Reservation | null>(null);
  private availabilityRequest = 0;

  nights = computed(() => {
    const n = Math.round((Date.parse(this.checkOut()) - Date.parse(this.checkIn())) / 86400000);
    return Number.isFinite(n) && n > 0 ? n : 0;
  });

    // The date rules, shown at once so nobody discovers them at Confirm
  dateProblem = computed(() => {
    if (this.source() === 'WalkIn' && this.checkIn() !== hotelToday()) {
      return 'A walk-in guest must arrive today.';
    }
      if (this.nights() === 0) return 'Check-out must be after check-in.';
    if (this.checkIn() < hotelToday()) return 'Check-in cannot be in the past.';
    return '';
  });

  // The chosen rooms, with the price of each line taken from the availability answer
  lines = computed(() =>
    (this.availability()?.roomTypes ?? [])
      .filter((t) => (this.qty()[t.roomTypeId] ?? 0) > 0 && t.quote)
      .map((t) => ({
        roomTypeId: t.roomTypeId,
        name: t.roomTypeName,
        qty: this.qty()[t.roomTypeId],
        total: this.qty()[t.roomTypeId] * t.quote!.total,
      }))
  );
  total = computed(() => this.lines().reduce((sum, l) => sum + l.total, 0));
  canConfirm = computed(
    () => this.guest() !== null && this.lines().length > 0 && this.dateProblem() === ''
  );

  constructor() {
    // A walk-in starts from the dashboard button
    if (this.route.snapshot.queryParamMap.get('source') === 'WalkIn') {
      this.source.set('WalkIn');
    }

    // Guest search as you type
    this.search$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((text) => {
          const q = text.trim();
          if (q.length < 2) return of(null);
          return this.api.get<Paged<Guest>>('/api/guests', { q, pageSize: 6 });
        }),
        takeUntilDestroyed()
      )
      .subscribe({
        next: (result) => {
          this.guestResults.set(result?.items ?? []);
          this.searched.set(result !== null);
        },
        error: (err) => this.saveError.set(friendlyMessage(err)),
      });

    this.api.get<RatePlan[]>('/api/rate-plans').subscribe({
      next: (plans) => {
        this.plans.set(plans);
        this.planId.set((plans.find((p) => p.price === 0) ?? plans[0])?.id ?? null);
        this.refresh();
      },
      error: (err) => this.availError.set(friendlyMessage(err)),
    });
  }

  chooseGuest(g: Guest) {
    this.guest.set(g);
    this.guestResults.set([]);
    this.searched.set(false);
  }

  createGuest() {
    this.saving.set(true);
    this.saveError.set('');
    this.api
      .post<GuestDetail>('/api/guests', { fullName: this.newGuest.fullName.trim(), phone: this.newGuest.phone.trim(), email: null })
      .subscribe({
        next: (g) => {
          this.chooseGuest({ id: g.id, fullName: g.fullName, phone: g.phone, email: g.email, idDocumentCount: 0 });
          this.newGuest = { fullName: '', phone: '' };
          this.showNewGuest.set(false);
          this.saving.set(false);
        },
        error: (err) => {
          this.saveError.set(friendlyMessage(err));
          this.saving.set(false);
        },
      });
  }

  setCheckIn(value: string) {
    this.checkIn.set(value);
    this.refresh();
  }

  setCheckOut(value: string) {
    this.checkOut.set(value);
    this.refresh();
  }

  setSource(value: string) {
    this.source.set(value);
    this.refresh();
  }

  choosePlan(id: number) {
    this.planId.set(id);
    this.refresh();
  }

  // Ask the server which rooms are free and what they cost for these dates and this package
  refresh() {
    const requestId = ++this.availabilityRequest;
    this.availError.set('');
    this.availability.set(null);
    this.loadingAvail.set(false);

    if (!this.planId() || !this.checkIn() || !this.checkOut()) return;
    const problem = this.dateProblem();
    if (problem) {
      this.availError.set(problem);
      return;
    }

    this.loadingAvail.set(true);
    this.api
      .get<Availability>('/api/availability', {
        propertyId: PROPERTY_ID,
        checkIn: this.checkIn(),
        checkOut: this.checkOut(),
        ratePlanId: this.planId(),
      })
      .subscribe({
        next: (result) => {
          if (requestId !== this.availabilityRequest) return;
          this.availability.set(result);
          // Never keep more rooms than are free now
          this.qty.update((q) => {
            const next: Record<number, number> = {};
            for (const t of result.roomTypes) next[t.roomTypeId] = Math.min(q[t.roomTypeId] ?? 0, t.available);
            return next;
          });
          this.loadingAvail.set(false);
        },
        error: (err) => {
          if (requestId !== this.availabilityRequest) return;
          this.availError.set(friendlyMessage(err));
          this.loadingAvail.set(false);
        },
      });
  }

  count(t: RoomTypeAvailability): number {
    return this.qty()[t.roomTypeId] ?? 0;
  }

  included(t: RoomTypeAvailability): string {
    const sorted = [...(this.availability()?.roomTypes ?? [])].sort((a, b) => a.baseRate - b.baseRate);
    const index = sorted.findIndex((x) => x.roomTypeId === t.roomTypeId);
    const names = (x: RoomTypeAvailability) => x.amenities.map((m) => m.name);

    if (index <= 0) return this.shorten(names(t), '');

    const before = new Set(names(sorted[index - 1]));
    const added = names(t).filter((n) => !before.has(n));
    return added.length > 0
      ? this.shorten(added, 'Adds ')
      : `Same amenities as ${sorted[index - 1].roomTypeName}`;
  }

  private shorten(list: string[], prefix: string): string {
    if (list.length === 0) return '';
    return prefix + list.slice(0, 4).join(', ') + (list.length > 4 ? ` and ${list.length - 4} more` : '');
  }

  change(t: RoomTypeAvailability, delta: number) {
    if (this.dateProblem()) return;
    const next = Math.max(0, Math.min(t.available, this.count(t) + delta));
    this.qty.update((q) => ({ ...q, [t.roomTypeId]: next }));
  }

  confirm() {
    const guest = this.guest();
    if (!guest) return;
    this.saving.set(true);
    this.saveError.set('');

    this.api
      .post<Reservation>('/api/reservations', {
        propertyId: PROPERTY_ID,
        guestId: guest.id,
        source: this.source(),
        checkIn: this.checkIn(),
        checkOut: this.checkOut(),
        items: this.lines().map((l) => ({ roomTypeId: l.roomTypeId, ratePlanId: this.planId(), quantity: l.qty })),
      })
      .subscribe({
        next: (booking) => {
          this.created.set(booking);
          this.saving.set(false);
        },
        error: (err) => {
          this.saveError.set(friendlyMessage(err));
          this.saving.set(false);
          this.refresh(); // the free rooms may have changed
        },
      });
  }

  reset() {
    this.created.set(null);
    this.guest.set(null);
    this.qty.set({});
    this.saveError.set('');
    this.checkIn.set(hotelToday());
    this.checkOut.set(addDays(hotelToday(), 1));
    this.refresh();
  }

  mealText(mealPlan: string): string {
    switch (mealPlan) {
      case 'None': return 'No meals';
      case 'Breakfast': return 'Breakfast';
      case 'HalfBoard': return 'Breakfast and dinner';
      case 'FullBoard': return 'All three meals';
      default: return mealPlan;
    }
  }
}