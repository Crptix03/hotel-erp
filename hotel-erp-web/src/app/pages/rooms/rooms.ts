import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { Paged, Room, RoomTypeInfo, StayListItem } from '../../core/models';
import { autoRefresh } from '../../core/auto-refresh';

type Filter = 'All' | 'Occupied' | 'Clean' | 'Dirty' | 'OutOfService';
type FormMode = 'none' | 'create' | 'edit';

@Component({
  selector: 'app-rooms',
  imports: [DatePipe, FormsModule],
  template: `
    @if (error()) {
      <div role="alert" class="mb-4 flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
        <span>{{ error() }}</span>
        <button type="button" (click)="load()" class="font-semibold underline">Reload</button>
      </div>
    }

    @if (loading()) {
      <p class="text-muted">Loading the rooms...</p>
    } @else if (isHousekeeping()) {
      <!-- Housekeeping: a short list with big buttons, made for a phone -->
      <div class="mx-auto max-w-md space-y-3 lg:max-w-2xl">
        <h1 class="text-xl font-bold">Rooms</h1>
        <div class="flex gap-2" role="group" aria-label="Show">
          <button type="button" (click)="hkTab.set('dirty')" [attr.aria-pressed]="hkTab() === 'dirty'"
            class="rounded-full px-4 py-2 text-[13px] font-semibold"
            [class]="hkTab() === 'dirty' ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink'">
            Dirty ({{ count('Dirty') }})
          </button>
          <button type="button" (click)="hkTab.set('all')" [attr.aria-pressed]="hkTab() === 'all'"
            class="rounded-full px-4 py-2 text-[13px] font-semibold"
            [class]="hkTab() === 'all' ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink'">
            All ({{ rooms().length }})
          </button>
        </div>

        @for (r of hkRooms(); track r.id) {
          <div class="card flex items-center justify-between gap-3 p-3.5">
            <div>
              <b class="text-base">Room {{ r.roomNo }}</b>
              <div class="text-[13px] text-muted">{{ r.roomTypeName }}, floor {{ r.floor }}</div>
              <span [class]="roomPill(r.status)">{{ roomLabel(r.status) }}</span>
              @if (r.neededToday) {
                <span class="pill-warn ml-1.5">Needed today</span>
              }
            </div>
            @if (r.status === 'Dirty') {
              <button type="button" class="btn-primary h-12 px-5 text-[15px]" [disabled]="busy() !== null" (click)="setStatus(r, 'Clean')">
                {{ busy() === r.id ? 'Saving...' : 'Mark clean' }}
              </button>
            } @else if (r.status === 'Clean') {
              <button type="button" class="btn-outline h-12 px-5 text-[15px]" [disabled]="busy() !== null" (click)="setStatus(r, 'Dirty')">
                {{ busy() === r.id ? 'Saving...' : 'Mark dirty' }}
              </button>
            }
          </div>
        } @empty {
          <p class="text-[13px] text-muted">No rooms to clean.</p>
        }

        <p class="text-[13px] text-muted">
          You can mark a room clean or dirty. To take a room out of service, tell the front desk.
        </p>
      </div>
    } @else {
      <!-- Front desk and manager: the board -->
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <h1 class="text-xl font-bold">Rooms</h1>
          @if (isManager()) {
            <button type="button" class="btn-primary" (click)="startAdd()">Add room</button>
          } @else {
            <span class="text-[13px] text-muted">{{ rooms().length }} rooms</span>
          }
        </div>

        <div class="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          @for (f of filters(); track f.id) {
            <button type="button" (click)="filter.set(f.id)" [attr.aria-pressed]="filter() === f.id"
              class="rounded-full px-3 py-1.5 text-[13px] font-semibold"
              [class]="filter() === f.id ? 'bg-forest text-white' : 'bg-neutral-soft text-neutral-ink hover:bg-line'">
              {{ f.label }} ({{ f.count }})
            </button>
          }
        </div>

        <div class="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
          <section class="card space-y-4 p-4" aria-label="Rooms by floor">
            @for (floor of byFloor(); track floor.number) {
              <div>
                <div class="mb-1.5 text-[13px] text-muted">Floor {{ floor.number }}</div>
                <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                  @for (r of floor.rooms; track r.id) {
                    <button type="button" (click)="select(r)"
                      class="flex flex-col gap-1 rounded-lg bg-white p-2.5 text-left"
                      [class]="selectedId() === r.id ? 'border-2 border-forest' : 'border border-edge hover:bg-surface-alt'">
                      <span><b>{{ r.roomNo }}</b> <span class="text-[13px] text-muted">{{ r.roomTypeName }}</span></span>
                      <span>
                        <span [class]="roomPill(r.status)">{{ roomLabel(r.status) }}</span>
                        @if (r.neededToday) {
                          <span class="pill-warn ml-1">Needed today</span>
                        }
                      </span>
                      @if (guestByRoom().get(r.roomNo); as guest) {
                        <span class="truncate text-[13px] text-muted">{{ surname(guest.guestName) }}</span>
                      }
                    </button>
                  }
                </div>
              </div>
            } @empty {
              <p class="text-[13px] text-muted">No rooms with this status.</p>
            }
          </section>

          <aside class="card space-y-3 p-4" aria-label="Room detail">
            @if (panelError()) {
              <div role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ panelError() }}</div>
            }
            @if (info()) {
              <div role="status" class="rounded-md bg-mint p-2.5 text-[13px] text-forest">{{ info() }}</div>
            }

            @if (formMode() !== 'none') {
              <!-- Add or edit a room (manager) -->
              <form class="space-y-2.5" (ngSubmit)="saveRoom()">
                <b class="text-base">{{ formMode() === 'create' ? 'Add a room' : 'Edit room ' + (selected()?.roomNo ?? '') }}</b>
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label for="rmNo" class="mb-1 block text-xs text-muted">Room number</label>
                    <input id="rmNo" name="rmNo" class="field" required maxlength="20" [(ngModel)]="form.roomNo" />
                  </div>
                  <div>
                    <label for="rmFloor" class="mb-1 block text-xs text-muted">Floor</label>
                    <input id="rmFloor" name="rmFloor" type="number" min="-5" max="200" class="field" required [(ngModel)]="form.floor" />
                  </div>
                  <div class="col-span-2">
                    <label for="rmType" class="mb-1 block text-xs text-muted">Room type</label>
                    <select id="rmType" name="rmType" class="field" required [(ngModel)]="form.roomTypeId">
                      @for (t of types(); track t.id) {
                        <option [ngValue]="t.id">{{ t.name }}</option>
                      }
                    </select>
                  </div>
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="btn-primary" [disabled]="busy() !== null">Save</button>
                  <button type="button" class="btn-outline" (click)="cancelForm()">Cancel</button>
                </div>
              </form>
            } @else if (selected(); as r) {
              <div class="flex items-center justify-between">
                <b class="text-base">Room {{ r.roomNo }}</b>
                <span [class]="roomPill(r.status)">{{ roomLabel(r.status) }}</span>
              </div>
              <div class="text-[13px] text-muted">{{ r.roomTypeName }}, floor {{ r.floor }}</div>

              @if (r.neededToday) {
                <p class="rounded-md bg-amber-soft p-2.5 text-[13px] text-amber-ink">
                  Needed today: a guest arrives who needs this kind of room, and not enough clean ones are ready.
                </p>
              }

              @if (guestByRoom().get(r.roomNo); as guest) {
                <div class="rounded-md bg-surface-alt p-2.5 text-[13px]">
                  <b>{{ guest.guestName }}</b><br />
                  Leaves {{ guest.checkOutDate | date: 'd MMM' }}
                </div>
              }

              @if (r.status === 'Dirty') {
                <button type="button" class="btn-primary h-10 w-full" [disabled]="busy() !== null" (click)="setStatus(r, 'Clean')">Mark clean</button>
              }
              @if (r.status === 'Clean') {
                <button type="button" class="btn-outline h-10 w-full" [disabled]="busy() !== null" (click)="setStatus(r, 'Dirty')">Mark dirty</button>
              }
              @if (r.status === 'OutOfService') {
                <button type="button" class="btn-primary h-10 w-full" [disabled]="busy() !== null" (click)="setStatus(r, 'Clean')">Back in service</button>
              }
              @if (r.status === 'Clean' || r.status === 'Dirty') {
                <button type="button" class="btn-outline h-10 w-full" [disabled]="busy() !== null" (click)="setStatus(r, 'OutOfService')">Mark out of service</button>
              }
              @if (r.status === 'Occupied') {
                <p class="text-[13px] text-muted">An occupied room cannot be changed by hand. It becomes dirty at check-out.</p>
              }

              @if (isManager()) {
                <div class="space-y-2 border-t border-line pt-3">
                  <button type="button" class="btn-outline w-full" (click)="startEdit(r)">Edit room</button>
                  @if (r.status !== 'Occupied') {
                    @if (!confirmDelete()) {
                      <button type="button" class="btn-outline w-full" (click)="confirmDelete.set(true)">Delete room</button>
                    } @else {
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="text-[13px] text-danger">Delete room {{ r.roomNo }}?</span>
                        <button type="button" class="btn-primary" [disabled]="busy() !== null" (click)="remove(r)">Yes</button>
                        <button type="button" class="btn-outline" (click)="confirmDelete.set(false)">No</button>
                      </div>
                    }
                    <p class="text-xs text-muted">A room that has been used by a booking cannot be deleted. Put it out of service instead.</p>
                  }
                </div>
              }
            } @else {
              <p class="text-[13px] text-muted">Select a room to see its details.</p>
            }
          </aside>
        </div>
      </div>
    }
  `,
})
export class Rooms {
  private api = inject(ApiClient);
  private auth = inject(AuthService);

  isHousekeeping = computed(() => this.auth.hasRole('Housekeeping'));
  isManager = computed(() => this.auth.hasRole('Manager'));

  loading = signal(true);
  error = signal('');
  busy = signal<number | null>(null);
  panelError = signal('');
  info = signal('');

  rooms = signal<Room[]>([]);
  inHouse = signal<StayListItem[]>([]);
  types = signal<RoomTypeInfo[]>([]);
  filter = signal<Filter>('All');
  selectedId = signal<number | null>(null);
  hkTab = signal<'dirty' | 'all'>('dirty');

  formMode = signal<FormMode>('none');
  confirmDelete = signal(false);
  form: { roomNo: string; floor: number | null; roomTypeId: number | null } = { roomNo: '', floor: 1, roomTypeId: null };

  count(status: string): number {
    return this.rooms().filter((r) => r.status === status).length;
  }

  filters = computed(() => [
    { id: 'All' as Filter, label: 'All', count: this.rooms().length },
    { id: 'Occupied' as Filter, label: 'Occupied', count: this.count('Occupied') },
    { id: 'Clean' as Filter, label: 'Clean', count: this.count('Clean') },
    { id: 'Dirty' as Filter, label: 'Dirty', count: this.count('Dirty') },
    { id: 'OutOfService' as Filter, label: 'Out of service', count: this.count('OutOfService') },
  ]);

  visible = computed(() =>
    this.filter() === 'All' ? this.rooms() : this.rooms().filter((r) => r.status === this.filter())
  );

  byFloor = computed(() => {
    const floors = new Map<number, Room[]>();
    for (const r of this.visible()) {
      floors.set(r.floor, [...(floors.get(r.floor) ?? []), r]);
    }
    return [...floors.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([number, rooms]) => ({ number, rooms: rooms.sort((a, b) => a.roomNo.localeCompare(b.roomNo)) }));
  });

  hkRooms = computed(() => {
    const list = this.hkTab() === 'dirty' ? this.rooms().filter((r) => r.status === 'Dirty') : this.rooms();
    // The rooms needed today come first (the sort keeps the room order otherwise)
    return [...list].sort((a, b) => Number(!!b.neededToday) - Number(!!a.neededToday));
  });

  selected = computed(() => this.rooms().find((r) => r.id === this.selectedId()) ?? null);
  guestByRoom = computed(() => new Map(this.inHouse().map((s) => [s.roomNo, s])));

  constructor() {
    this.load();
    // Other people change rooms too (housekeeping, check-in, check-out), so look again every 20 seconds
    autoRefresh(() => {
      if (this.busy() === null) this.load(undefined, true);
    }, 20);
  }

  load(selectId?: number, silent = false) {
    // A silent reload keeps what is on the screen and only swaps in the new data
    if (!silent) {
      this.loading.set(true);
      this.error.set('');
    }

    forkJoin({
      rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID }),
      // Housekeeping may not see guests, so this call is only for the desk
      stays: this.isHousekeeping()
        ? of(null)
        : this.api.get<Paged<StayListItem>>('/api/stays', { propertyId: PROPERTY_ID, status: 'CheckedIn', pageSize: 100 }),
      // The room types are needed only to add or edit a room
      types: this.isManager() ? this.api.get<RoomTypeInfo[]>('/api/room-types') : of([] as RoomTypeInfo[]),
    }).subscribe({
      next: (data) => {
        this.rooms.set(data.rooms);
        this.inHouse.set(data.stays?.items ?? []);
        this.types.set([...data.types].sort((a, b) => a.baseRate - b.baseRate));
        if (selectId) this.selectedId.set(selectId);
        this.loading.set(false);
      },
      error: (err) => {
        if (!silent) this.error.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  private clearMessages(keepInfo = false) {
    this.panelError.set('');
    if (!keepInfo) this.info.set('');
    this.confirmDelete.set(false);
  }

  select(room: Room) {
    this.clearMessages();
    this.formMode.set('none');
    this.selectedId.set(room.id);
  }

  setStatus(room: Room, status: string) {
    this.busy.set(room.id);
    this.error.set('');
    this.panelError.set('');
    this.api.patch<Room>(`/api/rooms/${room.id}/status`, { status }).subscribe({
      next: (updated) => {
        this.rooms.update((list) => list.map((r) => (r.id === updated.id ? updated : r)));
        this.busy.set(null);
      },
      error: (err) => {
        // The desk sees the message beside the room; housekeeping at the top of the list
        if (this.isHousekeeping()) this.error.set(friendlyMessage(err));
        else this.panelError.set(friendlyMessage(err));
        this.busy.set(null);
      },
    });
  }

  // ===== Setup (manager) =====

  startAdd() {
    this.clearMessages();
    this.selectedId.set(null);
    this.form = { roomNo: '', floor: 1, roomTypeId: this.types()[0]?.id ?? null };
    this.formMode.set('create');
  }

  startEdit(room: Room) {
    this.clearMessages();
    this.form = { roomNo: room.roomNo, floor: room.floor, roomTypeId: room.roomTypeId };
    this.formMode.set('edit');
  }

  cancelForm() {
    this.clearMessages();
    this.formMode.set('none');
  }

  saveRoom() {
    this.busy.set(-1);
    this.panelError.set('');
    this.info.set('');

    const body = {
      propertyId: PROPERTY_ID,
      roomTypeId: this.form.roomTypeId,
      roomNo: this.form.roomNo.trim(),
      floor: this.form.floor,
    };
    const creating = this.formMode() === 'create';
    const request = creating
      ? this.api.post<Room>('/api/rooms', body)
      : this.api.put<Room>(`/api/rooms/${this.selectedId()}`, body);

    request.subscribe({
      next: (saved) => {
        this.busy.set(null);
        this.formMode.set('none');
        this.info.set(creating ? 'Room added. It starts clean.' : 'Saved.');
        this.load(saved.id);
      },
      error: (err) => {
        this.panelError.set(friendlyMessage(err));
        this.busy.set(null);
      },
    });
  }

  remove(room: Room) {
    this.busy.set(room.id);
    this.panelError.set('');
    this.api.delete<void>(`/api/rooms/${room.id}`).subscribe({
      next: () => {
        this.rooms.update((list) => list.filter((r) => r.id !== room.id));
        this.selectedId.set(null);
        this.confirmDelete.set(false);
        this.info.set('Room deleted.');
        this.busy.set(null);
      },
      error: (err) => {
        this.panelError.set(friendlyMessage(err));
        this.busy.set(null);
      },
    });
  }

  surname(name: string): string {
    return name.split(' ').pop() ?? name;
  }

  roomLabel(status: string): string {
    return status === 'OutOfService' ? 'Out of service' : status;
  }

  roomPill(status: string): string {
    switch (status) {
      case 'Occupied': return 'pill-ok';
      case 'Dirty': return 'pill-warn';
      default: return 'pill-neutral';
    }
  }
}