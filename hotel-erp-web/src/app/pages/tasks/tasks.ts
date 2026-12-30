import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { forkJoin, switchMap } from 'rxjs';
import { ApiClient } from '../../core/api-client';
import { PROPERTY_ID } from '../../core/api.config';
import { friendlyMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { GuestRequest, Paged, Room } from '../../core/models';
import { autoRefresh } from '../../core/auto-refresh';

@Component({
  selector: 'app-tasks',
  imports: [DatePipe],
  template: `
    <div class="mx-auto max-w-md space-y-4 lg:max-w-2xl">
      <div>
        <h1 class="text-xl font-bold">Hello, {{ auth.user()?.name }}</h1>
        <p class="text-[13px] text-muted">Housekeeping, {{ today | date: 'd MMMM' }}</p>
      </div>

      @if (error()) {
        <div role="alert" class="flex items-center justify-between gap-3 rounded-lg bg-danger-soft p-3 text-danger">
          <span>{{ error() }}</span>
          <button type="button" (click)="load()" class="font-semibold underline">Reload</button>
        </div>
      }

      @if (loading()) {
        <p class="text-muted">Loading your tasks...</p>
      } @else {
        <div class="card flex">
          <div class="flex-1 border-r border-line px-5 py-2.5 text-xs">
            My requests<b class="block text-xl">{{ myRequests().length }}</b>
          </div>
          <div class="flex-1 px-5 py-2.5 text-xs">
            Rooms to clean<b class="block text-xl">{{ dirtyRooms().length }}</b>
          </div>
        </div>

        <h2 class="pt-2 font-semibold">My requests</h2>
        @for (r of myRequests(); track r.id) {
          <div class="card space-y-2.5 p-3.5">
            <div class="flex items-center justify-between gap-2">
              <b>{{ r.requestType }}, room {{ r.roomNo }}</b>
              <span [class]="r.priority === 'High' || r.priority === 'Urgent' ? 'pill-warn' : 'pill-ok'">{{ r.priority }}</span>
            </div>
            <p class="text-[13px] text-muted">{{ r.description }}</p>
            <button
              type="button"
              class="btn-primary h-12 w-full text-[15px]"
              [disabled]="busy() !== null"
              (click)="markDone(r)"
            >
              {{ busy() === 'req-' + r.id ? 'Saving...' : 'Mark done' }}
            </button>
          </div>
        } @empty {
          <p class="text-[13px] text-muted">Nothing is assigned to you right now.</p>
        }

        <h2 class="pt-2 font-semibold">Rooms to clean</h2>
        @for (room of dirtyRooms(); track room.id) {
          <div class="card flex items-center justify-between gap-3 p-3.5">
            <div>
              <b>Room {{ room.roomNo }}</b>
              <div class="text-[13px] text-muted">{{ room.roomTypeName }}, floor {{ room.floor }}</div>
              <span class="pill-warn">Dirty</span>
              @if (room.neededToday) {
                <span class="pill-warn ml-1.5">Needed today</span>
              }
            </div>
            <button
              type="button"
              class="btn-outline h-12 px-5 text-[15px]"
              [disabled]="busy() !== null"
              (click)="markClean(room)"
            >
              {{ busy() === 'room-' + room.id ? 'Saving...' : 'Mark clean' }}
            </button>
          </div>
        } @empty {
          <p class="text-[13px] text-muted">No rooms to clean.</p>
        }

        <p class="text-[13px] text-muted">
          You can mark a room clean or dirty. To take a room out of service, tell the front desk.
        </p>
      }
    </div>
  `,
})
export class Tasks {
  private api = inject(ApiClient);
  auth = inject(AuthService);

  today = new Date();
  loading = signal(true);
  error = signal('');
  busy = signal<string | null>(null);

  requests = signal<GuestRequest[]>([]);
  dirtyRooms = signal<Room[]>([]);

  // Only the work that is still to do
  myRequests = computed(() =>
    this.requests().filter((r) => r.status === 'Open' || r.status === 'InProgress')
  );

  constructor() {
    this.load();
    autoRefresh(() => {
      if (this.busy() === null) this.load(true);
    }, 20);
  }

  load(silent = false) {
    if (!silent) {
      this.loading.set(true);
      this.error.set('');
    }

    // First who am I, then the requests assigned to me and the dirty rooms
    this.api
      .get<{ id: number }>('/api/users/me')
      .pipe(
        switchMap((me) =>
          forkJoin({
            requests: this.api.get<Paged<GuestRequest>>('/api/guest-requests', {
              propertyId: PROPERTY_ID,
              assignedToId: me.id,
              pageSize: 100,
            }),
            rooms: this.api.get<Room[]>('/api/rooms', { propertyId: PROPERTY_ID, status: 'Dirty' }),
          })
        )
      )
      .subscribe({
        next: (data) => {
          this.requests.set(data.requests.items);
          this.dirtyRooms.set([...data.rooms].sort((a, b) => Number(!!b.neededToday) - Number(!!a.neededToday)));;
          this.loading.set(false);
        },
        error: (err) => {
          if (!silent) this.error.set(friendlyMessage(err));
          this.loading.set(false);
        },
      });
  }

  markDone(request: GuestRequest) {
    this.busy.set('req-' + request.id);
    this.error.set('');
    this.api.post<GuestRequest>(`/api/guest-requests/${request.id}/complete`).subscribe({
      next: () => {
        this.requests.update((list) => list.filter((r) => r.id !== request.id));
        this.busy.set(null);
      },
      error: (err) => {
        this.error.set(friendlyMessage(err));
        this.busy.set(null);
      },
    });
  }

  markClean(room: Room) {
    this.busy.set('room-' + room.id);
    this.error.set('');
    this.api.patch<Room>(`/api/rooms/${room.id}/status`, { status: 'Clean' }).subscribe({
      next: () => {
        this.dirtyRooms.update((list) => list.filter((r) => r.id !== room.id));
        this.busy.set(null);
      },
      error: (err) => {
        this.error.set(friendlyMessage(err));
        this.busy.set(null);
      },
    });
  }
}