import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, switchMap } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { AssignableUser, GuestRequest, Paged, StayListItem } from '../../core/models';
import { autoRefresh } from '../../core/auto-refresh';

type Filter = 'Open' | 'InProgress' | 'Completed' | 'Cancelled' | 'All';

const TYPES = [
  { value: 'Housekeeping', label: 'Housekeeping' },
  { value: 'Maintenance', label: 'Maintenance' },
  { value: 'RoomService', label: 'Room service' },
  { value: 'Laundry', label: 'Laundry' },
  { value: 'Other', label: 'Other' },
];
const PRIORITIES = ['Low', 'Normal', 'High', 'Urgent'];

// Same order as the server: open work first, urgent before normal, oldest first
const STATUS_RANK: Record<string, number> = { Open: 0, InProgress: 1, Completed: 2, Cancelled: 3 };
const PRIORITY_RANK: Record<string, number> = { Urgent: 0, High: 1, Normal: 2, Low: 3 };

@Component({
  selector: 'app-requests',
  imports: [DatePipe, DecimalPipe, FormsModule],
  template: `
    @if (error()) {
      <div role="alert" class="mb-4 flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
        <span>{{ error() }}</span>
        <button type="button" (click)="load()" class="font-semibold underline">Reload</button>
      </div>
    }

    @if (loading()) {
      <p class="text-muted">Loading the requests...</p>
    } @else if (isHousekeeping()) {
      <!-- Housekeeping: my own requests, big buttons -->
      <div class="mx-auto max-w-md space-y-3 lg:max-w-2xl">
        <h1 class="text-xl font-bold">Guest requests</h1>
        <div class="flex gap-2" role="group" aria-label="Show">
          <button type="button" (click)="hkTab.set('todo')" [attr.aria-pressed]="hkTab() === 'todo'"
            class="rounded-full px-4 py-2 text-[13px] font-semibold"
            [class]="hkTab() === 'todo' ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink'">
            To do ({{ todoCount() }})
          </button>
          <button type="button" (click)="hkTab.set('done')" [attr.aria-pressed]="hkTab() === 'done'"
            class="rounded-full px-4 py-2 text-[13px] font-semibold"
            [class]="hkTab() === 'done' ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink'">
            Done ({{ count('Completed') }})
          </button>
        </div>

        @for (r of hkList(); track r.id) {
          <div class="card space-y-2.5 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <b>{{ r.requestType }}, room {{ r.roomNo }}</b>
              <span [class]="priorityPill(r.priority)">{{ r.priority }}</span>
            </div>
            <p class="text-[13px] text-muted">{{ r.description }}</p>
            @if (r.status === 'Completed') {
              <span class="pill-neutral">Done</span>
            } @else {
              <button type="button" class="btn-primary h-12 w-full text-[15px]" [disabled]="busy()" (click)="markDone(r)">
                {{ busy() ? 'Saving...' : 'Mark done' }}
              </button>
            }
          </div>
        } @empty {
          <p class="text-[13px] text-muted">{{ hkTab() === 'todo' ? 'Nothing is assigned to you right now.' : 'Nothing done yet.' }}</p>
        }
      </div>
    } @else {
      <!-- Front desk and manager -->
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h1 class="text-xl font-bold">Guest requests</h1>
          <button type="button" class="btn-primary" (click)="startCreate()">New request</button>
        </div>

        <div class="flex flex-wrap items-end gap-2.5">
          @for (f of chips(); track f.id) {
            <button type="button" (click)="filter.set(f.id)" [attr.aria-pressed]="filter() === f.id"
              class="rounded-full px-3 py-1.5 text-[13px] font-semibold"
              [class]="filter() === f.id ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink hover:bg-line'">
              {{ f.label }} ({{ f.count }})
            </button>
          }
          <div class="ml-2">
            <label for="q" class="mb-1 block text-xs text-muted">Search</label>
            <input id="q" type="search" class="field w-48" placeholder="Room or guest" [ngModel]="q()" (ngModelChange)="q.set($event)" />
          </div>
          <div>
            <label for="tf" class="mb-1 block text-xs text-muted">Type</label>
            <select id="tf" class="field w-40" [ngModel]="typeFilter()" (ngModelChange)="typeFilter.set($event)">
              <option value="">Any type</option>
              @for (t of types; track t.value) {
                <option [value]="t.value">{{ t.label }}</option>
              }
            </select>
          </div>
        </div>

        <div class="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
          <section class="card min-w-0" aria-label="Requests">
            <div class="overflow-x-auto">
              <table class="table-erp">
                <thead>
                  <tr><th>Request</th><th>Room</th><th>Priority</th><th>Status</th><th>Assigned to</th><th class="text-right">Price</th></tr>
                </thead>
                <tbody>
                  @for (r of visible(); track r.id) {
                    <tr [class.bg-mint]="selectedId() === r.id">
                      <td>
                        <button type="button" class="text-left font-semibold hover:underline" (click)="select(r)">{{ r.requestType }}</button>
                        <div class="text-[13px] text-muted">{{ r.description }}</div>
                      </td>
                      <td>{{ r.roomNo }}</td>
                      <td><span [class]="priorityPill(r.priority)">{{ r.priority }}</span></td>
                      <td><span [class]="statusPill(r.status)">{{ statusLabel(r.status) }}</span></td>
                      <td [class.text-muted]="!r.assignedToName">{{ r.assignedToName ?? 'Not assigned' }}</td>
                      <td class="text-right">{{ r.charge ? (r.charge | number: '1.0-2') : '-' }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="6" class="text-muted">No requests here.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            <p class="px-4 py-2.5 text-[13px] text-muted">Open work first, then urgent before high before normal. Showing up to 100 requests.</p>
          </section>

          <aside class="card space-y-3 p-4" aria-label="Request detail">
            @if (panelError()) {
              <div role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ panelError() }}</div>
            }

            @if (mode() === 'create') {
              <form class="space-y-2.5" (ngSubmit)="createRequest()">
                <h2 class="font-semibold">New request</h2>
                <div>
                  <label for="nStay" class="mb-1 block text-xs text-muted">Guest and room</label>
                  <select id="nStay" name="nStay" class="field" required [(ngModel)]="newForm.stayId">
                    <option [ngValue]="null">Choose a guest in the hotel</option>
                    @for (s of stays(); track s.id) {
                      <option [ngValue]="s.id">Room {{ s.roomNo }}, {{ s.guestName }}</option>
                    }
                  </select>
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label for="nType" class="mb-1 block text-xs text-muted">Type</label>
                    <select id="nType" name="nType" class="field" [(ngModel)]="newForm.requestType">
                      @for (t of types; track t.value) {
                        <option [value]="t.value">{{ t.label }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label for="nPri" class="mb-1 block text-xs text-muted">Priority</label>
                    <select id="nPri" name="nPri" class="field" [(ngModel)]="newForm.priority">
                      @for (p of priorities; track p) {
                        <option [value]="p">{{ p }}</option>
                      }
                    </select>
                  </div>
                </div>
                <div>
                  <label for="nDesc" class="mb-1 block text-xs text-muted">What does the guest need?</label>
                  <textarea id="nDesc" name="nDesc" rows="3" maxlength="300" class="field h-auto py-2" required [(ngModel)]="newForm.description"></textarea>
                </div>
                <div>
                  <label for="nPrice" class="mb-1 block text-xs text-muted">Price (optional, ETB)</label>
                  <input id="nPrice" name="nPrice" type="number" min="0" step="0.01" class="field" [(ngModel)]="newForm.charge" />
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="btn-primary" [disabled]="busy() || !newForm.stayId">Save request</button>
                  <button type="button" class="btn-outline" (click)="mode.set('view')">Cancel</button>
                </div>
              </form>
            } @else if (selected(); as r) {
              <div class="flex items-start justify-between gap-2">
                <div>
                  <b class="text-base">{{ r.requestType }}</b>
                  <div class="text-[13px] text-muted">Room {{ r.roomNo }}, {{ r.guestName }}</div>
                </div>
                <span [class]="statusPill(r.status)">{{ statusLabel(r.status) }}</span>
              </div>
              <p class="text-[13px]">{{ r.description }}</p>
              <div class="grid grid-cols-[80px_1fr] gap-1.5 text-[13px]">
                <span class="text-muted">Priority</span><span>{{ r.priority }}</span>
                <span class="text-muted">Price</span><span>{{ r.charge ? (r.charge | number: '1.0-2') + ' ETB' : 'None' }}</span>
                <span class="text-muted">Logged</span><span>{{ r.requestedAt | date: 'd MMM, HH:mm' }}</span>
                <span class="text-muted">Assigned</span><span>{{ r.assignedToName ?? 'Nobody yet' }}</span>
              </div>

              @if (r.status === 'Open' || r.status === 'InProgress') {
                <div class="border-t border-line pt-3">
                  <label for="assignTo" class="mb-1 block text-xs text-muted">Assign to</label>
                  <div class="flex gap-2">
                    <select id="assignTo" class="field" [ngModel]="assignTo()" (ngModelChange)="assignTo.set($event)">
                      <option [ngValue]="null">Choose a person</option>
                      @for (p of people(); track p.id) {
                        <option [ngValue]="p.id">{{ p.name }} ({{ roleLabel(p.role) }})</option>
                      }
                    </select>
                    <button type="button" class="btn-primary" [disabled]="busy() || assignTo() === null" (click)="assign(r)">Assign</button>
                  </div>
                </div>

                <div class="space-y-2 border-t border-line pt-3">
                  <div>
                    <label for="override" class="mb-1 block text-xs text-muted">Price to charge (optional)</label>
                    <input id="override" type="number" min="0" step="0.01" class="field"
                      [placeholder]="r.charge ? 'Leave empty for ' + r.charge : 'Leave empty for no charge'"
                      [ngModel]="chargeOverride()" (ngModelChange)="chargeOverride.set($event)" />
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <button type="button" class="btn-outline" [disabled]="busy()" (click)="complete(r)">Complete</button>
                    @if (!confirmCancel()) {
                      <button type="button" class="btn-outline" (click)="confirmCancel.set(true)">Cancel request</button>
                    } @else {
                      <span class="text-[13px] text-danger">Cancel this request?</span>
                      <button type="button" class="btn-primary" [disabled]="busy()" (click)="cancel(r)">Yes</button>
                      <button type="button" class="btn-outline" (click)="confirmCancel.set(false)">No</button>
                    }
                  </div>
                  <p class="text-[13px] text-muted">Completing a request with a price adds it to the guest's bill.</p>
                </div>
              } @else {
                <p class="border-t border-line pt-3 text-[13px] text-muted">
                  This request is {{ statusLabel(r.status).toLowerCase() }}.
                  {{ r.chargePosted ? 'Its price of ' + (r.charge | number: '1.0-2') + ' ETB was added to the bill.' : '' }}
                </p>
              }
            } @else {
              <p class="text-[13px] text-muted">Select a request to see its details, or add a new one.</p>
            }
          </aside>
        </div>
      </div>
    }
  `,
})
export class RequestsPage {
  private api = inject(ApiClient);
  private auth = inject(AuthService);

  readonly types = TYPES;
  readonly priorities = PRIORITIES;

  isHousekeeping = computed(() => this.auth.hasRole('Housekeeping'));

  loading = signal(true);
  error = signal('');
  busy = signal(false);
  panelError = signal('');

  all = signal<GuestRequest[]>([]);
  people = signal<AssignableUser[]>([]);
  stays = signal<StayListItem[]>([]);

  // desk
  filter = signal<Filter>('Open');
  q = signal('');
  typeFilter = signal('');
  selectedId = signal<number | null>(null);
  mode = signal<'view' | 'create'>('view');
  assignTo = signal<number | null>(null);
  chargeOverride = signal<number | string>('');
  confirmCancel = signal(false);
  newForm: { stayId: number | null; requestType: string; priority: string; description: string; charge: number | null } =
    { stayId: null, requestType: 'Housekeeping', priority: 'Normal', description: '', charge: null };

  // housekeeping
  hkTab = signal<'todo' | 'done'>('todo');

  count(status: string): number {
    return this.all().filter((r) => r.status === status).length;
  }

  todoCount = computed(() => this.count('Open') + this.count('InProgress'));

  chips = computed(() => [
    { id: 'Open' as Filter, label: 'Open', count: this.count('Open') },
    { id: 'InProgress' as Filter, label: 'In progress', count: this.count('InProgress') },
    { id: 'Completed' as Filter, label: 'Completed', count: this.count('Completed') },
    { id: 'Cancelled' as Filter, label: 'Cancelled', count: this.count('Cancelled') },
    { id: 'All' as Filter, label: 'All', count: this.all().length },
  ]);

  visible = computed(() => {
    const text = this.q().trim().toLowerCase();
    return this.all()
      .filter((r) => this.filter() === 'All' || r.status === this.filter())
      .filter((r) => !this.typeFilter() || r.requestType === this.typeFilter())
      .filter((r) => !text || [r.description, r.guestName, r.roomNo, r.requestType].some((v) => v.toLowerCase().includes(text)))
      .sort(
        (a, b) =>
          STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
          PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
          a.requestedAt.localeCompare(b.requestedAt)
      );
  });

  selected = computed(() => this.all().find((r) => r.id === this.selectedId()) ?? null);

  hkList = computed(() =>
    this.all().filter((r) =>
      this.hkTab() === 'todo' ? r.status === 'Open' || r.status === 'InProgress' : r.status === 'Completed'
    )
  );

  constructor() {
    this.load();
    autoRefresh(() => {
      if (!this.busy()) this.load(true);
    }, 20)
  }

  load(silent = false) {
    if (!silent) {
      this.loading.set(true);
      this.error.set('');
    }

    if (this.isHousekeeping()) {
      // Housekeeping sees only what is assigned to them
      this.api
        .get<{ id: number }>('/api/users/me')
        .pipe(
          switchMap((me) =>
            this.api.get<Paged<GuestRequest>>('/api/guest-requests', {
              propertyId: PROPERTY_ID,
              assignedToId: me.id,
              pageSize: 100,
            })
          )
        )
        .subscribe({
          next: (res) => {
            this.all.set(res.items);
            this.loading.set(false);
          },
          error: (err) => this.fail(err),
        });
      return;
    }

    forkJoin({
      requests: this.api.get<Paged<GuestRequest>>('/api/guest-requests', { propertyId: PROPERTY_ID, pageSize: 100 }),
      people: this.api.get<AssignableUser[]>('/api/users/assignable'),
      stays: this.api.get<Paged<StayListItem>>('/api/stays', { propertyId: PROPERTY_ID, status: 'CheckedIn', pageSize: 100 }),
    }).subscribe({
      next: (data) => {
        this.all.set(data.requests.items);
        this.people.set(data.people);
        this.stays.set(data.stays.items);
        this.loading.set(false);
      },
      error: (err) => this.fail(err),
    });
  }

  private fail(err: unknown) {
    this.error.set(friendlyMessage(err));
    this.loading.set(false);
  }

  select(r: GuestRequest) {
    this.selectedId.set(r.id);
    this.mode.set('view');
    this.assignTo.set(r.assignedToId);
    this.chargeOverride.set('');
    this.confirmCancel.set(false);
    this.panelError.set('');
  }

  startCreate() {
    this.panelError.set('');
    this.newForm = { stayId: null, requestType: 'Housekeeping', priority: 'Normal', description: '', charge: null };
    this.mode.set('create');
  }

  createRequest() {
    if (!this.newForm.stayId) return;
    this.busy.set(true);
    this.panelError.set('');
    this.api
      .post<GuestRequest>(`/api/stays/${this.newForm.stayId}/requests`, {
        requestType: this.newForm.requestType,
        description: this.newForm.description.trim(),
        priority: this.newForm.priority,
        charge: this.newForm.charge,
      })
      .subscribe({
        next: (created) => {
          this.all.update((list) => [created, ...list]);
          this.filter.set('Open');
          this.select(created);
          this.busy.set(false);
        },
        error: (err) => this.panelFail(err),
      });
  }

  assign(r: GuestRequest) {
    if (this.assignTo() === null) return;
    this.run(this.api.post<GuestRequest>(`/api/guest-requests/${r.id}/assign`, { userId: this.assignTo() }));
  }

  complete(r: GuestRequest) {
    const price = Number(this.chargeOverride());
    const body = this.chargeOverride() !== '' && Number.isFinite(price) ? { charge: price } : {};
    this.run(this.api.post<GuestRequest>(`/api/guest-requests/${r.id}/complete`, body));
  }

  cancel(r: GuestRequest) {
    this.run(this.api.post<GuestRequest>(`/api/guest-requests/${r.id}/cancel`));
  }

  // Housekeeping: mark my own request done
  markDone(r: GuestRequest) {
    this.run(this.api.post<GuestRequest>(`/api/guest-requests/${r.id}/complete`, {}), true);
  }

  // One place for the four actions: each answers with the updated request
  private run(call: ReturnType<ApiClient['post']> | any, pageLevelError = false) {
    this.busy.set(true);
    this.panelError.set('');
    this.error.set('');
    call.subscribe({
      next: (updated: GuestRequest) => {
        this.all.update((list) => list.map((x) => (x.id === updated.id ? updated : x)));
        this.confirmCancel.set(false);
        this.chargeOverride.set('');
        this.busy.set(false);
      },
      error: (err: unknown) => {
        if (pageLevelError) this.error.set(friendlyMessage(err));
        else this.panelError.set(friendlyMessage(err));
        this.busy.set(false);
      },
    });
  }

  private panelFail(err: unknown) {
    this.panelError.set(friendlyMessage(err));
    this.busy.set(false);
  }

  priorityPill(priority: string): string {
    return priority === 'High' || priority === 'Urgent' ? 'pill-warn' : 'pill-ok';
  }

  statusPill(status: string): string {
    switch (status) {
      case 'Open': return 'pill-ok';
      case 'InProgress': return 'pill-info';
      case 'Cancelled': return 'pill-danger';
      default: return 'pill-neutral';
    }
  }

  statusLabel(status: string): string {
    return status === 'InProgress' ? 'In progress' : status;
  }

  roleLabel(role: string): string {
    return role === 'FrontDesk' ? 'Front Desk' : role;
  }
}