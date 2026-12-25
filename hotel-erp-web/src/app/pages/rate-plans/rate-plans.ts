import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '../../core/api-client';
import { friendlyMessage } from '../../core/api-error';
import { hotelToday } from '../../core/dates';
import { RatePlan, RateRule } from '../../core/models';

type Mode = 'none' | 'edit' | 'create';

const MEALS = [
  { value: 'None', label: 'No meals' },
  { value: 'Breakfast', label: 'Breakfast' },
  { value: 'HalfBoard', label: 'Breakfast and dinner' },
  { value: 'FullBoard', label: 'All three meals' },
];

const RULE_KINDS = [
  { value: 'LengthOfStay', label: 'Long stay' },
  { value: 'Weekend', label: 'Weekend nights (Friday and Saturday)' },
  { value: 'Seasonal', label: 'A season, with dates' },
];

@Component({
  selector: 'app-rate-plans',
  imports: [DecimalPipe, FormsModule],
  template: `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-xl font-bold">Rate plans and rules</h1>
          <p class="text-[13px] text-muted">The packages a guest can book, and the rules that change the price.</p>
        </div>
        <button type="button" class="btn-primary" (click)="startCreate()">New rate plan</button>
      </div>

      @if (loadError()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
          <span>{{ loadError() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Try again</button>
        </div>
      } @else if (loading()) {
        <p class="text-muted">Loading the rate plans...</p>
      } @else {
        <div class="grid items-start gap-4 lg:grid-cols-[1fr_430px]">
          <!-- The list -->
          <section class="card min-w-0" aria-label="Rate plans">
            <div class="overflow-x-auto">
              <table class="table-erp">
                <thead>
                  <tr><th>Plan</th><th>Meals</th><th class="text-right">Adds per night</th><th>Valid</th><th>Rules</th></tr>
                </thead>
                <tbody>
                  @for (p of plans(); track p.id) {
                    <tr [class.bg-mint]="selectedId() === p.id && mode() === 'edit'">
                      <td><button type="button" class="font-semibold hover:underline" (click)="select(p)">{{ p.name }}</button></td>
                      <td>{{ mealLabel(p.mealPlan) }}</td>
                      <td class="text-right">{{ p.price | number: '1.0-2' }}</td>
                      <td>{{ p.validFrom.slice(0, 4) }} to {{ p.validTo.slice(0, 4) }}</td>
                      <td>{{ p.rules.length }}</td>
                    </tr>
                  } @empty {
                    <tr><td colspan="5" class="text-muted">No rate plans yet.</td></tr>
                  }
                </tbody>
              </table>
            </div>
            <p class="px-4 py-2.5 text-[13px] text-muted">
              The price a guest pays per night is the room type's price plus the plan's, then the rules are applied.
            </p>
          </section>

          <!-- The panel -->
          <aside class="card space-y-3 p-4" aria-label="Rate plan detail">
            @if (panelError()) {
              <div role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ panelError() }}</div>
            }
            @if (info()) {
              <div role="status" class="rounded-md bg-mint p-2.5 text-[13px] text-forest">{{ info() }}</div>
            }

            @if (mode() === 'none') {
              <p class="text-[13px] text-muted">Select a rate plan to edit it, or add a new one.</p>
            } @else {
              <form class="space-y-2.5" (ngSubmit)="savePlan()">
                <b class="text-base">{{ mode() === 'create' ? 'New rate plan' : form.name }}</b>
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label for="rpName" class="mb-1 block text-xs text-muted">Name</label>
                    <input id="rpName" name="rpName" class="field" required [(ngModel)]="form.name" />
                  </div>
                  <div>
                    <label for="rpMeal" class="mb-1 block text-xs text-muted">Meals</label>
                    <select id="rpMeal" name="rpMeal" class="field" [(ngModel)]="form.mealPlan">
                      @for (m of meals; track m.value) {
                        <option [value]="m.value">{{ m.label }}</option>
                      }
                    </select>
                  </div>
                  <div>
                    <label for="rpPrice" class="mb-1 block text-xs text-muted">Adds per night (ETB)</label>
                    <input id="rpPrice" name="rpPrice" type="number" min="0" step="0.01" class="field" required [(ngModel)]="form.price" />
                  </div>
                  <div></div>
                  <div>
                    <label for="rpFrom" class="mb-1 block text-xs text-muted">Valid from</label>
                    <input id="rpFrom" name="rpFrom" type="date" class="field" required [(ngModel)]="form.validFrom" />
                  </div>
                  <div>
                    <label for="rpTo" class="mb-1 block text-xs text-muted">Valid to</label>
                    <input id="rpTo" name="rpTo" type="date" class="field" required [(ngModel)]="form.validTo" />
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <button type="submit" class="btn-primary" [disabled]="busy()">{{ busy() ? 'Saving...' : 'Save plan' }}</button>
                  <button type="button" class="btn-outline" (click)="cancel()">Cancel</button>
                  @if (mode() === 'edit') {
                    @if (!confirmDelete()) {
                      <button type="button" class="btn-outline" (click)="confirmDelete.set(true)">Delete</button>
                    } @else {
                      <span class="text-[13px] text-danger">Delete this plan?</span>
                      <button type="button" class="btn-primary" [disabled]="busy()" (click)="removePlan()">Yes</button>
                      <button type="button" class="btn-outline" (click)="confirmDelete.set(false)">No</button>
                    }
                  }
                </div>
              </form>

              @if (mode() === 'edit' && selected(); as plan) {
                <!-- Rules -->
                <div class="space-y-2.5 border-t border-line pt-3">
                  <h2 class="font-semibold">Price rules</h2>
                  <table class="table-erp">
                    <thead><tr><th>Rule</th><th>When</th><th>Change</th><th></th></tr></thead>
                    <tbody>
                      @for (r of plan.rules; track r.id) {
                        <tr>
                          <td>{{ kindLabel(r.ruleType) }}</td>
                          <td>{{ whenText(r) }}</td>
                          <td>{{ changeText(r) }}</td>
                          <td class="text-right">
                            <button type="button" class="text-[13px] font-semibold text-danger underline" [disabled]="busy()" (click)="removeRule(plan, r)">Delete</button>
                          </td>
                        </tr>
                      } @empty {
                        <tr><td colspan="4" class="text-muted">No rules. Guests pay the plain price.</td></tr>
                      }
                    </tbody>
                  </table>

                  <form class="space-y-2.5 rounded-md bg-surface-alt p-3" (ngSubmit)="addRule(plan)">
                    <b class="text-[13px]">Add a rule</b>
                    <div>
                      <label for="ruKind" class="mb-1 block text-xs text-muted">Kind</label>
                      <select id="ruKind" name="ruKind" class="field" [(ngModel)]="ruleForm.ruleType">
                        @for (k of kinds; track k.value) {
                          <option [value]="k.value">{{ k.label }}</option>
                        }
                      </select>
                    </div>

                    @if (ruleForm.ruleType === 'LengthOfStay') {
                      <div class="grid grid-cols-2 gap-2.5">
                        <div>
                          <label for="ruMin" class="mb-1 block text-xs text-muted">From (nights)</label>
                          <input id="ruMin" name="ruMin" type="number" min="1" max="365" class="field" required [(ngModel)]="ruleForm.minNights" />
                        </div>
                        <div>
                          <label for="ruMax" class="mb-1 block text-xs text-muted">To (nights, optional)</label>
                          <input id="ruMax" name="ruMax" type="number" min="1" max="365" class="field" [(ngModel)]="ruleForm.maxNights" />
                        </div>
                      </div>
                    }

                    @if (ruleForm.ruleType === 'Seasonal') {
                      <div class="grid grid-cols-2 gap-2.5">
                        <div>
                          <label for="ruFrom" class="mb-1 block text-xs text-muted">Season from</label>
                          <input id="ruFrom" name="ruFrom" type="date" class="field" required [(ngModel)]="ruleForm.validFrom" />
                        </div>
                        <div>
                          <label for="ruTo" class="mb-1 block text-xs text-muted">Season to</label>
                          <input id="ruTo" name="ruTo" type="date" class="field" required [(ngModel)]="ruleForm.validTo" />
                        </div>
                      </div>
                    }

                    <div class="grid grid-cols-2 gap-2.5">
                      <div>
                        <label for="ruAdj" class="mb-1 block text-xs text-muted">Change by</label>
                        <select id="ruAdj" name="ruAdj" class="field" [(ngModel)]="ruleForm.adjustmentType">
                          <option value="Percent">A percentage</option>
                          <option value="Fixed">A fixed amount per night</option>
                        </select>
                      </div>
                      <div>
                        <label for="ruVal" class="mb-1 block text-xs text-muted">Value</label>
                        <input id="ruVal" name="ruVal" type="number" step="0.01" class="field" required [(ngModel)]="ruleForm.adjustmentValue" />
                      </div>
                    </div>
                    <p class="text-xs text-muted">A discount is a negative value. A percentage goes from -100 to 1000. To change a rule, delete it and add it again.</p>
                    <button type="submit" class="btn-outline" [disabled]="busy()">Add rule</button>
                  </form>
                </div>
              }
            }
          </aside>
        </div>
      }
    </div>
  `,
})
export class RatePlansPage {
  private api = inject(ApiClient);

  readonly meals = MEALS;
  readonly kinds = RULE_KINDS;

  loading = signal(true);
  loadError = signal('');
  busy = signal(false);
  panelError = signal('');
  info = signal('');

  plans = signal<RatePlan[]>([]);
  mode = signal<Mode>('none');
  selectedId = signal<number | null>(null);
  confirmDelete = signal(false);

  form = this.emptyPlan();
  ruleForm = this.emptyRule();

  selected = computed(() => this.plans().find((p) => p.id === this.selectedId()) ?? null);

  constructor() {
    this.load();
  }

  private emptyPlan() {
    const year = Number(hotelToday().slice(0, 4));
    return { name: '', mealPlan: 'None', price: 0 as number | null, validFrom: `${year}-01-01`, validTo: `${year + 4}-12-31` };
  }

  private emptyRule() {
    return {
      ruleType: 'LengthOfStay',
      minNights: 7 as number | null,
      maxNights: null as number | null,
      adjustmentType: 'Percent',
      adjustmentValue: null as number | null,
      validFrom: '',
      validTo: '',
    };
  }

  load(selectId?: number) {
    this.loading.set(true);
    this.loadError.set('');
    this.api.get<RatePlan[]>('/api/rate-plans').subscribe({
      next: (list) => {
        this.plans.set([...list].sort((a, b) => a.price - b.price || a.name.localeCompare(b.name)));
        this.loading.set(false);
        const again = selectId ? list.find((p) => p.id === selectId) : undefined;
        if (again) this.select(again, true);
      },
      error: (err) => {
        this.loadError.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }

  private clear(keepInfo = false) {
    this.panelError.set('');
    if (!keepInfo) this.info.set('');
    this.confirmDelete.set(false);
  }

  select(p: RatePlan, keepInfo = false) {
    this.clear(keepInfo);
    this.selectedId.set(p.id);
    this.form = { name: p.name, mealPlan: p.mealPlan, price: p.price, validFrom: p.validFrom, validTo: p.validTo };
    this.ruleForm = this.emptyRule();
    this.mode.set('edit');
  }

  startCreate() {
    this.clear();
    this.selectedId.set(null);
    this.form = this.emptyPlan();
    this.mode.set('create');
  }

  cancel() {
    this.clear();
    this.mode.set('none');
    this.selectedId.set(null);
  }

  savePlan() {
    this.busy.set(true);
    this.panelError.set('');
    this.info.set('');

    const body = {
      name: this.form.name.trim(),
      mealPlan: this.form.mealPlan,
      price: this.form.price,
      validFrom: this.form.validFrom,
      validTo: this.form.validTo,
    };
    const creating = this.mode() === 'create';
    const request = creating
      ? this.api.post<RatePlan>('/api/rate-plans', body)
      : this.api.put<RatePlan>(`/api/rate-plans/${this.selectedId()}`, body);

    request.subscribe({
      next: (saved) => {
        this.busy.set(false);
        this.info.set(creating ? 'Rate plan created.' : 'Saved.');
        this.load(saved.id);
      },
      error: (err) => this.fail(err),
    });
  }

  removePlan() {
    this.busy.set(true);
    this.panelError.set('');
    this.api.delete<void>(`/api/rate-plans/${this.selectedId()}`).subscribe({
      next: () => {
        this.busy.set(false);
        this.mode.set('none');
        this.selectedId.set(null);
        this.info.set('Rate plan deleted.');
        this.load();
      },
      error: (err) => this.fail(err),
    });
  }

  addRule(plan: RatePlan) {
    this.busy.set(true);
    this.panelError.set('');
    this.info.set('');

    const f = this.ruleForm;
    const body = {
      ruleType: f.ruleType,
      minNights: f.ruleType === 'LengthOfStay' ? f.minNights : 1,
      maxNights: f.ruleType === 'LengthOfStay' ? f.maxNights || null : null,
      adjustmentType: f.adjustmentType,
      adjustmentValue: f.adjustmentValue,
      validFrom: f.ruleType === 'Seasonal' ? f.validFrom || null : null,
      validTo: f.ruleType === 'Seasonal' ? f.validTo || null : null,
    };

    this.api.post<RateRule>(`/api/rate-plans/${plan.id}/rules`, body).subscribe({
      next: (rule) => {
        this.plans.update((list) => list.map((p) => (p.id === plan.id ? { ...p, rules: [...p.rules, rule] } : p)));
        this.ruleForm = this.emptyRule();
        this.info.set('Rule added. New quotes use it at once.');
        this.busy.set(false);
      },
      error: (err) => this.fail(err),
    });
  }

  removeRule(plan: RatePlan, rule: RateRule) {
    this.busy.set(true);
    this.panelError.set('');
    this.api.delete<void>(`/api/rate-plans/${plan.id}/rules/${rule.id}`).subscribe({
      next: () => {
        this.plans.update((list) =>
          list.map((p) => (p.id === plan.id ? { ...p, rules: p.rules.filter((r) => r.id !== rule.id) } : p))
        );
        this.info.set('Rule deleted.');
        this.busy.set(false);
      },
      error: (err) => this.fail(err),
    });
  }

  private fail(err: unknown) {
    this.panelError.set(friendlyMessage(err));
    this.busy.set(false);
  }

  mealLabel(value: string): string {
    return MEALS.find((m) => m.value === value)?.label ?? value;
  }

  kindLabel(value: string): string {
    switch (value) {
      case 'LengthOfStay': return 'Long stay';
      case 'Weekend': return 'Weekend';
      case 'Seasonal': return 'Season';
      default: return value;
    }
  }

  whenText(r: RateRule): string {
    switch (r.ruleType) {
      case 'LengthOfStay':
        return r.maxNights ? `${r.minNights} to ${r.maxNights} nights` : `${r.minNights} nights or more`;
      case 'Weekend':
        return 'Friday and Saturday nights';
      case 'Seasonal':
        return `${r.validFrom} to ${r.validTo}`;
      default:
        return '';
    }
  }

  changeText(r: RateRule): string {
    const sign = r.adjustmentValue > 0 ? '+' : '';
    return r.adjustmentType === 'Percent'
      ? `${sign}${r.adjustmentValue}%`
      : `${sign}${r.adjustmentValue} ETB per night`;
  }
}