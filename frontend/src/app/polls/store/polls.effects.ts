import { inject, Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { catchError, concatMap, EMPTY, exhaustMap, filter, map, merge, of, switchMap, takeUntil, withLatestFrom } from 'rxjs';
import { Poll, POLL_EVENTS, PollDeletedEvent, PollVotedEvent, PollVoteRemovedEvent } from '../polls.models';
import { PollsService } from '../polls.service';
import { PollsApiActions, PollsPageActions, PollsSocketActions } from './polls.actions';
import { selectPollsFetchContext, selectPollsTripId } from './polls.selectors';
import { RealtimeActions } from '../../shared/realtime/realtime.actions';
import { SocketService } from '../../shared/realtime/socket.service';
import { extractErrorMessage } from '../../shared/store/http-error';

@Injectable()
export class PollsEffects {
  private actions$ = inject(Actions);
  private store = inject(Store);
  private service = inject(PollsService);
  private socket = inject(SocketService);

  private tripId$ = this.store
    .select(selectPollsTripId)
    .pipe(filter((id): id is number => id !== null));

  private left$ = this.actions$.pipe(ofType(RealtimeActions.leave));

  load$ = createEffect(() =>
    this.actions$.pipe(
      ofType(RealtimeActions.enter, RealtimeActions.joined),
      switchMap(({ tripId }) =>
        this.service.getAll(tripId).pipe(
          map((response) => PollsApiActions.loadSuccess({ response })),
          catchError((error) => of(PollsApiActions.loadFailure({ error: extractErrorMessage(error) }))),
          takeUntil(this.left$),
        ),
      ),
    ),
  );

  loadMore$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PollsPageActions.loadMore),
      withLatestFrom(this.store.select(selectPollsFetchContext)),
      exhaustMap(([, { tripId, nextCursor }]) => {
        if (tripId === null || nextCursor === null) return EMPTY;

        return this.service.getAll(tripId, 10, nextCursor).pipe(
          map((response) => PollsApiActions.loadMoreSuccess({ response, tripId })),
          catchError((error) => of(PollsApiActions.loadMoreFailure({ error: extractErrorMessage(error) }))),
          takeUntil(this.actions$.pipe(ofType(RealtimeActions.enter, RealtimeActions.joined, RealtimeActions.leave))),
        );
      }),
    ),
  );

  create$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PollsPageActions.create),
      withLatestFrom(this.tripId$),
      exhaustMap(([{ payload }, tripId]) =>
        this.service.create(tripId, payload).pipe(
          map((poll) => PollsApiActions.createSuccess({ poll })),
          catchError((error) => of(PollsApiActions.createFailure({ error: extractErrorMessage(error) }))),
        ),
      ),
    ),
  );

  vote$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PollsPageActions.vote),
      withLatestFrom(this.tripId$),
      concatMap(([{ pollId, optionId }, tripId]) =>
        this.service.vote(tripId, pollId, optionId).pipe(
          map((event) => PollsApiActions.voteSuccess({ event })),
          catchError((error) =>
            of(PollsApiActions.voteFailure({ pollId, error: extractErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  removeVote$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PollsPageActions.removeVote),
      withLatestFrom(this.tripId$),
      concatMap(([{ pollId }, tripId]) =>
        this.service.removeVote(tripId, pollId).pipe(
          map((event) => PollsApiActions.removeVoteSuccess({ event })),
          catchError((error) =>
            of(PollsApiActions.removeVoteFailure({ pollId, error: extractErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  remove$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PollsPageActions.remove),
      withLatestFrom(this.tripId$),
      concatMap(([{ pollId }, tripId]) =>
        this.service.remove(tripId, pollId).pipe(
          map((event) => PollsApiActions.removeSuccess({ event })),
          catchError((error) =>
            of(PollsApiActions.removeFailure({ pollId, error: extractErrorMessage(error) })),
          ),
        ),
      ),
    ),
  );

  socketBridge$ = createEffect(() =>
    this.actions$.pipe(
      ofType(RealtimeActions.enter),
      switchMap(() =>
        merge(
          this.socket.on<Poll>(POLL_EVENTS.created).pipe(map((poll) => PollsSocketActions.created({ poll }))),
          this.socket
            .on<PollVotedEvent>(POLL_EVENTS.voted)
            .pipe(map((event) => PollsSocketActions.voted({ event }))),
          this.socket
            .on<PollVoteRemovedEvent>(POLL_EVENTS.voteRemoved)
            .pipe(map((event) => PollsSocketActions.voteRemoved({ event }))),
          this.socket
            .on<PollDeletedEvent>(POLL_EVENTS.deleted)
            .pipe(map((event) => PollsSocketActions.deleted({ event }))),
        ).pipe(takeUntil(this.left$)),
      ),
    ),
  );
}