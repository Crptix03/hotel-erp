import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { CheckInResult, ReservationDetail, Room } from '../../core/models';

const ID_TYPES = [
  { value: 'NationalId', label: 'National ID' },
  { value: 'Passport', label: 'Passport' },
  { value: 'DrivingLicense', label: 'Driving licence' },
];

const METHODS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'Card', label: 'Card' },
  { value: 'MobileMoney', label: 'Mobile money' },
  { value: 'BankTransfer', label: 'Bank transfer' },
];

@Component({
  selector: 'app-check-in',
  imports: [FormsModule, DecimalPipe, RouterLink],
  template: `
    <div class="space-y-4">
      @if (loadError()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-4 text-danger">
          <span>{{ loadError() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      } @else if (loading()) {
        <p class="text-muted">Loading the booking...</p>
      } @else if (result(); as done) {
        <!-- Done -->
        <section class="card max-w-xl space-y-3 p-5" aria-live="polite">
          <h1 class="text-xl font-bold">Checked in</h1>
          <p class="text-[13px] text-muted">{{ done.reservationNo }}</p>
          @for (s of done.stays; track s.id; let i = $index) {
            <div class="flex items-center justify-between gap-3 rounded-md bg-surface-alt p-3">
              <div>
                <b>Room {{ s.roomNo }}</b> <span class="text-[13px] text-muted">{{ s.roomTypeName }}</span>
                <div class="text-[13px] text-muted">ID {{ s.idNumberMasked }}</div>
              </div>
              <div class="text-right text-[13px]">
                <div class="text-muted">Balance due</div>
                <b class="text-base">{{ s.balance - (i === 0 ? depositSaved() : 0) | number: '1.0-2' }} ETB</b>
              </div>
            </div>
          }
          @if (depositSaved() > 0) {
            <p class="text-[13px]">Deposit of {{ depositSaved() | number: '1.0-2' }} ETB taken and added to the bill.</p>
          }
          @if (depositMessage()) {
            <p role="alert" class="rounded-md bg-amber-soft p-2.5 text-[13px] text-amber-ink">
              The guest is checked in, but the deposit was not saved: {{ depositMessage() }} Take the payment from the bill screen.
            </p>
          }
          <div class="flex flex-wrap gap-2">
            <a [routerLink]="['/stays', done.stays[0].id]" class="btn-primary">Open bill</a>
            <a routerLink="/reservations" class="btn-outline">Back to reservations</a>
            <a routerLink="/dashboard" class="btn-outline">Dashboard</a>
          </div>
        </section>
      } @else if (reservation(); as r) {
        @if (r.status !== 'Confirmed') {
          <section class="card max-w-xl space-y-3 p-5">
            <h1 class="text-xl font-bold">{{ r.reservationNo }}</h1>
            <p>This booking is {{ r.status }}, so it cannot be checked in.</p>
            <a routerLink="/reservations" class="btn-outline w-fit">Back to reservations</a>
          </section>
        } @else {
          <div>
            <h1 class="text-xl font-bold">Check in: {{ r.guestName }}</h1>
            <p class="text-[13px] text-muted">{{ r.reservationNo }}, {{ r.checkIn }} to {{ r.checkOut }}, {{ r.nights }} nights</p>
          </div>

          <form class="grid items-start gap-4 lg:grid-cols-[1fr_330px]" (ngSubmit)="submit()">
            <div class="min-w-0 space-y-4">
              <!-- Identity document -->
              <section class="card space-y-3 p-4" aria-label="Identity document">
                <div>
                  <h2 class="font-semibold">Identity document</h2>
                  <p class="text-[13px] text-muted">Required. An expired ID is refused.</p>
                </div>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label for="idType" class="mb-1 block text-xs text-muted">ID type</label>
                    <select id="idType" name="idType" class="field" [(ngModel)]="idForm.idType">
                      @for (t of idTypes; track t.value) {
                        <option [value]="t.value">{{ t.label }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label for="idNumber" class="mb-1 block text-xs text-muted">ID number</label>
                    <input id="idNumber" name="idNumber" class="field" required [(ngModel)]="idForm.idNumber" />
                  </div>
                  <div>
                    <label for="country" class="mb-1 block text-xs text-muted">Issuing country</label>
                    <input id="country" name="country" class="field" required [(ngModel)]="idForm.issuingCountry" />
                  </div>
                  <div>
                    <label for="expiry" class="mb-1 block text-xs text-muted">Expiry date</label>
                    <input id="expiry" name="expiry" type="date" class="field" required [(ngModel)]="idForm.expiryDate" />
                  </div>
                </div>
              </section>

              <!-- Rooms -->
              <section class="card space-y-3 p-4" aria-label="Rooms">
                <div>
                  <h2 class="font-semibold">Room</h2>
                  <p class="text-[13px] text-muted">Left on automatic, the system gives the first clean room of the booked type.</p>
                </div>
                @for (it of r.items; track it.id; let i = $index) {
                  <div class="grid items-center gap-2 sm:grid-cols-[1fr_260px]">
                    <span>{{ r.items.length > 1 ? 'Room ' + (i + 1) + ': ' : '' }}<b>{{ it.roomTypeName }}</b>, {{ it.ratePlanName }}</span>
                    <select class="field" [attr.aria-label]="'Room for ' + it.roomTypeName" [name]="'room' + it.id"
                      [ngModel]="choices()[it.id] ?? null" (ngModelChange)="choose(it.id, $event)">
                      <option [ngValue]="null">Automatic (first clean room)</option>
                      @for (room of roomsFor(it.id, it.roomTypeName); track room.id) {
                        <option [ngValue]="room.id">{{ room.roomNo }} (clean)</option>
                      }
                    </select>
                  </div>
                }
              </section>

              <!-- Deposit -->
              <section class="card space-y-3 p-4" aria-label="Deposit">
                <div>
                  <h2 class="font-semibold">Deposit (optional)</h2>
                  <p class="text-[13px] text-muted">
                    Whatever is paid now is taken off the bill. The rest is paid at check-out.
                    {{ r.items.length > 1 ? 'With several rooms, the deposit goes on the bill of the first room.' : '' }}
                  </p>
                </div>
                <div class="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label for="amount" class="mb-1 block text-xs text-muted">Amount (ETB)</label>
                    <input id="amount" name="amount" type="number" min="0" step="0.01" class="field"
                      [ngModel]="depositAmount()" (ngModelChange)="depositAmount.set($event)" />
                  </div>
                  <div>
                    <label for="method" class="mb-1 block text-xs text-muted">Method</label>
                    <select id="method" name="method" class="field" [(ngModel)]="depositMethod">
                      @for (m of methods; track m.value) {
                        <option [value]="m.value">{{ m.label }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label for="note" class="mb-1 block text-xs text-muted">Note</label>
                    <input id="note" name="note" class="field" [(ngModel)]="depositNote" />
                  </div>
                </div>
                @if (depositProblem()) {
                  <p role="alert" class="text-[13px] font-semibold text-danger">{{ depositProblem() }}</p>
                }
              </section>
            </div>

            <aside class="card space-y-2.5 p-4" aria-label="Summary">
              <h2 class="font-semibold">Summary</h2>
              <div class="flex justify-between text-[13px]"><span class="text-muted">Room and package</span><span>{{ r.totalAmount | number: '1.0-2' }}</span></div>
              <div class="flex justify-between text-[13px]"><span class="text-muted">Deposit today</span><span>-{{ deposit() | number: '1.0-2' }}</span></div>
              <div class="flex items-baseline justify-between border-t border-line pt-2.5">
                <b>Balance after check-in</b><b class="text-xl">{{ r.totalAmount - deposit() | number: '1.0-2' }} ETB</b>
              </div>

              @if (saveError()) {
                <p role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ saveError() }}</p>
              }

              <button type="submit" class="btn-primary h-10 w-full" [disabled]="saving() || depositProblem() !== ''">
                {{ saving() ? 'Checking in...' : 'Check in' }}
              </button>
              <a routerLink="/reservations" class="btn-outline h-10 w-full">Cancel</a>
              <p class="text-[13px] text-muted">Check-in opens the guest's bill and marks the room occupied.</p>
            </aside>
          </form>
        }
      }
    </div>
  `,
})
export class CheckIn {
  private api = inject(ApiClient);
  private route = inject(ActivatedRoute);

  readonly idTypes = ID_TYPES;
  readonly methods = METHODS;
  private id = Number(this.route.snapshot.paramMap.get('id'));

  loading = signal(true);
  loadError = signal('');
  reservation = signal<ReservationDetail | null>(null);
  cleanRooms = signal<Room[]>([]);

  idForm = { idType: 'NationalId', idNumber: '', issuingCountry: 'Ethiopia', expiryDate: '' };
  choices = signal<Record<number, number | null>>({});

  depositAmount = signal<number | string>('');
  depositMethod = 'Cash';
  depositNote = '';

  saving = signal(false);
  saveError = signal('');
  result = signal<CheckInResult | null>(null);
  depositSaved = signal(0);
  depositMessage = signal('');

  deposit = computed(() => {
    const value = Number(this.depositAmount());
    return Number.isFinite(value) && value > 0 ? value : 0;
  });

  // The deposit goes on the first room's bill, and a bill cannot be overpaid
  depositProblem = computed(() => {
    const r = this.reservation();
    const limit = r?.items[0]?.total ?? 0;
    if (this.deposit() > limit) {
      return `The deposit cannot be more than the bill it goes on (${limit}).`;
    }
    if (this.deposit() !== Math.round(this.deposit() * 100) / 100) {
      return 'Amounts can have at most 2 decimal places.';
    }
    return '';
  });

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.loadError.set('');
    forkJoin({
      reservation: this.api.get<ReservationDetail>(`/api/reservations/${this.id}`),
      rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID, status: 'Clean' }),
    }).subscribe({
      next: (data) => {
        this.reservation.set(data.reservation);
        this.cleanRooms.set(data.rooms);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  choose(itemId: number, roomId: number | null) {
    this.choices.update((c) => ({ ...c, [itemId]: roomId }));
  }

  // Clean rooms of the booked type that no other line of this booking has chosen
  roomsFor(itemId: number, roomTypeName: string): Room[] {
    const takenElsewhere = Object.entries(this.choices())
      .filter(([id, roomId]) => Number(id) !== itemId && roomId !== null)
      .map(([, roomId]) => roomId);
    return this.cleanRooms().filter((r) => r.roomTypeName === roomTypeName && !takenElsewhere.includes(r.id));
  }

  submit() {
    if (this.depositProblem()) return;
    this.saving.set(true);
    this.saveError.set('');

    const picked = Object.entries(this.choices())
      .filter(([, roomId]) => roomId !== null)
      .map(([itemId, roomId]) => ({ itemId: Number(itemId), roomId }));

    const body = {
      idType: this.idForm.idType,
      idNumber: this.idForm.idNumber.trim(),
      issuingCountry: this.idForm.issuingCountry.trim(),
      expiryDate: this.idForm.expiryDate,
      ...(picked.length > 0 ? { rooms: picked } : {}),
    };

    this.api.post<CheckInResult>(`/api/reservations/${this.id}/check-in`, body).subscribe({
      next: (res) => {
        const amount = this.deposit();
        if (amount === 0) {
          this.finish(res, 0, '');
          return;
        }
        // The deposit is an ordinary payment on the new bill
        this.api
          .post(`/api/folios/${res.stays[0].folioId}/payments`, {
            amount,
            method: this.depositMethod,
            note: this.depositNote.trim() || 'Deposit at check-in',
          })
          .subscribe({
            next: () => this.finish(res, amount, ''),
            error: (err) => this.finish(res, 0, friendlyMessage(err)),
          });
      },
      error: (err) => {
        this.saveError.set(friendlyMessage(err));
        this.saving.set(false);
      },
    });
  }

  private finish(res: CheckInResult, saved: number, depositError: string) {
    this.depositSaved.set(saved);
    this.depositMessage.set(depositError);
    this.result.set(res);
    this.saving.set(false);
  }
}