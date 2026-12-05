import { UserSummaryDto } from '../../user/dto/user-response.dto';

export class PollVotedDto {
  constructor(
    readonly tripId: number,
    readonly pollId: number,
    readonly optionId: number,
    readonly voter: UserSummaryDto,
  ) {}
}

export class PollVoteRemovedDto {
  constructor(
    readonly tripId: number,
    readonly pollId: number,
    readonly userId: number,
  ) {}
}

export class PollDeletedDto {
  constructor(
    readonly tripId: number,
    readonly pollId: number,
  ) {}
}