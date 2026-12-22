import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { friendlyMessage } from '../../core/api-error';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <div class="min-h-screen flex bg-cream text-ink font-sans">
      <section class="hidden lg:flex flex-1 flex-col justify-between bg-forest text-cream p-16">
        <div class="flex items-center gap-3">
          <div class="size-9 rounded-lg bg-cream text-forest grid place-items-center font-bold">G</div>
          <span class="text-xl font-semibold">Gezana Hospitality</span>
        </div>
        <div class="max-w-md space-y-5">
          <h1 class="text-4xl font-bold leading-tight">
            Every guest, from the first call to the last bill.
          </h1>
          <div class="h-1 w-12 bg-gold"></div>
          <p class="text-lg">
            Reservations, check-in, billing, guest requests and daily reports, in one calm place
            for the whole team.
          </p>
        </div>
        <p class="text-sm">Hotel management by Gezana Enterprise Technology</p>
      </section>

      <section class="flex-1 flex items-center justify-center p-8">
        <form (ngSubmit)="submit()" class="w-full max-w-sm space-y-5">
          <div>
            <h2 class="text-3xl font-bold">Sign in</h2>
            <p class="text-muted mt-1">Use the account your manager created for you.</p>
          </div>

          @if (sessionEnded()) {
            <div role="status" class="rounded-lg bg-amber-soft p-3 text-sm text-amber-ink">
              Your session ended. Please sign in again.
            </div>
          }

          @if (error()) {
            <div role="alert" class="rounded-lg bg-danger-soft text-danger p-3 text-sm">
              {{ error() }}
            </div>
          }

          <div class="space-y-1.5">
            <label for="email" class="block text-sm font-semibold">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              [(ngModel)]="email"
              required
              autocomplete="username"
              class="h-12 w-full rounded-lg border border-edge bg-white px-3 focus:outline-none focus:ring-2 focus:ring-forest"
            />
          </div>

          <div class="space-y-1.5">
            <label for="password" class="block text-sm font-semibold">Password</label>
            <input
              id="password"
              type="password"
              name="password"
              [(ngModel)]="password"
              required
              autocomplete="current-password"
              class="h-12 w-full rounded-lg border border-edge bg-white px-3 focus:outline-none focus:ring-2 focus:ring-forest"
            />
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="h-12 w-full rounded-lg bg-forest text-cream font-semibold hover:bg-forest-dark disabled:opacity-50"
          >
            {{ loading() ? 'Signing in...' : 'Sign in' }}
          </button>

          <p class="text-sm text-muted">Forgot your password? Ask a manager to set a new one.</p>

          <div class="flex gap-2 flex-wrap pt-2 border-t border-line">
            <span class="text-xs px-2.5 py-1 rounded-full bg-mint text-forest">Manager</span>
            <span class="text-xs px-2.5 py-1 rounded-full bg-mint text-forest">Front Desk</span>
            <span class="text-xs px-2.5 py-1 rounded-full bg-mint text-forest">Housekeeping</span>
          </div>
        </form>
      </section>
    </div>
  `,
})
export class Login {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  error = signal('');
  loading = signal(false);
  sessionEnded = signal(sessionStorage.getItem('sessionEnded') === '1');

  constructor() {
    sessionStorage.removeItem('sessionEnded');
  }

  submit() {
    this.error.set('');
    this.loading.set(true);
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => {
        this.error.set(friendlyMessage(err));
        this.loading.set(false);
      },
    });
  }
}