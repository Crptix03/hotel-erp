import { Injectable, inject, signal } from '@angular/core';
import { Subscription, timer } from 'rxjs';
import { ApiClient } from './api-client';
import { friendlyMessage } from './api-error';
import { AppNotification, Paged } from './models';

type Watching = 'none' | 'unread' | 'all';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private api = inject(ApiClient);
  private poll?: Subscription;

  // What the bell shows
  unread = signal(0);
  items = signal<AppNotification[]>([]);
  loading = signal(false);
  error = signal('');

  // Which list is open right now, so the list refreshes with the number
  private watching: Watching = 'none';

  // Starts when the app shell opens and stops when it closes (sign out)
  start() {
    if (this.poll) return;
    this.poll = timer(0, 30000).subscribe(() => this.refreshCount());
  }

  stop() {
    this.poll?.unsubscribe();
    this.poll = undefined;
    this.watching = 'none';
    this.unread.set(0);
    this.items.set([]);
  }

  refreshCount() {
    if (document.hidden) return; // nobody is looking at the tab
    this.api.get<{ count: number }>('/api/notifications/unread-count').subscribe({
      next: (r) => {
        const changed = r.count !== this.unread();
        this.unread.set(r.count);
        if (changed && this.watching !== 'none') this.load(this.watching === 'unread');
      },
      // A failed check is not worth a message. A 401 already signs the person out.
      error: () => {},
    });
  }

  // The bell tells us which list is open ('none' when it is closed)
  watch(mode: Watching) {
    this.watching = mode;
    if (mode !== 'none') this.load(mode === 'unread');
  }

  load(unreadOnly: boolean) {
    this.loading.set(true);
    this.error.set('');
    this.api
      .get<Paged<AppNotification>>('/api/notifications', { unreadOnly: unreadOnly ? true : undefined, pageSize: 20 })
      .subscribe({
        next: (r) => {
          this.items.set(r.items);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(friendlyMessage(err));
          this.loading.set(false);
        },
      });
  }

  markRead(n: AppNotification) {
    if (n.isRead) return;
    // Update the screen first, then tell the server
    this.items.update((list) => list.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
    this.unread.update((c) => Math.max(0, c - 1));
    this.api.post<AppNotification>(`/api/notifications/${n.id}/read`).subscribe({
      error: () => this.refreshCount(),
    });
  }

  markAllRead() {
    this.api.post<{ updated: number }>('/api/notifications/read-all').subscribe({
      next: () => {
        this.unread.set(0);
        this.items.update((list) => (this.watching === 'unread' ? [] : list.map((x) => ({ ...x, isRead: true }))));
      },
      error: (err) => this.error.set(friendlyMessage(err)),
    });
  }
}