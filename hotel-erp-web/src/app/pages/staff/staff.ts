import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { friendlyMessage } from '../../core/api-error';
import { Paged, User } from '../../core/models';
import { passwordProblem } from '../../core/passwords';

type Mode = 'none' | 'view' | 'create';

const PAGE_SIZE = 15;

const ROLES = [
  { value: 'Manager', label: 'Manager' },
  { value: 'FrontDesk', label: 'Front Desk' },
  { value: 'Housekeeping', label: 'Housekeeping' },
];

@Component({
  selector: 'app-staff',
  imports: [FormsModule],
  template: `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h1 class="text-xl font-bold">Staff</h1>
        <button type="button" class="btn-primary" (click)="startCreate()">New user</button>
      </div>

      <div class="flex flex-wrap items-end gap-2.5">
        <div>
          <label for="q" class="mb-1 block text-xs text-muted">Name or email</label>
          <input id="q" type="search" class="field w-56" placeholder="Search" (input)="search$.next($any($event.target).value)" />
        </div>
        <div>
          <label for="role" class="mb-1 block text-xs text-muted">Role</label>
          <select id="role" class="field w-40" [ngModel]="role()" (ngModelChange)="setRole($event)">
            <option value="">Any role</option>
            @for (r of roles; track r.value) {
              <option [value]="r.value">{{ r.label }}</option>
            }
          </select>
        </div>
        <div>
          <label for="active" class="mb-1 block text-xs text-muted">Status</label>
          <select id="active" class="field w-44" [ngModel]="active()" (ngModelChange)="setActive($event)">
            <option value="">Active and inactive</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>

      <div class="grid items-start gap-4 lg:grid-cols-[1fr_360px]">
        <!-- The list -->
        <section class="card min-w-0" aria-label="Staff list">
          @if (listError()) {
            <div role="alert" class="m-3 flex items-center justify-between gap-3 rounded-md bg-danger-soft p-3 text-danger">
              <span>{{ listError() }}</span>
              <button type="button" (click)="loadList()" class="font-semibold underline">Try again</button>
            </div>
          }
          <div class="overflow-x-auto">
            <table class="table-erp">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr>
              </thead>
              <tbody>
                @for (u of list()?.items ?? []; track u.id) {
                  <tr [class.bg-mint]="detail()?.id === u.id">
                    <td>
                      <button type="button" class="text-left font-semibold hover:underline" (click)="select(u)">{{ u.name }}</button>
                      @if (u.id === meId()) {
                        <span class="ml-1 text-xs text-muted">(you)</span>
                      }
                    </td>
                    <td>{{ u.email }}</td>
                    <td>{{ roleLabel(u.role) }}</td>
                    <td><span [class]="u.isActive ? 'pill-ok' : 'pill-neutral'">{{ u.isActive ? 'Active' : 'Inactive' }}</span></td>
                  </tr>
                } @empty {
                  @if (!loadingList()) {
                    <tr><td colspan="4" class="text-muted">No staff found.</td></tr>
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

        <!-- The panel -->
        <aside class="card space-y-3 p-4" aria-label="Staff detail">
          @if (panelError()) {
            <div role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ panelError() }}</div>
          }
          @if (info()) {
            <div role="status" class="rounded-md bg-mint p-2.5 text-[13px] text-forest">{{ info() }}</div>
          }

          @switch (mode()) {
            @case ('none') {
              <p class="text-[13px] text-muted">Select a person to edit them, or add a new user.</p>
            }

            @case ('create') {
              <form class="space-y-2.5" (ngSubmit)="save()">
                <h2 class="font-semibold">New user</h2>
                <div>
                  <label for="cName" class="mb-1 block text-xs text-muted">Full name</label>
                  <input id="cName" name="cName" class="field" required [(ngModel)]="form.name" />
                </div>
                <div>
                  <label for="cEmail" class="mb-1 block text-xs text-muted">Email</label>
                  <input id="cEmail" name="cEmail" type="email" class="field" required [(ngModel)]="form.email" />
                </div>
                <div>
                  <label for="cRole" class="mb-1 block text-xs text-muted">Role</label>
                  <select id="cRole" name="cRole" class="field" [(ngModel)]="form.role">
                    @for (r of roles; track r.value) {
                      <option [value]="r.value">{{ r.label }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label for="cPass" class="mb-1 block text-xs text-muted">Password</label>
                  <input id="cPass" name="cPass" type="password" class="field" autocomplete="new-password" required [(ngModel)]="form.password" />
                  <p class="mt-1 text-xs text-muted">At least 8 characters, with a letter and a digit.</p>
                  @if (form.password && passwordProblem(form.password)) {
                    <p role="alert" class="mt-1 text-[13px] font-semibold text-danger">{{ passwordProblem(form.password) }}</p>
                  }
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="btn-primary" [disabled]="saving() || !!passwordProblem(form.password)">Create</button>
                  <button type="button" class="btn-outline" (click)="cancelForm()">Cancel</button>
                </div>
              </form>
            }

            @case ('view') {
              @if (detail(); as u) {
                <div class="flex items-center justify-between gap-2">
                  <b class="text-base">{{ u.name }}</b>
                  <span [class]="u.isActive ? 'pill-ok' : 'pill-neutral'">{{ u.isActive ? 'Active' : 'Inactive' }}</span>
                </div>

                <form class="space-y-2.5" (ngSubmit)="save()">
                  <div>
                    <label for="eName" class="mb-1 block text-xs text-muted">Name</label>
                    <input id="eName" name="eName" class="field" required [(ngModel)]="form.name" />
                  </div>
                  <div>
                    <label for="eEmail" class="mb-1 block text-xs text-muted">Email</label>
                    <input id="eEmail" name="eEmail" type="email" class="field" required [(ngModel)]="form.email" />
                  </div>
                  <div>
                    <label for="eRole" class="mb-1 block text-xs text-muted">Role</label>
                    <select id="eRole" name="eRole" class="field" [disabled]="u.id === meId()" [(ngModel)]="form.role">
                      @for (r of roles; track r.value) {
                        <option [value]="r.value">{{ r.label }}</option>
                      }
                    </select>
                  </div>
                  <button type="submit" class="btn-primary" [disabled]="saving()">Save</button>
                </form>

                @if (u.id === meId()) {
                  <p class="text-[13px] text-muted">This is you. You cannot change your own role or deactivate yourself. Ask another manager.</p>
                } @else {
                  <div class="space-y-2.5 border-t border-line pt-3">
                    @if (!showReset()) {
                      <button type="button" class="btn-outline" (click)="showReset.set(true)">Reset password</button>
                    } @else {
                      <form class="space-y-2" (ngSubmit)="resetPassword()">
                        <label for="rPass" class="block text-xs text-muted">New password for {{ u.name }}</label>
                        <input id="rPass" name="rPass" type="password" class="field" autocomplete="new-password" required [(ngModel)]="resetValue" />
                        @if (resetValue && passwordProblem(resetValue)) {
                          <p role="alert" class="text-[13px] font-semibold text-danger">{{ passwordProblem(resetValue) }}</p>
                        }
                        <div class="flex gap-2">
                          <button type="submit" class="btn-primary" [disabled]="saving() || !resetValue || !!passwordProblem(resetValue)">Set password</button>
                          <button type="button" class="btn-outline" (click)="showReset.set(false)">Cancel</button>
                        </div>
                      </form>
                    }

                    @if (u.isActive) {
                      @if (!confirmDeactivate()) {
                        <button type="button" class="btn-outline" (click)="confirmDeactivate.set(true)">Deactivate</button>
                      } @else {
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="text-[13px] text-danger">Deactivate {{ u.name }}?</span>
                          <button type="button" class="btn-primary" [disabled]="saving()" (click)="setActive(false)">Yes</button>
                          <button type="button" class="btn-outline" (click)="confirmDeactivate.set(false)">No</button>
                        </div>
                      }
                    } @else {
                      <button type="button" class="btn-primary" [disabled]="saving()" (click)="setActive(true)">Activate</button>
                    }
                    <p class="text-[13px] text-muted">A deactivated person is signed out at once and cannot sign in.</p>
                  </div>
                }
              }
            }
          }
        </aside>
      </div>
    </div>
  `,
})
export class StaffPage {
  private api = inject(ApiClient);

  readonly roles = ROLES;
  readonly passwordProblem = passwordProblem;
  search$ = new Subject<string>();

  meId = signal<number | null>(null);

  list = signal<Paged<User> | null>(null);
  loadingList = signal(true);
  listError = signal('');
  q = signal('');
  role = signal('');
  active = signal('');
  page = signal(1);

  detail = signal<User | null>(null);
  mode = signal<Mode>('none');
  saving = signal(false);
  panelError = signal('');
  info = signal('');
  showReset = signal(false);
  confirmDeactivate = signal(false);
  resetValue = '';
  form = { name: '', email: '', role: 'FrontDesk', password: '' };

  totalPages = computed(() => Math.max(1, Math.ceil((this.list()?.total ?? 0) / PAGE_SIZE)));
  rangeText = computed(() => {
    const total = this.list()?.total ?? 0;
    if (total === 0) return '0 staff members';
    const first = (this.page() - 1) * PAGE_SIZE + 1;
    const last = Math.min(this.page() * PAGE_SIZE, total);
    return `${first} to ${last} of ${total} staff members`;
  });

  constructor() {
    this.api.get<User>('/api/users/me').subscribe({ next: (me) => this.meId.set(me.id) });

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
      .get<Paged<User>>('/api/users', {
        q: this.q(),
        role: this.role(),
        isActive: this.active(),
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

  setRole(value: string) { this.role.set(value); this.page.set(1); this.loadList(); }
  setActive(value: string): void;
  setActive(active: boolean): void;
  setActive(value: string | boolean) {
    // A string comes from the status filter, a boolean from the Activate and Deactivate buttons
    if (typeof value === 'string') {
      this.active.set(value);
      this.page.set(1);
      this.loadList();
      return;
    }
    this.toggleActive(value);
  }

  goTo(page: number) {
    this.page.set(page);
    this.loadList();
  }

  private resetPanel() {
    this.panelError.set('');
    this.info.set('');
    this.showReset.set(false);
    this.confirmDeactivate.set(false);
    this.resetValue = '';
  }

  select(u: User) {
    this.resetPanel();
    this.detail.set(u);
    this.form = { name: u.name, email: u.email, role: u.role, password: '' };
    this.mode.set('view');
  }

  startCreate() {
    this.resetPanel();
    this.form = { name: '', email: '', role: 'FrontDesk', password: '' };
    this.mode.set('create');
  }

  cancelForm() {
    this.resetPanel();
    this.mode.set(this.detail() ? 'view' : 'none');
  }

  save() {
    this.saving.set(true);
    this.panelError.set('');
    this.info.set('');

    const creating = this.mode() === 'create';
    const request = creating
      ? this.api.post<User>('/api/users', {
          name: this.form.name.trim(),
          email: this.form.email.trim(),
          role: this.form.role,
          password: this.form.password,
        })
      : this.api.put<User>(`/api/users/${this.detail()!.id}`, {
          name: this.form.name.trim(),
          email: this.form.email.trim(),
          role: this.form.role,
        });

    request.subscribe({
      next: (saved) => {
        this.select(saved);
        this.info.set(creating ? 'Account created. Give the person their email and the password you chose.' : 'Saved.');
        this.saving.set(false);
        this.loadList();
      },
      error: (err) => this.fail(err),
    });
  }

  private toggleActive(active: boolean) {
    const u = this.detail();
    if (!u) return;
    this.saving.set(true);
    this.panelError.set('');
    this.api.post<User>(`/api/users/${u.id}/${active ? 'activate' : 'deactivate'}`).subscribe({
      next: (updated) => {
        this.select(updated);
        this.saving.set(false);
        this.loadList();
      },
      error: (err) => this.fail(err),
    });
  }

  resetPassword() {
    const u = this.detail();
    if (!u) return;
    this.saving.set(true);
    this.panelError.set('');
    this.api.post<User>(`/api/users/${u.id}/reset-password`, { newPassword: this.resetValue }).subscribe({
      next: () => {
        this.resetValue = '';
        this.showReset.set(false);
        this.info.set('Password changed. The person must sign in with the new password.');
        this.saving.set(false);
      },
      error: (err) => this.fail(err),
    });
  }

  private fail(err: unknown) {
    this.panelError.set(friendlyMessage(err));
    this.saving.set(false);
  }

  roleLabel(role: string): string {
    return ROLES.find((r) => r.value === role)?.label ?? role;
  }
}