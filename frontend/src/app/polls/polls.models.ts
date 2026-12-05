import { UserSummary } from '../user/user.models';

export interface PollOption {
  id: number;
  text: string;
  voters: UserSummary[];
}

export interface Poll {
  id: number;
  tripId: number;
  question: string;
  createdAt: string;
  createdBy: UserSummary;
  options: PollOption[];
}

export interface CreatePollPayload {
  question: string;
  options: string[];
}

export interface PollVotedEvent {
  tripId: number;
  pollId: number;
  optionId: number;
  voter: UserSummary;
}

export interface PollVoteRemovedEvent {
  tripId: number;
  pollId: number;
  userId: number;
}

export interface PollDeletedEvent {
  tripId: number;
  pollId: number;
}

export interface PollOptionView {
  id: number;
  text: string;
  voters: UserSummary[];
  percentage: number;
  isMine: boolean;
  isLeading: boolean;
}

export interface PollView {
  id: number;
  question: string;
  createdAt: string;
  createdBy: UserSummary;
  options: PollOptionView[];
  totalVotes: number;
  myOptionId: number | null;
  canDelete: boolean;
  isPending: boolean;
}

export const POLL_EVENTS = {
  created: 'poll:created',
  voted: 'poll:voted',
  voteRemoved: 'poll:vote-removed',
  deleted: 'poll:deleted',
} as const;