import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { Store } from '@ngrx/store';
import { AsyncPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BehaviorSubject, EMPTY, Subject, catchError, distinctUntilChanged, exhaustMap, filter, finalize, merge, switchMap, take, tap, withLatestFrom } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PickerComponent } from '@ctrl/ngx-emoji-mart';
import { ChatService } from '../chat.service';
import { ChatMessage } from '../chat.models';
import { selectCurrentUserId } from '../../auth/store/auth.selectors';
import { selectSelectedTripId } from '../../trips/store/trips.selectors';
import { Sidebar } from '../../trips/components/sidebar/sidebar';
import { MessageItem } from '../message-item/message-item';
import { NotificationsActions } from '../store/chat.actions';
import { selectRoomSession } from '../../shared/realtime/realtime.selectors';
import { SocketService } from '../../shared/realtime/socket.service';

@Component({
  imports: [AsyncPipe, FormsModule, PickerComponent, Sidebar, DatePipe, MessageItem],
  selector: 'app-chat-tab',
  templateUrl: './chat-tab.html',
})
export class ChatTab implements OnInit {
  private store = inject(Store);
  private destroyRef = inject(DestroyRef);
  private api = inject(ChatService);
  private socket = inject(SocketService);

  currentUserId$ = this.store.select(selectCurrentUserId);
  tripId$ = this.store.select(selectSelectedTripId).pipe(
    filter((id): id is number => id != null),
    distinctUntilChanged()
  );

  readonly error = signal<string | null>(null);

  private readonly list$ = new BehaviorSubject<ChatMessage[]>([]);
  readonly messages$ = this.list$.asObservable();

  private nextCursor: number | null = null;
  private readonly loadOlder$ = new Subject<void>();

  draft = signal('');
  showEmojiPicker = signal(false);
  editing: ChatMessage | null = null;

  ngOnInit(): void {
    this.tripId$
      .pipe(
        tap(() => {
          this.nextCursor = null;
          this.list$.next([]);
          this.error.set(null);
          this.cancelEdit();
        }),
        switchMap((tripId) => {
          this.store.dispatch(NotificationsActions.chatOpened({ tripId }));

          return this.store.select(selectRoomSession).pipe(
            filter((session) => session?.tripId === tripId),
            switchMap(() =>
              this.api.getMessages(tripId).pipe(
                catchError(() => {
                  this.error.set('Could not load messages');
                  return EMPTY;
                }),
              ),
            ),
            finalize(() => this.store.dispatch(NotificationsActions.chatClosed({ tripId }))),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.error.set(null);
        this.list$.next(page.data);
        this.nextCursor = page.nextCursor;

        const last = page.data.at(-1);
        if (last) this.markRead(last.tripId, last.id);
      });

    this.tripId$
      .pipe(
        switchMap((tripId) =>
          this.loadOlder$.pipe(
            filter(() => this.nextCursor != null),
            exhaustMap(() =>
              this.api.getMessages(tripId, 10, this.nextCursor!).pipe(
                catchError(() => {
                  this.error.set('Could not load older messages');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.nextCursor = page.nextCursor;
        this.update((list) => [...page.data, ...list]);
      });

    this.socket
      .on<ChatMessage>('message:new')
      .pipe(
        withLatestFrom(this.currentUserId$),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(([msg, currentUserId]) => {
        this.update((list) => [...list, msg]);
        if (msg.sender?.id !== currentUserId) {
          this.markRead(msg.tripId, msg.id);
        }
      });

    merge(
      this.socket.on<ChatMessage>('message:deleted'),
      this.socket.on<ChatMessage>('message:updated'),
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((msg) =>
        this.update((list) => list.map((m) => (m.id === msg.id ? msg : m))),
      );

    this.socket
      .on<{ message: string }>('exception')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((e) => this.error.set(e.message));
  }

  private update(fn: (list: ChatMessage[]) => ChatMessage[]) {
    this.list$.next(fn(this.list$.value));
  }

  private markRead(tripId: number, messageId: number) {
    this.socket.emit('message:read', { tripId, messageId });
  }

  onScroll(event: Event): void {
    const el = event.target as HTMLElement;
    if (el.scrollHeight + el.scrollTop - el.clientHeight < 300) {
      this.loadOlder$.next();
    }
  }

  isNewDay(currentMsgDate: string, prevMsgDate: string | undefined): boolean {
    if (!prevMsgDate) return true;
    return currentMsgDate.substring(0, 10) !== prevMsgDate.substring(0, 10);
  }

  send() {
    const content = this.draft().trim();
    if (!content) return;

    const editing = this.editing;

    if (!editing) {
      this.tripId$.pipe(take(1)).subscribe((tripId) => {
        this.socket.emit('message:send', { tripId, content });
      });
    } 
    else if (editing.content !== content) {
      this.tripId$.pipe(take(1)).subscribe((tripId) => {
        this.socket.emit('message:update', { tripId, id: editing.id, content });
      });
    }

    this.cancelEdit();
  }

  remove(id: number) {
    this.tripId$.pipe(take(1)).subscribe((tripId) => {
      this.socket.emit('message:delete', { tripId, id });
    });
  }

  startEdit(msg: ChatMessage) {
    this.editing = msg;
    this.draft.set(msg.content ?? '');
  }

  cancelEdit() {
    this.editing = null;
    this.draft.set('');
  }

  toggleEmojiPicker(): void {
    this.showEmojiPicker.update((v) => !v);
  }

  addEmoji(event: { emoji: { native?: string } }): void {
    this.draft.update((text) => text + (event.emoji.native ?? ''));
  }
}