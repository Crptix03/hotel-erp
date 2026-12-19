import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { friendlyMessage } from '../../core/api-error';
import { Guest, GuestDetail, IdDocument, Paged } from '../../core/models';

type Mode = 'none' | 'view' | 'create' | 'edit';

const PAGE_SIZE = 15;

const ID_TYPES = [
  { value: 'NationalId', label: 'National ID' },
  { value: 'Passport', label: 'Passport' },
  { value: 'DrivingLicense', label: 'Driving licence' },
];

@Component({
  selector: 'app-guests',
  imports: [DatePipe, FormsModule],
  template: `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-bold">Guests</h1>
        <button type="button" class="btn-primary" (click)="startCreate()">New guest</button>
      </div>

      <input
        type="search"
        aria-label="Search guests"
        placeholder="Search name, phone or email"
        class="field max-w-xs"
        (input)="search$.next($any($event.target).value)"
      />

      <div class="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
        <!-- The list -->
        <section class="card min-w-0" aria-label="Guest list">
          @if (listError()) {
            <div role="alert" class="m-3 flex items-center justify-between gap-3 rounded-md bg-danger-soft p-3 text-danger">
              <span>{{ listError() }}</span>
              <button type="button" (click)="loadList()" class="font-semibold underline">Try again</button>
            </div>
          }
          <div class="overflow-x-auto">
            <table class="table-erp">
              <thead>
                <tr><th>Guest</th><th>Phone</th><th>ID on file</th></tr>
              </thead>
              <tbody>
                @for (g of list()?.items ?? []; track g.id) {
                  <tr [class.bg-mint]="detail()?.id === g.id">
                    <td>
                      <button type="button" class="text-left font-semibold hover:underline" (click)="select(g)">{{ g.fullName }}</button>
                      @if (g.email) {
                        <div class="text-[13px] text-muted">{{ g.email }}</div>
                      }
                    </td>
                    <td>{{ g.phone }}</td>
                    <td>
                      @if (g.idDocumentCount > 0) {
                        <span class="pill-ok">{{ g.idDocumentCount }} on file</span>
                      } @else {
                        <span class="pill-warn">None</span>
                      }
                    </td>
                  </tr>
                } @empty {
                  @if (!loadingList()) {
                    <tr><td colspan="3" class="text-muted">No guests found.</td></tr>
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
        <aside class="card space-y-3 p-4" aria-label="Guest detail">
          @if (panelError()) {
            <div role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ panelError() }}</div>
          }

          @switch (mode()) {
            @case ('none') {
              <p class="text-[13px] text-muted">Select a guest to see their details, or add a new guest.</p>
            }

            @case ('view') {
              @if (detail(); as g) {
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <b class="text-base">{{ g.fullName }}</b>
                    <div class="text-[13px] text-muted">{{ g.phone }}{{ g.email ? ', ' + g.email : '' }}</div>
                  </div>
                  <button type="button" class="btn-outline" (click)="startEdit()">Edit</button>
                </div>

                <div class="border-t border-line pt-3">
                  <h2 class="font-semibold">ID documents</h2>

                  @for (d of g.idDocuments; track d.id) {
                    <div class="mt-2.5 flex items-start justify-between gap-2">
                      <div class="text-[13px]">
                        {{ idTypeLabel(d.idType) }}, {{ d.issuingCountry }}<br />
                        <span class="text-muted">
                          {{ d.idNumberMasked }}{{ d.expiryDate ? ', expires ' : '' }}{{ d.expiryDate ? (d.expiryDate | date: 'd MMM y') : '' }}
                        </span>
                      </div>
                      <div class="flex flex-col items-end gap-1.5">
                        @if (d.isVerified) {
                          <span class="pill-ok">Verified</span>
                          <span class="text-xs text-muted">{{ d.verifiedByName }}</span>
                        } @else if (d.isExpired) {
                          <span class="pill-danger">Expired</span>
                        } @else {
                          <span class="pill-warn">Not verified</span>
                          <button type="button" class="btn-outline" [disabled]="saving()" (click)="verify(d)">Verify</button>
                        }
                      </div>
                    </div>
                  } @empty {
                    <p class="mt-2 text-[13px] text-muted">No ID documents yet.</p>
                  }

                  @if (!showIdForm()) {
                    <button type="button" class="btn-outline mt-3" (click)="showIdForm.set(true)">Add ID</button>
                  } @else {
                    <form class="mt-3 space-y-2.5 rounded-md bg-surface-alt p-3" (ngSubmit)="addId()">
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
                        <input id="expiry" name="expiry" type="date" class="field" [(ngModel)]="idForm.expiryDate" />
                      </div>
                      <p class="text-xs text-muted">After saving, the number is shown masked.</p>
                      <div class="flex gap-2">
                        <button type="submit" class="btn-primary" [disabled]="saving()">Save ID</button>
                        <button type="button" class="btn-outline" (click)="showIdForm.set(false)">Cancel</button>
                      </div>
                    </form>
                  }
                </div>
                <p class="border-t border-line pt-3 text-xs text-muted">The stays of this guest appear here when the Reservations screen is built.</p>
              }
            }

            @default {
              <!-- create or edit -->
              <form class="space-y-2.5" (ngSubmit)="saveGuest()">
                <h2 class="font-semibold">{{ mode() === 'create' ? 'New guest' : 'Edit guest' }}</h2>
                <div>
                  <label for="fullName" class="mb-1 block text-xs text-muted">Full name</label>
                  <input id="fullName" name="fullName" class="field" required [(ngModel)]="guestForm.fullName" />
                </div>
                <div>
                  <label for="phone" class="mb-1 block text-xs text-muted">Phone</label>
                  <input id="phone" name="phone" class="field" required [(ngModel)]="guestForm.phone" />
                </div>
                <div>
                  <label for="email" class="mb-1 block text-xs text-muted">Email (optional)</label>
                  <input id="email" name="email" type="email" class="field" [(ngModel)]="guestForm.email" />
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="btn-primary" [disabled]="saving()">{{ saving() ? 'Saving...' : 'Save' }}</button>
                  <button type="button" class="btn-outline" (click)="cancelForm()">Cancel</button>
                </div>
              </form>
            }
          }
        </aside>
      </div>
    </div>
  `,
})
export class Guests {
  private api = inject(ApiClient);

  readonly idTypes = ID_TYPES;
  search$ = new Subject<string>();

  list = signal<Paged<Guest> | null>(null);
  loadingList = signal(true);
  listError = signal('');
  q = signal('');
  page = signal(1);

  detail = signal<GuestDetail | null>(null);
  mode = signal<Mode>('none');
  saving = signal(false);
  panelError = signal('');
  showIdForm = signal(false);

  guestForm = { fullName: '', phone: '', email: '' };
  idForm = { idType: 'NationalId', idNumber: '', issuingCountry: 'Ethiopia', expiryDate: '' };

  totalPages = computed(() => Math.max(1, Math.ceil((this.list()?.total ?? 0) / PAGE_SIZE)));
  rangeText = computed(() => {
    const total = this.list()?.total ?? 0;
    if (total === 0) return '0 guests';
    const from = (this.page() - 1) * PAGE_SIZE + 1;
    const to = Math.min(this.page() * PAGE_SIZE, total);
    return `${from} to ${to} of ${total} guests`;
  });

  constructor() {
    // Search as you type, after a short pause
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
      .get<Paged<Guest>>('/api/guests', { q: this.q(), page: this.page(), pageSize: PAGE_SIZE })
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

  goTo(page: number) {
    this.page.set(page);
    this.loadList();
  }

  select(guest: Guest) {
    this.panelError.set('');
    this.showIdForm.set(false);
    this.api.get<GuestDetail>(`/api/guests/${guest.id}`).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        this.mode.set('view');
      },
      error: (err) => this.panelError.set(friendlyMessage(err)),
    });
  }

  startCreate() {
    this.panelError.set('');
    this.guestForm = { fullName: '', phone: '', email: '' };
    this.detail.set(null);
    this.mode.set('create');
  }

  startEdit() {
    const g = this.detail();
    if (!g) return;
    this.panelError.set('');
    this.guestForm = { fullName: g.fullName, phone: g.phone, email: g.email ?? '' };
    this.mode.set('edit');
  }

  cancelForm() {
    this.panelError.set('');
    this.mode.set(this.detail() ? 'view' : 'none');
  }

  saveGuest() {
    this.saving.set(true);
    this.panelError.set('');

    const body = {
      fullName: this.guestForm.fullName.trim(),
      phone: this.guestForm.phone.trim(),
      email: this.guestForm.email.trim() || null,
    };

    const request =
      this.mode() === 'create'
        ? this.api.post<GuestDetail>('/api/guests', body)
        : this.api.put<GuestDetail>(`/api/guests/${this.detail()!.id}`, body);

    request.subscribe({
      next: (saved) => {
        this.detail.set(saved);
        this.mode.set('view');
        this.saving.set(false);
        this.loadList();
      },
      error: (err) => {
        this.panelError.set(friendlyMessage(err));
        this.saving.set(false);
      },
    });
  }

  addId() {
    const g = this.detail();
    if (!g) return;
    this.saving.set(true);
    this.panelError.set('');

    this.api
      .post<IdDocument>(`/api/guests/${g.id}/id-documents`, {
        idType: this.idForm.idType,
        idNumber: this.idForm.idNumber.trim(),
        issuingCountry: this.idForm.issuingCountry.trim(),
        expiryDate: this.idForm.expiryDate || null,
      })
      .subscribe({
        next: (doc) => {
          this.detail.update((d) => (d ? { ...d, idDocuments: [...d.idDocuments, doc] } : d));
          this.idForm = { idType: 'NationalId', idNumber: '', issuingCountry: 'Ethiopia', expiryDate: '' };
          this.showIdForm.set(false);
          this.saving.set(false);
          this.loadList();
        },
        error: (err) => {
          this.panelError.set(friendlyMessage(err));
          this.saving.set(false);
        },
      });
  }

  verify(doc: IdDocument) {
    const g = this.detail();
    if (!g) return;
    this.saving.set(true);
    this.panelError.set('');

    this.api.post<IdDocument>(`/api/guests/${g.id}/id-documents/${doc.id}/verify`).subscribe({
      next: (updated) => {
        this.detail.update((d) =>
          d ? { ...d, idDocuments: d.idDocuments.map((x) => (x.id === updated.id ? updated : x)) } : d
        );
        this.saving.set(false);
      },
      error: (err) => {
        this.panelError.set(friendlyMessage(err));
        this.saving.set(false);
      },
    });
  }

  idTypeLabel(value: string): string {
    return ID_TYPES.find((t) => t.value === value)?.label ?? value;
  }
}