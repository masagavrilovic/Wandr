import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { catchError, filter, finalize, map, of, switchMap, takeUntil } from 'rxjs';
import { RealtimeActions } from './realtime.actions';
import { SocketService } from './socket.service';
import { extractErrorMessage } from '../store/http-error';

@Injectable()
export class RealtimeEffects {
  private actions$ = inject(Actions);
  private socket = inject(SocketService);

  enterTrip$ = createEffect(() =>
    this.actions$.pipe(
      ofType(RealtimeActions.enter),
      switchMap(({ tripId }) =>
        this.socket.connected$.pipe(
          filter(Boolean),
          switchMap(() =>
            this.socket.joinTrip(tripId).pipe(
              map(() => RealtimeActions.joined({ tripId })),
              catchError((error) => of(RealtimeActions.joinFailed({ tripId, error: extractErrorMessage(error) }))),
            ),
          ),
          takeUntil(this.actions$.pipe(ofType(RealtimeActions.leave))),
          finalize(() => this.socket.leaveTrip(tripId)),
        ),
      ),
    ),
  );
}