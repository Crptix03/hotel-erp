import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { friendlyMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { CheckOutResult, FinalBill, Folio, FolioLine, GuestRequest, Paged } from '../../core/models';

type Panel = 'none' | 'charge' | 'payment' | 'adjustment';

const METHODS = [
  { value: 'Cash', label: 'Cash' },
  { value: 'Card', label: 'Card' },
  { value: 'MobileMoney', label: 'Mobile money' },
  { value: 'BankTransfer', label: 'Bank transfer' },
];

@Component({
  selector: 'app-stay-bill',
  imports: [FormsModule, DecimalPipe, DatePipe, RouterLink],
  template: `
    <div class="space-y-4">
      @if (loadError()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-4 text-danger">
          <span>{{ loadError() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      } @else if (loading()) {
        <p class="text-muted">Loading the bill...</p>
      } @else if (bill(); as b) {
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 class="text-xl font-bold">{{ b.guestName }}, room {{ b.roomNo }}</h1>
            <p class="text-[13px] text-muted">
              {{ b.reservationNo }}, {{ b.roomTypeName }}, {{ b.checkInDate | date: 'd MMM' }} to {{ b.checkOutDate | date: 'd MMM' }}
            </p>
          </div>
          <span [class]="stayStatus() === 'CheckedIn' ? 'pill-ok' : 'pill-neutral'">
            {{ stayStatus() === 'CheckedIn' ? 'Checked in' : 'Checked out' }}
          </span>
        </div>

        @if (result(); as done) {
          <section class="card space-y-2 p-4" aria-live="polite">
            <h2 class="font-semibold">Checked out</h2>
            <p class="text-[13px]">
              Room {{ done.roomNo }} is now dirty and goes to housekeeping.
              The booking is {{ done.reservationStatus === 'CheckedOut' ? 'finished' : 'still open for the other rooms' }}.
            </p>
            <div class="flex gap-2">
              <a routerLink="/stays" class="btn-primary">Back to stays</a>
              <a routerLink="/dashboard" class="btn-outline">Dashboard</a>
            </div>
          </section>
        }

        <div class="grid items-start gap-4 lg:grid-cols-[1fr_330px]">
          <div class="min-w-0 space-y-4">
            <!-- The bill -->
            <section class="card" aria-label="Bill">
              <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div class="flex items-center gap-3"><h2 class="font-semibold">Bill</h2><button type="button" class="text-[13px] font-semibold text-forest underline" (click)="print()">Print</button></div>
                @if (isOpen()) {
                  <div class="flex flex-wrap gap-2">
                    <button type="button" class="btn-outline" (click)="openPanel('charge')">Add charge</button>
                    <button type="button" class="btn-outline" (click)="openPanel('payment')">Take payment</button>
                    @if (auth.hasRole('Manager')) {
                      <button type="button" class="btn-outline" (click)="openPanel('adjustment')">Adjustment</button>
                    }
                  </div>
                }
              </div>

              @if (panel() !== 'none') {
                <div class="mx-4 mb-3 rounded-md bg-surface-alt p-3">
                  @if (panelError()) {
                    <p role="alert" class="mb-2.5 rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ panelError() }}</p>
                  }

                  @if (panel() === 'charge') {
                    <form class="grid gap-3 sm:grid-cols-[1fr_130px_150px_auto]" (ngSubmit)="addCharge()">
                      <div>
                        <label for="cd" class="mb-1 block text-xs text-muted">Description</label>
                        <input id="cd" name="cd" class="field" required [(ngModel)]="chargeForm.description" />
                      </div>
                      <div>
                        <label for="ca" class="mb-1 block text-xs text-muted">Amount (ETB)</label>
                        <input id="ca" name="ca" type="number" min="0.01" step="0.01" class="field" required [(ngModel)]="chargeForm.amount" />
                      </div>
                      <div>
                        <label for="ct" class="mb-1 block text-xs text-muted">Type</label>
                        <select id="ct" name="ct" class="field" [(ngModel)]="chargeForm.type">
                          <option value="ServiceCharge">Service charge</option>
                          <option value="Tax">Tax</option>
                        </select>
                      </div>
                      <div class="flex items-end gap-2">
                        <button type="submit" class="btn-primary" [disabled]="saving()">Add</button>
                        <button type="button" class="btn-outline" (click)="closePanel()">Cancel</button>
                      </div>
                    </form>
                  }

                  @if (panel() === 'payment') {
                    <form class="grid gap-3 sm:grid-cols-[130px_150px_1fr_auto]" (ngSubmit)="takePayment()">
                      <div>
                        <label for="pa" class="mb-1 block text-xs text-muted">Amount (ETB)</label>
                        <input id="pa" name="pa" type="number" min="0.01" step="0.01" class="field" required [(ngModel)]="payForm.amount" />
                      </div>
                      <div>
                        <label for="pm" class="mb-1 block text-xs text-muted">Method</label>
                        <select id="pm" name="pm" class="field" [(ngModel)]="payForm.method">
                          @for (m of methods; track m.value) {
                            <option [value]="m.value">{{ m.label }}</option>
                          }
                        </select>
                      </div>
                      <div>
                        <label for="pn" class="mb-1 block text-xs text-muted">Note</label>
                        <input id="pn" name="pn" class="field" [(ngModel)]="payForm.note" />
                      </div>
                      <div class="flex items-end gap-2">
                        <button type="submit" class="btn-primary" [disabled]="saving()">Save</button>
                        <button type="button" class="btn-outline" (click)="closePanel()">Cancel</button>
                      </div>
                    </form>
                  }

                  @if (panel() === 'adjustment') {
                    <form class="grid gap-3 sm:grid-cols-[150px_1fr_auto]" (ngSubmit)="addAdjustment()">
                      <div>
                        <label for="aa" class="mb-1 block text-xs text-muted">Amount (negative = discount)</label>
                        <input id="aa" name="aa" type="number" step="0.01" class="field" required [(ngModel)]="adjForm.amount" />
                      </div>
                      <div>
                        <label for="ar" class="mb-1 block text-xs text-muted">Reason (required)</label>
                        <input id="ar" name="ar" class="field" required [(ngModel)]="adjForm.reason" />
                      </div>
                      <div class="flex items-end gap-2">
                        <button type="submit" class="btn-primary" [disabled]="saving()">Save</button>
                        <button type="button" class="btn-outline" (click)="closePanel()">Cancel</button>
                      </div>
                    </form>
                  }
                </div>
              }

              <div class="overflow-x-auto">
                <table class="table-erp">
                  <thead>
                    <tr><th>Line</th><th>Posted by</th><th class="text-right">Amount</th></tr>
                  </thead>
                  <tbody>
                    @for (l of b.lines; track l.id) {
                      <tr>
                        <td>{{ l.description }}<div class="text-xs text-muted">{{ lineType(l) }}</div></td>
                        <td class="text-[13px] text-muted">{{ l.postedBy }}</td>
                        <td class="text-right">{{ signed(l) | number: '1.0-2' }}</td>
                      </tr>
                    }
                    <tr class="bg-surface-alt">
                      <td><b>Balance due</b></td><td></td>
                      <td class="text-right"><b>{{ b.balance | number: '1.0-2' }} ETB</b></td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p class="px-4 py-2.5 text-[13px] text-muted">Lines are never edited. A correction is an adjustment made by a manager with a reason.</p>
            </section>

            <!-- Guest requests -->
            <section class="card" aria-label="Guest requests">
              <h2 class="px-4 py-3 font-semibold">Guest requests</h2>
              <table class="table-erp">
                <tbody>
                  @for (q of requests(); track q.id) {
                    <tr>
                      <td>{{ q.requestType }}<div class="text-[13px] text-muted">{{ q.description }}</div></td>
                      <td><span [class]="requestPill(q.status)">{{ q.status === 'InProgress' ? 'In progress' : q.status }}</span></td>
                      <td class="text-right text-[13px]">{{ q.chargePosted ? ((q.charge ?? 0) | number: '1.0-2') + ' ETB charged' : '' }}</td>
                    </tr>
                  } @empty {
                    <tr><td class="text-muted">No requests for this stay.</td></tr>
                  }
                </tbody>
              </table>
            </section>
          </div>

          <!-- Check out -->
          <aside class="card space-y-3 p-4 no-print" aria-label="Check out">
            <h2 class="font-semibold">Check out</h2>
            <div>
              <div class="text-[13px] text-muted">Amount due</div>
              <div class="text-3xl font-bold">{{ b.balance | number: '1.0-2' }} ETB</div>
            </div>

            @if (isOpen()) {
              @if (checkoutError()) {
                <p role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ checkoutError() }}</p>
              }
              @if (b.balance > 0) {
                <div>
                  <label for="com" class="mb-1 block text-xs text-muted">Method</label>
                  <select id="com" class="field" [ngModel]="coMethod()" (ngModelChange)="coMethod.set($event)">
                    @for (m of methods; track m.value) {
                      <option [value]="m.value">{{ m.label }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label for="con" class="mb-1 block text-xs text-muted">Note</label>
                  <input id="con" class="field" [ngModel]="coNote()" (ngModelChange)="coNote.set($event)" />
                </div>
              }
              <button type="button" class="btn-primary h-10 w-full" [disabled]="saving()" (click)="checkOut()">
                {{ saving() ? 'Working...' : (b.balance > 0 ? 'Pay ' + (b.balance | number: '1.0-2') + ' and check out' : 'Check out') }}
              </button>
              <p class="text-[13px] text-muted">
                The guest pays the amount due and the stay closes. The room becomes dirty and goes to housekeeping.
                For a part payment, use Take payment first.
              </p>
            } @else {
              <p class="text-[13px] text-muted">This stay is closed. The bill can no longer be changed.</p>
            }
          </aside>
        </div>
      }
    </div>
  `,
})
export class StayBill {
  private api = inject(ApiClient);
  private route = inject(ActivatedRoute);
  auth = inject(AuthService);

  readonly methods = METHODS;
  private stayId = Number(this.route.snapshot.paramMap.get('id'));

  loading = signal(true);
  loadError = signal('');
  stayStatus = signal('');
  bill = signal<Folio | null>(null);
  requests = signal<GuestRequest[]>([]);

  panel = signal<Panel>('none');
  panelError = signal('');
  saving = signal(false);

  chargeForm: { description: string; amount: number | null; type: string } = { description: '', amount: null, type: 'ServiceCharge' };
  payForm: { amount: number | null; method: string; note: string } = { amount: null, method: 'Cash', note: '' };
  adjForm: { amount: number | null; reason: string } = { amount: null, reason: '' };

  coMethod = signal('Cash');
  coNote = signal('');
  checkoutError = signal('');
  result = signal<CheckOutResult | null>(null);

  isOpen = computed(() => this.stayStatus() === 'CheckedIn' && this.bill()?.status === 'Open');

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.loadError.set('');
    forkJoin({
      final: this.api.get<FinalBill>(`/api/stays/${this.stayId}/final-bill`),
      requests: this.api.get<Paged<GuestRequest>>('/api/guest-requests', { stayId: this.stayId, pageSize: 50 }),
    }).subscribe({
      next: (data) => {
        this.bill.set(data.final.bill);
        this.stayStatus.set(data.final.stayStatus);
        this.requests.set(data.requests.items);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  openPanel(kind: Panel) {
    this.panelError.set('');
    if (kind === 'payment') this.payForm.amount = this.bill()?.balance ?? null;
    this.panel.set(kind);
  }

  closePanel() {
    this.panel.set('none');
    this.panelError.set('');
  }

  addCharge() {
    this.send(`/api/folios/${this.bill()!.id}/charges`, {
      description: this.chargeForm.description.trim(),
      amount: this.chargeForm.amount,
      type: this.chargeForm.type,
    }, () => (this.chargeForm = { description: '', amount: null, type: 'ServiceCharge' }));
  }

  takePayment() {
    this.send(`/api/folios/${this.bill()!.id}/payments`, {
      amount: this.payForm.amount,
      method: this.payForm.method,
      note: this.payForm.note.trim() || null,
    }, () => (this.payForm = { amount: null, method: 'Cash', note: '' }));
  }

  addAdjustment() {
    this.send(`/api/folios/${this.bill()!.id}/adjustments`, {
      reason: this.adjForm.reason.trim(),
      amount: this.adjForm.amount,
    }, () => (this.adjForm = { amount: null, reason: '' }));
  }

  // One place for the three bill actions: each answers with the updated bill
  private send(url: string, body: unknown, reset: () => void) {
    this.saving.set(true);
    this.panelError.set('');
    this.api.post<Folio>(url, body).subscribe({
      next: (folio) => {
        this.bill.set(folio);
        reset();
        this.closePanel();
        this.saving.set(false);
      },
      error: (err) => {
        this.panelError.set(friendlyMessage(err));
        this.saving.set(false);
      },
    });
  }

  checkOut() {
    const b = this.bill();
    if (!b) return;
    this.saving.set(true);
    this.checkoutError.set('');

    // A guest who owes money pays exactly that amount; a guest who owes nothing sends nothing
    const body = b.balance > 0
      ? { amount: b.balance, method: this.coMethod(), note: this.coNote().trim() || null }
      : {};

    this.api.post<CheckOutResult>(`/api/stays/${this.stayId}/check-out`, body).subscribe({
      next: (res) => {
        this.result.set(res);
        this.bill.set(res.receipt);
        this.stayStatus.set('CheckedOut');
        this.saving.set(false);
        this.load(); // the open requests were cancelled by the check-out
      },
      error: (err) => {
        this.checkoutError.set(friendlyMessage(err));
        this.saving.set(false);
      },
    });
  }

  print() {
    window.print();
  }

  // Payments are shown as minus on the bill
  signed(line: FolioLine): number {
    return line.type === 'Payment' ? -line.amount : line.amount;
  }

  lineType(line: FolioLine): string {
    switch (line.type) {
      case 'RoomCharge': return 'Room charge';
      case 'ServiceCharge': return 'Service';
      case 'Tax': return 'Tax';
      case 'Payment': return 'Payment' + (line.paymentMethod ? ', ' + line.paymentMethod : '');
      case 'Adjustment': return 'Adjustment';
      default: return line.type;
    }
  }

  requestPill(status: string): string {
    switch (status) {
      case 'Open': return 'pill-ok';
      case 'InProgress': return 'pill-info';
      case 'Cancelled': return 'pill-danger';
      default: return 'pill-neutral';
    }
  }
}