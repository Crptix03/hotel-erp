import { Component, ElementRef, HostListener, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiClient } from '../core/api-client';
import { friendlyMessage } from '../core/api-error';
import { AuthService } from '../core/auth.service';
import { AppNotification } from '../core/models';
import { NotificationsService } from '../core/notifications.service';

@Component({
  selector: 'app-notification-bell',
  template: `
    <div class="relative">
      <button
        type="button"
        (click)="toggle()"
        aria-haspopup="true"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="'Notifications, ' + (service.unread() === 0 ? 'none unread' : service.unread() + ' unread')"
        class="relative flex size-11 items-center justify-center rounded-md lg:size-9"
        [class]="tone() === 'light' ? 'text-white hover:bg-forest-dark' : 'text-ink hover:bg-page'"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        @if (service.unread() > 0) {
          <span aria-hidden="true" class="absolute right-0.5 top-0.5 min-w-[18px] rounded-full bg-danger px-1 text-center text-[11px] font-bold leading-[18px] text-white">
            {{ service.unread() > 99 ? '99+' : service.unread() }}
          </span>
        }
      </button>

      @if (open()) {
        <div
          role="region"
          aria-label="Notifications"
          class="fixed inset-x-2 top-14 z-30 max-h-[75vh] overflow-y-auto rounded-xl border border-edge bg-white text-ink shadow-lg lg:absolute lg:inset-x-auto lg:right-0 lg:top-11 lg:w-[400px]"
        >
          <div class="flex items-center justify-between border-b border-line px-4 py-3">
            <b>Notifications</b>
            <button type="button" class="text-[13px] font-semibold text-forest underline" [disabled]="service.unread() === 0" (click)="service.markAllRead()">
              Mark all as read
            </button>
          </div>

          <div class="flex gap-4 border-b border-line px-4 text-[13px]" role="tablist">
            <button type="button" role="tab" [attr.aria-selected]="tab() === 'unread'" (click)="setTab('unread')"
              class="-mb-px border-b-2 py-2" [class]="tab() === 'unread' ? 'border-forest font-semibold text-forest' : 'border-transparent text-muted'">
              Unread ({{ service.unread() }})
            </button>
            <button type="button" role="tab" [attr.aria-selected]="tab() === 'all'" (click)="setTab('all')"
              class="-mb-px border-b-2 py-2" [class]="tab() === 'all' ? 'border-forest font-semibold text-forest' : 'border-transparent text-muted'">
              All
            </button>
          </div>

          @if (service.error()) {
            <p role="alert" class="m-3 rounded-md bg-danger-soft p-2.5 text-[13px] text-danger">{{ service.error() }}</p>
          }

          <ul>
            @for (n of service.items(); track n.id) {
              <li class="border-b border-line last:border-b-0">
                <button type="button" class="block w-full px-4 py-3 text-left hover:bg-surface-alt" (click)="openItem(n)">
                  <div class="flex items-start gap-2">
                    @if (!n.isRead) {
                      <span class="mt-0.5 shrink-0" [class]="isUrgent(n) ? 'pill-warn' : 'pill-ok'">
                        {{ isUrgent(n) ? 'New, urgent' : 'New' }}
                      </span>
                    }
                    <div class="min-w-0">
                      <div [class]="n.isRead ? 'text-muted' : 'font-semibold'">{{ n.title }}</div>
                      @if (n.detail) {
                        <div class="text-[13px] text-muted">{{ n.detail }}</div>
                      }
                      <div class="text-xs text-muted">{{ timeAgo(n.createdAt) }}</div>
                    </div>
                  </div>
                </button>
              </li>
            } @empty {
              @if (!service.loading()) {
                <li class="px-4 py-6 text-center text-[13px] text-muted">
                  {{ tab() === 'unread' ? 'Nothing new.' : 'No notifications in the last 30 days.' }}
                </li>
              }
            }
          </ul>

          @if (isManager()) {
            <div class="border-t border-line px-4 py-2.5 text-[13px]">
              <button type="button" class="font-semibold text-forest underline" [disabled]="checking()" (click)="runChecks()">
                {{ checking() ? 'Checking...' : 'Run the checks now' }}
              </button>
              @if (checkMessage()) {
                <span class="ml-2 text-muted" role="status">{{ checkMessage() }}</span>
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class NotificationBell {
  readonly service = inject(NotificationsService);
  private router = inject(Router);
  private api = inject(ApiClient);
  private auth = inject(AuthService);
  private host = inject(ElementRef) as ElementRef<HTMLElement>;

  // 'light' is the white bell on the green bar of a phone
  tone = input<'dark' | 'light'>('dark');
  open = signal(false);
  tab = signal<'unread' | 'all'>('unread');

  isManager = computed(() => this.auth.hasRole('Manager'));
  checking = signal(false);
  checkMessage = signal('');

  toggle() {
    const next = !this.open();
    this.open.set(next);
    this.checkMessage.set('');
    this.service.watch(next ? this.tab() : 'none');
  }

  close() {
    this.open.set(false);
    this.service.watch('none');
  }

  setTab(tab: 'unread' | 'all') {
    this.tab.set(tab);
    this.service.watch(tab);
  }

  openItem(n: AppNotification) {
    this.service.markRead(n);
    this.close();
    this.router.navigateByUrl(n.linkPath);
  }

  // These two need someone to act today
  isUrgent(n: AppNotification): boolean {
    return n.kind === 'UrgentRequest' || n.kind === 'NoCleanRoom';
  }

  // The same check the server runs every 15 minutes, started by hand
  runChecks() {
    this.checking.set(true);
    this.checkMessage.set('');
    this.api.post<{ created: number }>('/api/notifications/run-checks').subscribe({
      next: (r) => {
        this.checkMessage.set(r.created === 0 ? 'Nothing new.' : `${r.created} new ${r.created === 1 ? 'alert' : 'alerts'} sent.`);
        this.checking.set(false);
        this.service.refreshCount();
      },
      error: (err) => {
        this.checkMessage.set(friendlyMessage(err));
        this.checking.set(false);
      },
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.open()) this.close();
  }

  timeAgo(iso: string): string {
    // A time without a zone is treated as UTC, like the server writes it
    const time = Date.parse(/(Z|[+-]\d\d:\d\d)$/.test(iso) ? iso : iso + 'Z');
    const seconds = Math.max(0, Math.round((Date.now() - time) / 1000));
    if (seconds < 60) return 'just now';
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    const days = Math.round(hours / 24);
    return days === 1 ? 'yesterday' : `${days} days ago`;
  }
}