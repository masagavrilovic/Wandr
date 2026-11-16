import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, filter, map, merge, of, switchMap, takeUntil, tap } from 'rxjs';
import { AuthActions } from '../../auth/store/auth.actions';
import { ChatService } from '../../chat/chat.service';
import { ChatSocketService } from '../../chat/chat-socket.service';
import { MessageNotificationEvent } from '../chat.models';
import { NotificationsActions } from './chat.actions';

@Injectable()
export class NotificationsEffects {
  private actions$ = inject(Actions);
  private socket = inject(ChatSocketService);
  private chatService = inject(ChatService);

  connectSocket$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.loginSuccess, AuthActions.registerSuccess, AuthActions.sessionRestored),
        tap(() => this.socket.connect()),
      ),
    { dispatch: false },
  );

  disconnectSocket$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.logoutSuccess, AuthActions.sessionExpired),
        tap(() => this.socket.disconnect()),
      ),
    { dispatch: false },
  );

  socketBridge$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.loginSuccess, AuthActions.registerSuccess, AuthActions.sessionRestored),
      switchMap(() =>
        merge(
          this.socket.connected$.pipe(
            filter(Boolean),
            map(() => NotificationsActions.loadUnread()),
          ),
          this.socket
            .on<MessageNotificationEvent>('notification:message')
            .pipe(
              map(({ tripId, destination }) =>
                NotificationsActions.messageReceived({ tripId, destination }),
              ),
            ),
          this.socket
            .on<{ tripId: number }>('notification:read')
            .pipe(map(({ tripId }) => NotificationsActions.tripRead({ tripId }))),
        ).pipe(
          takeUntil(
            this.actions$.pipe(ofType(AuthActions.logoutSuccess, AuthActions.sessionExpired)),
          ),
        ),
      ),
    ),
  );

  loadUnread$ = createEffect(() =>
    this.actions$.pipe(
      ofType(NotificationsActions.loadUnread),
      switchMap(() =>
        this.chatService.getUnread().pipe(
          map((unread) => NotificationsActions.loadUnreadSuccess({ unread })),
          catchError(() => of(NotificationsActions.loadUnreadFailure())),
        ),
      ),
    ),
  );
}