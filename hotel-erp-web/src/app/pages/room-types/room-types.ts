import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { Amenity, Room, RoomTypeInfo } from '../../core/models';

type Mode = 'none' | 'edit' | 'create';

interface Form {
  name: string;
  description: string;
  bedType: string;
  bedCount: number | null;
  sizeSqm: number | null;
  maxAdults: number | null;
  maxChildren: number | null;
  viewType: string;
  smokingAllowed: boolean;
  baseRate: number | null;
}

const EMPTY: Form = {
  name: '', description: '', bedType: 'Double', bedCount: 1, sizeSqm: 20,
  maxAdults: 2, maxChildren: 0, viewType: '', smokingAllowed: false, baseRate: null,
};

@Component({
  selector: 'app-room-types',
  imports: [DecimalPipe, FormsModule],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">Room types and amenities</h1>
          <p class="text-[13px] text-muted">What each kind of room is, what it has and what it costs per night.</p>
        </div>
        <button type="button" class="btn-primary" (click)="startCreate()">New room type</button>
      </div>

      @if (loadError()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
          <span>{{ loadError() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      } @else if (loading()) {
        <p class="text-muted">Loading the room types...</p>
      } @else {
        <div class="grid items-start gap-4 lg:grid-cols-[1fr_430px]">
          <!-- The list -->
          <section class="card min-w-0" aria-label="Room types">
            <div class="overflow-x-auto">
              <table class="table-erp">
                <thead>
                  <tr><th>Type</th><th>Beds</th><th>Guests</th><th>Rooms</th><th class="text-right">Per night</th></tr>
                </thead>
                <tbody>
                  @for (t of types(); track t.id) {
                    <tr [class.bg-mint]="selectedId() === t.id && mode() === 'edit'">
                      <td><button type="button" class="font-semibold hover:underline" (click)="select(t)">{{ t.name }}</button></td>
                      <td>{{ t.bedCount }} {{ t.bedType }}</td>
                      <td>{{ t.maxAdults }} adults{{ t.maxChildren > 0 ? ', ' + t.maxChildren + (t.maxChildren === 1 ? ' child' : ' children') : '' }}</td>
                      <td>{{ roomCount(t.name) }}</td>
                      <td class="text-right">{{ t.baseRate | number: '1.0-2' }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="text-muted">No room types yet.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            <p class="px-4 py-2.5 text-[13px] text-muted">
              Changing a price changes the quotes for new bookings. Bookings already made keep their price.
            </p>
          </section>

          <!-- The form -->
          <aside class="card space-y-3 p-4" aria-label="Room type detail">
            @if (panelError()) {
              <div role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ panelError() }}</div>
            }
            @if (info()) {
              <div role="status" class="rounded-md bg-mint p-2.5 text-[13px] text-forest">{{ info() }}</div>
            }

            @if (mode() === 'none') {
              <p class="text-[13px] text-muted">Select a room type to edit it, or add a new one.</p>
            } @else {
              <form class="space-y-3" (ngSubmit)="save()">
                <div class="flex items-center justify-between">
                  <b class="text-base">{{ mode() === 'create' ? 'New room type' : form.name }}</b>
                  @if (mode() === 'edit') {
                    <span class="pill-ok">{{ roomCount(form.name) }} rooms</span>
                  }
                </div>

                <div class="grid grid-cols-2 gap-2.5">
                  <div class="col-span-2">
                    <label for="rtName" class="mb-1 block text-xs text-muted">Name</label>
                    <input id="rtName" name="rtName" class="field" required [(ngModel)]="form.name" />
                  </div>
                  <div class="col-span-2">
                    <label for="rtDesc" class="mb-1 block text-xs text-muted">Description</label>
                    <textarea id="rtDesc" name="rtDesc" rows="2" maxlength="500" class="field h-auto py-2" [(ngModel)]="form.description"></textarea>
                  </div>
                  <div>
                    <label for="rtBed" class="mb-1 block text-xs text-muted">Bed type</label>
                    <input id="rtBed" name="rtBed" class="field" required [(ngModel)]="form.bedType" />
                  </div>
                  <div>
                    <label for="rtBeds" class="mb-1 block text-xs text-muted">Number of beds</label>
                    <input id="rtBeds" name="rtBeds" type="number" min="1" max="10" class="field" required [(ngModel)]="form.bedCount" />
                  </div>
                  <div>
                    <label for="rtSize" class="mb-1 block text-xs text-muted">Size (m2)</label>
                    <input id="rtSize" name="rtSize" type="number" min="1" class="field" required [(ngModel)]="form.sizeSqm" />
                  </div>
                  <div>
                    <label for="rtView" class="mb-1 block text-xs text-muted">View</label>
                    <input id="rtView" name="rtView" class="field" [(ngModel)]="form.viewType" />
                  </div>
                  <div>
                    <label for="rtAdults" class="mb-1 block text-xs text-muted">Adults</label>
                    <input id="rtAdults" name="rtAdults" type="number" min="1" max="20" class="field" required [(ngModel)]="form.maxAdults" />
                  </div>
                  <div>
                    <label for="rtKids" class="mb-1 block text-xs text-muted">Children</label>
                    <input id="rtKids" name="rtKids" type="number" min="0" max="20" class="field" required [(ngModel)]="form.maxChildren" />
                  </div>
                  <div>
                    <label for="rtRate" class="mb-1 block text-xs text-muted">Price per night (ETB)</label>
                    <input id="rtRate" name="rtRate" type="number" min="0" step="0.01" class="field" required [(ngModel)]="form.baseRate" />
                  </div>
                  <label class="flex items-end gap-2 pb-2 text-[13px]">
                    <input type="checkbox" name="rtSmoke" [(ngModel)]="form.smokingAllowed" /> Smoking allowed
                  </label>
                </div>

                <!-- Amenities -->
                <div class="border-t border-line pt-3">
                  <h2 class="font-semibold">Amenities</h2>
                  <div class="mt-2 space-y-2.5">
                    @for (g of amenityGroups(); track g.category) {
                      <div>
                        <div class="mb-1 text-xs font-semibold text-muted">{{ g.category }}</div>
                        <div class="grid grid-cols-2 gap-x-3.5 gap-y-1.5">
                          @for (a of g.items; track a.id) {
                            <label class="flex items-center gap-2 text-[13px]">
                              <input type="checkbox" [name]="'am' + a.id" [checked]="chosen().includes(a.id)" (change)="toggle(a.id)" />
                              {{ a.name }}
                            </label>
                          }
                        </div>
                      </div>
                    } @empty {
                      <p class="text-[13px] text-muted">No amenities yet. Add the first one below.</p>
                    }
                  </div>

                  <div class="mt-3 grid grid-cols-[1fr_130px_auto] items-end gap-2">
                    <div>
                      <label for="amName" class="mb-1 block text-xs text-muted">New amenity</label>
                      <input id="amName" name="amName" class="field" placeholder="For example Coffee machine" [(ngModel)]="newAmenity.name" />
                    </div>
                    <div>
                      <label for="amCat" class="mb-1 block text-xs text-muted">Category</label>
                      <input id="amCat" name="amCat" class="field" list="categories" placeholder="Room" [(ngModel)]="newAmenity.category" />
                      <datalist id="categories">
                        @for (c of categories(); track c) {
                          <option [value]="c"></option>
                        }
                      </datalist>
                    </div>
                    <button type="button" class="btn-outline h-9" [disabled]="busy() || !newAmenity.name.trim() || !newAmenity.category.trim()" (click)="addAmenity()">Add</button>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <button type="submit" class="btn-primary" [disabled]="busy()">{{ busy() ? 'Saving...' : 'Save' }}</button>
                  <button type="button" class="btn-outline" (click)="cancel()">Cancel</button>

                  @if (mode() === 'edit') {
                    @if (roomCount(form.name) > 0) {
                      <span class="text-[13px] text-muted">{{ roomCount(form.name) }} rooms use this type, so it cannot be deleted.</span>
                    } @else if (!confirmDelete()) {
                      <button type="button" class="btn-outline" (click)="confirmDelete.set(true)">Delete</button>
                    } @else {
                      <span class="text-[13px] text-danger">Delete this room type?</span>
                      <button type="button" class="btn-primary" [disabled]="busy()" (click)="remove()">Yes</button>
                      <button type="button" class="btn-outline" (click)="confirmDelete.set(false)">No</button>
                    }
                  }
                </div>
              </form>
            }
          </aside>
        </div>
      }
    </div>
  `,
})
export class RoomTypesPage {
  private api = inject(ApiClient);

  loading = signal(true);
  loadError = signal('');
  busy = signal(false);
  panelError = signal('');
  info = signal('');

  types = signal<RoomTypeInfo[]>([]);
  amenities = signal<Amenity[]>([]);
  rooms = signal<Room[]>([]);

  mode = signal<Mode>('none');
  selectedId = signal<number | null>(null);
  chosen = signal<number[]>([]);
  confirmDelete = signal(false);
  form: Form = { ...EMPTY };
  newAmenity = { name: '', category: '' };

  categories = computed(() => [...new Set(this.amenities().map((a) => a.category))].sort());

  amenityGroups = computed(() => {
    const groups = new Map<string, Amenity[]>();
    for (const a of [...this.amenities()].sort((x, y) => x.name.localeCompare(y.name))) {
      groups.set(a.category, [...(groups.get(a.category) ?? []), a]);
    }
    return [...groups.entries()]
      .sort((x, y) => x[0].localeCompare(y[0]))
      .map(([category, items]) => ({ category, items }));
  });

  constructor() {
    this.load();
  }

  load(selectId?: number) {
    this.loading.set(true);
    this.loadError.set('');
    forkJoin({
      types: this.api.get<RoomTypeInfo[]>('/api/room-types'),
      amenities: this.api.get<Amenity[]>('/api/amenities'),
      rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID }),
    }).subscribe({
      next: (data) => {
        this.types.set([...data.types].sort((a, b) => a.baseRate - b.baseRate));
        this.amenities.set(data.amenities);
        this.rooms.set(data.rooms);
        this.loading.set(false);
        const again = selectId ? data.types.find((t) => t.id === selectId) : undefined;
        if (again) this.select(again, true);
      },
      error: (err) => {
        this.loadError.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  roomCount(typeName: string): number {
    return this.rooms().filter((r) => r.roomTypeName === typeName).length;
  }

  private clearMessages(keepInfo = false) {
    this.panelError.set('');
    if (!keepInfo) this.info.set('');
    this.confirmDelete.set(false);
  }

  select(t: RoomTypeInfo, keepInfo = false) {
    this.clearMessages(keepInfo);
    this.selectedId.set(t.id);
    this.form = {
      name: t.name,
      description: t.description ?? '',
      bedType: t.bedType,
      bedCount: t.bedCount,
      sizeSqm: t.sizeSqm,
      maxAdults: t.maxAdults,
      maxChildren: t.maxChildren,
      viewType: t.viewType ?? '',
      smokingAllowed: t.smokingAllowed,
      baseRate: t.baseRate,
    };
    this.chosen.set(t.amenities.map((a) => a.id));
    this.mode.set('edit');
  }

  startCreate() {
    this.clearMessages();
    this.selectedId.set(null);
    this.form = { ...EMPTY };
    this.chosen.set([]);
    this.mode.set('create');
  }

  cancel() {
    this.clearMessages();
    this.mode.set('none');
    this.selectedId.set(null);
  }

  toggle(amenityId: number) {
    this.chosen.update((ids) => (ids.includes(amenityId) ? ids.filter((i) => i !== amenityId) : [...ids, amenityId]));
  }

  addAmenity() {
    this.busy.set(true);
    this.panelError.set('');
    this.api
      .post<Amenity>('/api/amenities', { name: this.newAmenity.name.trim(), category: this.newAmenity.category.trim() })
      .subscribe({
        next: (created) => {
          this.amenities.update((list) => [...list, created]);
          this.chosen.update((ids) => [...ids, created.id]); // ticked for this room type right away
          this.newAmenity = { name: '', category: this.newAmenity.category };
          this.busy.set(false);
        },
        error: (err) => this.fail(err),
      });
  }

  save() {
    this.busy.set(true);
    this.panelError.set('');
    this.info.set('');

    const body = {
      name: this.form.name.trim(),
      description: this.form.description.trim() || null,
      bedType: this.form.bedType.trim(),
      bedCount: this.form.bedCount,
      sizeSqm: this.form.sizeSqm,
      maxAdults: this.form.maxAdults,
      maxChildren: this.form.maxChildren,
      viewType: this.form.viewType.trim() || null,
      smokingAllowed: this.form.smokingAllowed,
      baseRate: this.form.baseRate,
      amenityIds: this.chosen(),
    };

    const creating = this.mode() === 'create';
    const request = creating
      ? this.api.post<RoomTypeInfo>('/api/room-types', body)
      : this.api.put<RoomTypeInfo>(`/api/room-types/${this.selectedId()}`, body);

    request.subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.info.set(creating ? 'Room type created.' : 'Saved.');
        this.load(saved.id);
      },
      error: (err) => this.fail(err),
    });
  }

  remove() {
    this.busy.set(true);
    this.panelError.set('');
    this.api.delete<void>(`/api/room-types/${this.selectedId()}`).subscribe({
      next: () => {
        this.busy.set(false);
        this.mode.set('none');
        this.selectedId.set(null);
        this.info.set('Room type deleted.');
        this.load();
      },
      error: (err) => this.fail(err),
    });
  }

  private fail(err: unknown) {
    this.panelError.set(friendlyMessage(err));
    this.busy.set(false);
  }
}