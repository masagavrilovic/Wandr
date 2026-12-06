import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { CreatePollPayload, Poll, PollDeletedEvent, PollVotedEvent, PollVoteRemovedEvent } from '../polls.models';
import { PaginatedResponse } from '../../shared/pagination.models';

export const PollsPageActions = createActionGroup({
  source: 'Polls Page',
  events: {
    'Create': props<{ payload: CreatePollPayload }>(),
    'Vote': props<{ pollId: number; optionId: number }>(),
    'Remove Vote': props<{ pollId: number }>(),
    'Remove': props<{ pollId: number }>(),
    'Clear Create Error': emptyProps(),
    'Clear Action Error': emptyProps(),
    'Load More': emptyProps(),
  },
});

export const PollsApiActions = createActionGroup({
  source: 'Polls API',
  events: {
    'Load Success': props<{ response: PaginatedResponse<Poll> }>(),
    'Load Failure': props<{ error: string }>(),
    'Load More Success': props<{ response: PaginatedResponse<Poll>; tripId: number }>(),
    'Load More Failure': props<{ error: string }>(),
    'Create Success': props<{ poll: Poll }>(),
    'Create Failure': props<{ error: string }>(),
    'Vote Success': props<{ event: PollVotedEvent }>(),
    'Vote Failure': props<{ pollId: number; error: string }>(),
    'Remove Vote Success': props<{ event: PollVoteRemovedEvent }>(),
    'Remove Vote Failure': props<{ pollId: number; error: string }>(),
    'Remove Success': props<{ event: PollDeletedEvent }>(),
    'Remove Failure': props<{ pollId: number; error: string }>(),
  },
});

export const PollsSocketActions = createActionGroup({
  source: 'Polls Socket',
  events: {
    'Created': props<{ poll: Poll }>(),
    'Voted': props<{ event: PollVotedEvent }>(),
    'Vote Removed': props<{ event: PollVoteRemovedEvent }>(),
    'Deleted': props<{ event: PollDeletedEvent }>(),
  },
});