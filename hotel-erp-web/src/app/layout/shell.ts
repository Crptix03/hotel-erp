import { Component, ElementRef, HostListener, OnDestroy, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { HOTEL_NAME } from '../core/api.config';
import { AuthService } from '../core/auth.service';
import { NAV, NavItem } from '../core/nav';
import { NotificationBell } from './notification-bell';
import { NotificationsService } from '../core/notifications.service';

const ROLE_LABELS: Record<string, string> = {
  Manager: 'Manager',
  FrontDesk: 'Front Desk',
  Housekeeping: 'Housekeeping',
};

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NotificationBell],
  template: `
    <div class="min-h-screen lg:flex">
      <a href="/" class="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-30 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:font-semibold" (click)="$event.preventDefault(); mainArea.focus()">Skip to content</a>
      <!-- Phones: a green bar with a menu button -->
      <header class="lg:hidden flex h-14 items-center justify-between bg-forest px-4 text-white">
        <span class="font-bold">Gezana Hospitality</span>
        <div class="flex items-center gap-1">
          <app-notification-bell tone="light" />
          <button type="button" (click)="menuOpen.set(!menuOpen())" class="h-11 px-3 font-semibold">
            {{ menuOpen() ? 'Close' : 'Menu' }}
          </button>
        </div>
      </header>

      <nav
        aria-label="Main"
        class="flex-col bg-forest px-2.5 py-4 text-menu lg:flex lg:w-[220px] lg:shrink-0 lg:min-h-screen"
        [class.flex]="menuOpen()"
        [class.hidden]="!menuOpen()"
      >
        <div class="hidden px-3 pb-4 text-base font-bold text-white lg:block">Gezana Hospitality</div>

        @for (group of groups(); track group.name) {
          <div class="px-3 pb-2 pt-7 text-xs font-semibold uppercase tracking-wider text-menu-label">
            {{ group.name }}
          </div>
          @for (item of group.items; track item.path) {
            <a
              [routerLink]="'/' + item.path"
              routerLinkActive="bg-menu-active font-semibold text-white"
              (click)="menuOpen.set(false)"
              class="block rounded-md px-3 py-3 hover:bg-forest-dark"
            >
              {{ item.label }}
            </a>
          }
        }

        <!-- On phones the user details live at the bottom of the menu -->
        <div class="mt-auto border-t border-white/20 px-3 pt-4 text-sm lg:hidden">
          <div class="font-semibold text-white">{{ auth.user()?.name }}</div>
          <div>{{ roleLabel() }}</div>
          <a routerLink="/account" (click)="menuOpen.set(false)" class="mt-2 block py-2 underline">My account</a>
          <button type="button" (click)="auth.logout()" class="block py-2 underline">Sign out</button>
        </div>
      </nav>

      <div class="flex min-w-0 flex-1 flex-col">
        <!-- Desktop top bar -->
        <header class="hidden h-[52px] items-center gap-4 border-b border-line bg-white px-6 lg:flex">
          <span class="text-muted">
            {{ crumb().group }} / <b class="text-ink">{{ crumb().label }}</b>
          </span>

          <input
            #search
            type="search"
            aria-label="Search"
            placeholder="Search guest, room or reservation"
            class="mx-auto h-[34px] w-full max-w-[420px] rounded-md border border-edge bg-surface-alt px-3"
          />

          <span class="text-[13px] text-muted">Ctrl K</span>
          <span class="text-[13px] text-muted">{{ hotel }}</span>
          <app-notification-bell />

          <div class="relative">
            <button
              type="button"
              (click)="userMenu.set(!userMenu())"
              aria-haspopup="menu"
              [attr.aria-expanded]="userMenu()"
              class="h-9 rounded-md px-3 font-semibold hover:bg-page"
            >
              {{ auth.user()?.name }}
              <span class="font-normal text-muted">({{ roleLabel() }})</span>
            </button>

            @if (userMenu()) {
              <div role="menu" class="absolute right-0 top-10 z-20 w-48 rounded-lg border border-line bg-white p-1.5 shadow-md">
                <a routerLink="/account" role="menuitem" (click)="userMenu.set(false)" class="block rounded-md px-2.5 py-2 hover:bg-mint">My account</a>
                <button type="button" role="menuitem" (click)="auth.logout()" class="block w-full rounded-md px-2.5 py-2 text-left hover:bg-mint">Sign out</button>
              </div>
            }
          </div>
        </header>

        <main #mainArea id="main" tabindex="-1" class="flex-1 p-4 outline-none lg:px-6 lg:py-5" [class.pb-20]="auth.hasRole('Housekeeping')">
          <router-outlet />
        </main>
      </div>

            @if (auth.hasRole('Housekeeping')) {
        <nav aria-label="Housekeeping" class="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-white lg:hidden">
          <a routerLink="/tasks" routerLinkActive="bg-mint font-bold" class="flex-1 py-4 text-center text-ink">Home</a>
          <a routerLink="/rooms" routerLinkActive="bg-mint font-bold" class="flex-1 py-4 text-center text-ink">Rooms</a>
          <a routerLink="/requests" routerLinkActive="bg-mint font-bold" class="flex-1 py-4 text-center text-ink">Requests</a>
        </nav>
      }
    </div>
  `,
})
export class Shell implements OnDestroy {
  auth = inject(AuthService);
  private router = inject(Router);
  hotel = HOTEL_NAME;
  private notifications = inject(NotificationsService);

  constructor() {
    this.notifications.start();
  }

  ngOnDestroy() {
    this.notifications.stop();
  }
  menuOpen = signal(false);
  userMenu = signal(false);
  search = viewChild<ElementRef<HTMLInputElement>>('search');

  private url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url)
    ),
    { initialValue: this.router.url }
  );

  visibleNav = computed(() => NAV.filter((item) => this.auth.hasRole(...item.roles)));

  // The menu items, grouped, in the order of the NAV list
  groups = computed(() => {
    const result: { name: string; items: NavItem[] }[] = [];
    for (const item of this.visibleNav()) {
      let group = result.find((g) => g.name === item.group);
      if (!group) {
        group = { name: item.group, items: [] };
        result.push(group);
      }
      group.items.push(item);
    }
    return result;
  });

  // "Daily work / Reservations" in the top bar
  crumb = computed(() => {
    const first = this.url().split('?')[0].split('/')[1];
    if (first === 'account') return { group: 'Account', label: 'My account' };
    if (first === 'console') return { group: 'Daily work', label: 'Front desk console' };
    const item = NAV.find((i) => i.path === first);
    return { group: item?.group ?? '', label: item?.label ?? '' };
  });

  roleLabel = computed(() => ROLE_LABELS[this.auth.role() ?? ''] ?? '');

  @HostListener('window:keydown', ['$event'])
  onKey(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.search()?.nativeElement.focus();
    }
    if (e.key === 'Escape') this.userMenu.set(false);
  }
}