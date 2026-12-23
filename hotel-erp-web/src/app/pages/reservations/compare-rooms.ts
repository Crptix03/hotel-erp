import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '../../core/api-client';
import { friendlyMessage } from '../../core/api-error';
import { Amenity, RoomTypeInfo } from '../../core/models';

@Component({
  selector: 'app-compare-rooms',
  imports: [FormsModule],
  template: `
    <section class="card" aria-label="Compare rooms">
      <div class="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div>
          <h2 class="font-semibold">Compare rooms</h2>
          <p class="text-[13px] text-muted">What each room type has, side by side.</p>
        </div>
        <button type="button" class="btn-outline" [attr.aria-expanded]="open()" (click)="toggle()">
          {{ open() ? 'Hide' : 'Show' }}
        </button>
      </div>

      @if (open()) {
        @if (error()) {
          <div role="alert" class="mx-4 mb-3 flex items-center justify-between gap-3 rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">
            <span>{{ error() }}</span>
            <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
          </div>
        } @else if (loading()) {
          <p class="px-4 pb-3 text-[13px] text-muted">Loading the room types...</p>
        } @else {
          <label class="mx-4 mb-3 flex w-fit items-center gap-2 text-[13px]">
            <input type="checkbox" [ngModel]="onlyDifferences()" (ngModelChange)="onlyDifferences.set($event)" />
            Show only the differences
          </label>

          <div class="overflow-x-auto">
            <table class="table-erp">
              <thead>
                <tr>
                  <th></th>
                  @for (t of types(); track t.id) {
                    <th>{{ t.name }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of attributeRows(); track row.label) {
                  <tr>
                    <td class="text-muted">{{ row.label }}</td>
                    @for (v of row.values; track $index) {
                      <td>{{ v }}</td>
                    }
                  </tr>
                }

                @for (group of amenityGroups(); track group.category) {
                  <tr>
                    <td [attr.colspan]="types().length + 1" class="bg-surface-alt text-xs font-semibold uppercase tracking-wide text-muted">
                      {{ group.category }}
                    </td>
                  </tr>
                  @for (a of group.items; track a.name) {
                    <tr>
                      <td>{{ a.name }}</td>
                      @for (has of a.has; track $index) {
                        <td>
                          @if (has) {
                            <span aria-hidden="true" class="font-bold text-forest">&#10003;</span>
                            <span class="sr-only">Included</span>
                          } @else {
                            <span aria-hidden="true" class="text-muted">-</span>
                            <span class="sr-only">Not included</span>
                          }
                        </td>
                      }
                    </tr>
                  }
                } @empty {
                  @if (onlyDifferences()) {
                    <tr><td [attr.colspan]="types().length + 1" class="text-muted">All room types have the same amenities.</td></tr>
                  }
                }
              </tbody>
            </table>
          </div>
        }
      }
    </section>
  `,
})
export class CompareRooms {
  private api = inject(ApiClient);

  open = signal(false);
  loading = signal(false);
  error = signal('');
  onlyDifferences = signal(false);
  types = signal<RoomTypeInfo[]>([]);

  // The size, beds, guests, view and smoking rule of each type, one row for each fact
  attributeRows = computed(() => {
    const t = this.types();
    const rows = [
      { label: 'Price per night (ETB)', values: t.map((x) => x.baseRate.toLocaleString('en-US')) },
      { label: 'Size', values: t.map((x) => `${x.sizeSqm} m2`) },
      { label: 'Beds', values: t.map((x) => `${x.bedCount} ${x.bedType}`) },
      {
        label: 'Guests',
        values: t.map(
          (x) =>
            `${x.maxAdults} adults` +
            (x.maxChildren > 0 ? `, ${x.maxChildren} ${x.maxChildren === 1 ? 'child' : 'children'}` : '')
        ),
      },
      { label: 'View', values: t.map((x) => x.viewType ?? '-') },
      { label: 'Smoking', values: t.map((x) => (x.smokingAllowed ? 'Allowed' : 'Not allowed')) },
    ];
    return rows.filter((r) => !this.onlyDifferences() || new Set(r.values).size > 1);
  });

  // Every amenity any type has, grouped by category, with a yes or no for each type
  amenityGroups = computed(() => {
    const t = this.types();
    const all = new Map<number, Amenity>();
    for (const type of t) for (const a of type.amenities) all.set(a.id, a);

    const groups = new Map<string, { name: string; has: boolean[] }[]>();
    for (const a of [...all.values()].sort((x, y) => x.name.localeCompare(y.name))) {
      const has = t.map((type) => type.amenities.some((m) => m.id === a.id));
      if (this.onlyDifferences() && new Set(has).size === 1) continue;
      groups.set(a.category, [...(groups.get(a.category) ?? []), { name: a.name, has }]);
    }

    return [...groups.entries()]
      .sort((x, y) => x[0].localeCompare(y[0]))
      .map(([category, items]) => ({ category, items }));
  });

  toggle() {
    this.open.update((v) => !v);
    if (this.open() && this.types().length === 0) this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.api.get<RoomTypeInfo[]>('/api/room-types').subscribe({
      next: (list) => {
        this.types.set([...list].sort((a, b) => a.baseRate - b.baseRate));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }
}