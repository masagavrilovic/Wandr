import { createFeatureSelector, createSelector } from '@ngrx/store';
import { selectCurrentUserId } from '../../auth/store/auth.selectors';
import { Poll, PollView } from '../polls.models';
import { adapter, PollsState } from './polls.reducer';

export const pollsFeature = createFeatureSelector<PollsState>('polls');

const { selectAll, selectTotal } = adapter.getSelectors(pollsFeature);
export const selectAllPolls = selectAll;
export const selectPollsTotal = selectTotal;

export const selectPollsTripId = createSelector(pollsFeature, (state) => state.tripId);
export const selectPollsLoading = createSelector(pollsFeature, (state) => state.load.status === 'loading');
export const selectPollsLoadError = createSelector(pollsFeature, (state) => state.load.error);
export const selectPollCreating = createSelector(pollsFeature, (state) => state.create.status === 'loading');
export const selectPollCreateError = createSelector(pollsFeature, (state) => state.create.error);
export const selectPollsActionError = createSelector(pollsFeature, (state) => state.actionError);
export const selectPendingPollIds = createSelector(pollsFeature, (state) => state.pendingPollIds);

export const selectPollsFetchContext = createSelector(pollsFeature, (state) => ({
  tripId: state.tripId,
  nextCursor: state.nextCursor,
}));
export const selectPollsMoreLoading = createSelector(pollsFeature, (state) => state.more.status === 'loading');
export const selectPollsMoreError = createSelector(pollsFeature, (state) => state.more.error);
export const selectCanLoadMorePolls = createSelector(
  pollsFeature,
  (state) => state.hasNextPage && state.load.status !== 'loading' && state.more.status !== 'loading',
);

const toPollView = (poll: Poll, userId: number | null, pendingIds: number[]): PollView => {
  const totalVotes = poll.options.reduce((sum, option) => sum + option.voters.length, 0);
  const topVotes = Math.max(0, ...poll.options.map((option) => option.voters.length));
  const myOption = poll.options.find((option) => option.voters.some((voter) => voter.id === userId));

  return {
    id: poll.id,
    question: poll.question,
    createdAt: poll.createdAt,
    createdBy: poll.createdBy,
    totalVotes,
    myOptionId: myOption?.id ?? null,
    canDelete: userId !== null && poll.createdBy.id === userId,
    isPending: pendingIds.includes(poll.id),
    options: poll.options.map((option) => ({
      id: option.id,
      text: option.text,
      voters: option.voters,
      votesCount: option.voters.length,
      percentage: totalVotes === 0 ? 0 : Math.round((option.voters.length / totalVotes) * 100),
      isMine: option.id === myOption?.id,
      isLeading: topVotes > 0 && option.voters.length === topVotes,
    })),
  };
};

export const selectPollViews = createSelector(
  selectAllPolls,
  selectCurrentUserId,
  selectPendingPollIds,
  (polls, userId, pendingIds): PollView[] => polls.map((poll) => toPollView(poll, userId, pendingIds)),
);