import { createEntityAdapter, EntityAdapter, EntityState } from '@ngrx/entity';
import { createReducer, on } from '@ngrx/store';
import { Poll, PollDeletedEvent, PollVotedEvent, PollVoteRemovedEvent } from '../polls.models';
import { PollsApiActions, PollsPageActions, PollsSocketActions } from './polls.actions';
import { RealtimeActions } from '../../shared/realtime/realtime.actions';
import { OperationState, initialOperation, loadingOp, successOp, failedOp } from '../../shared/store/operation-state';
import { UserSummary } from '../../user/user.models';

export interface PollsState extends EntityState<Poll> {
  tripId: number | null;
  nextCursor: number | null;
  hasNextPage: boolean;

  load: OperationState;
  more: OperationState;
  create: OperationState;
  actionError: string | null;
  pendingPollIds: number[];
}

export const adapter: EntityAdapter<Poll> = createEntityAdapter<Poll>({
  sortComparer: (a, b) => b.id - a.id
});

export const initialState: PollsState = adapter.getInitialState({
  tripId: null,
  nextCursor: null,
  hasNextPage: false,

  load: initialOperation,
  more: initialOperation,
  create: initialOperation,
  actionError: null,
  pendingPollIds: [],
});

const castVote = (poll: Poll, optionId: number, voter: UserSummary): Poll => ({
  ...poll,
  options: poll.options.map((option) => {
    const others = option.voters.filter((v) => v.id !== voter.id);
    return option.id === optionId
      ? { ...option, voters: [...others, voter] }
      : { ...option, voters: others };
  }),
});

const retractVote = (poll: Poll, userId: number): Poll => ({
  ...poll,
  options: poll.options.map((option) => ({
    ...option,
    voters: option.voters.filter((v) => v.id !== userId),
  })),
});

const forCurrentTrip = (state: PollsState, tripId: number, change: () => PollsState): PollsState =>
  state.tripId === tripId ? change() : state;

const startPending = (state: PollsState, pollId: number): PollsState => ({
  ...state,
  actionError: null,
  pendingPollIds: [...state.pendingPollIds.filter((id) => id !== pollId), pollId],
});

const settle = (state: PollsState, pollId: number): PollsState => ({
  ...state,
  pendingPollIds: state.pendingPollIds.filter((id) => id !== pollId),
});

const settleWithError = (state: PollsState, pollId: number, error: string): PollsState => ({
  ...settle(state, pollId),
  actionError: error,
});

const applyCreated = (state: PollsState, poll: Poll): PollsState =>
  forCurrentTrip(state, poll.tripId, () => adapter.upsertOne(poll, state));

const applyVoted = (state: PollsState, event: PollVotedEvent): PollsState =>
  forCurrentTrip(state, event.tripId, () =>
    adapter.mapOne(
      { id: event.pollId, map: (poll) => castVote(poll, event.optionId, event.voter) },
      state,
    ),
  );

const applyVoteRemoved = (state: PollsState, event: PollVoteRemovedEvent): PollsState =>
  forCurrentTrip(state, event.tripId, () =>
    adapter.mapOne({ id: event.pollId, map: (poll) => retractVote(poll, event.userId) }, state),
  );

const applyDeleted = (state: PollsState, event: PollDeletedEvent): PollsState =>
  forCurrentTrip(state, event.tripId, () => adapter.removeOne(event.pollId, state));

export const pollsReducer = createReducer(
  initialState,
  on(RealtimeActions.enter, (_, { tripId }) => ({ ...initialState, tripId, load: loadingOp() })),
  on(RealtimeActions.leave, () => initialState),

  on(PollsApiActions.loadSuccess, (state, { response }) =>
    adapter.setAll(response.data, {
      ...state,
      nextCursor: response.nextCursor,
      hasNextPage: response.hasNextPage,
      load: successOp(),
      more: initialOperation,
    }),
  ),
  on(PollsApiActions.loadFailure, (state, { error }) =>
    state.load.status === 'success'
      ? { ...state, more: initialOperation }
      : { ...state, load: failedOp(error) },
  ),

  on(PollsPageActions.loadMore, (state) => ({ ...state, more: loadingOp() })),
  on(PollsApiActions.loadMoreSuccess, (state, { response, tripId }) =>
    state.tripId !== tripId
      ? state
      : adapter.upsertMany(response.data, {
          ...state,
          nextCursor: response.nextCursor,
          hasNextPage: response.hasNextPage,
          more: successOp(),
        }),
  ),
  on(PollsApiActions.loadMoreFailure, (state, { error }) => ({ ...state, more: failedOp(error) })),
  on(PollsPageActions.create, (state) => ({ ...state, create: loadingOp() })),
  on(PollsApiActions.createSuccess, (state, { poll }) => ({
    ...applyCreated(state, poll),
    create: successOp(),
  })),
  on(PollsApiActions.createFailure, (state, { error }) => ({ ...state, create: failedOp(error) })),
  on(PollsPageActions.clearCreateError, (state) => ({ ...state, create: initialOperation })),

  on(PollsPageActions.vote, PollsPageActions.removeVote, PollsPageActions.remove, (state, { pollId }) =>
    startPending(state, pollId),
  ),
  on(PollsApiActions.voteSuccess, (state, { event }) => settle(applyVoted(state, event), event.pollId)),
  on(PollsApiActions.removeVoteSuccess, (state, { event }) =>
    settle(applyVoteRemoved(state, event), event.pollId),
  ),
  on(PollsApiActions.removeSuccess, (state, { event }) =>
    settle(applyDeleted(state, event), event.pollId),
  ),
  on(
    PollsApiActions.voteFailure,
    PollsApiActions.removeVoteFailure,
    PollsApiActions.removeFailure,
    (state, { pollId, error }) => settleWithError(state, pollId, error),
  ),
  on(PollsPageActions.clearActionError, (state) => ({ ...state, actionError: null })),

  on(PollsSocketActions.created, (state, { poll }) => applyCreated(state, poll)),
  on(PollsSocketActions.voted, (state, { event }) => applyVoted(state, event)),
  on(PollsSocketActions.voteRemoved, (state, { event }) => applyVoteRemoved(state, event)),
  on(PollsSocketActions.deleted, (state, { event }) => applyDeleted(state, event)),
);