import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '../../core/api-client';
import { friendlyMessage } from '../../core/api-error';
import { User } from '../../core/models';
import { passwordProblem } from '../../core/passwords';

@Component({
  selector: 'app-account',
  imports: [FormsModule],
  template: `
    <div class="max-w-xl space-y-4">
      <h1 class="text-xl font-bold">My account</h1>

      @if (loadError()) {
        <div role="alert" class="rounded-lg bg-danger-soft p-3 text-danger">{{ loadError() }}</div>
      } @else if (me(); as u) {
        <section class="card grid grid-cols-[90px_1fr] gap-2 p-4" aria-label="My details">
          <span class="text-muted">Name</span><span>{{ u.name }}</span>
          <span class="text-muted">Email</span><span>{{ u.email }}</span>
          <span class="text-muted">Role</span><span>{{ roleLabel(u.role) }}</span>
        </section>
      }

      <section class="card space-y-3 p-4" aria-label="Change password">
        <h2 class="font-semibold">Change password</h2>

        @if (done()) {
          <p role="status" class="rounded-md bg-mint p-2.5 text-[13px] text-forest">Your password was changed. Use the new one the next time you sign in.</p>
        }
        @if (error()) {
          <p role="alert" class="rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ error() }}</p>
        }

        <form class="space-y-3" (ngSubmit)="submit()">
          <div>
            <label for="current" class="mb-1 block text-xs text-muted">Current password</label>
            <input id="current" name="current" type="password" class="field" autocomplete="current-password" required [(ngModel)]="form.current" />
          </div>
          <div>
            <label for="next" class="mb-1 block text-xs text-muted">New password</label>
            <input id="next" name="next" type="password" class="field" autocomplete="new-password" required [(ngModel)]="form.next" />
          </div>
          <div>
            <label for="repeat" class="mb-1 block text-xs text-muted">Repeat the new password</label>
            <input id="repeat" name="repeat" type="password" class="field" autocomplete="new-password" required [(ngModel)]="form.repeat" />
          </div>
          <p class="text-xs text-muted">At least 8 characters, with a letter and a digit. It must be different from the current one.</p>
          @if (problem()) {
            <p role="alert" class="text-[13px] font-semibold text-danger">{{ problem() }}</p>
          }
          <button type="submit" class="btn-primary" [disabled]="saving() || !ready()">
            {{ saving() ? 'Saving...' : 'Change password' }}
          </button>
        </form>
        <p class="text-[13px] text-muted">Forgot your password? Ask a manager to set a new one.</p>
      </section>
    </div>
  `,
})
export class AccountPage {
  private api = inject(ApiClient);

  me = signal<User | null>(null);
  loadError = signal('');
  saving = signal(false);
  error = signal('');
  done = signal(false);
  form = { current: '', next: '', repeat: '' };

  constructor() {
    this.api.get<User>('/api/users/me').subscribe({
      next: (u) => this.me.set(u),
      error: (err) => this.loadError.set(friendlyMessage(err)),
    });
  }

  problem(): string {
    if (!this.form.next) return '';
    const rule = passwordProblem(this.form.next);
    if (rule) return rule;
    if (this.form.repeat && this.form.repeat !== this.form.next) return 'The two new passwords are not the same.';
    if (this.form.current && this.form.next === this.form.current) return 'The new password must be different from the current one.';
    return '';
  }

  ready(): boolean {
    return !!this.form.current && !!this.form.next && !!this.form.repeat && this.problem() === '';
  }

  submit() {
    if (!this.ready()) return;
    this.saving.set(true);
    this.error.set('');
    this.done.set(false);

    this.api
      .post<User>('/api/users/me/change-password', {
        currentPassword: this.form.current,
        newPassword: this.form.next,
      })
      .subscribe({
        next: () => {
          this.form = { current: '', next: '', repeat: '' };
          this.done.set(true);
          this.saving.set(false);
        },
        error: (err) => {
          this.error.set(friendlyMessage(err));
          this.saving.set(false);
        },
      });
  }

  roleLabel(role: string): string {
    return role === 'FrontDesk' ? 'Front Desk' : role;
  }
}