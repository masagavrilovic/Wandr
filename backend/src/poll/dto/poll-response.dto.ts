import { UserSummaryDto } from '../../user/dto/user-response.dto';
import { PollOption } from '../entities/poll-option.entity';
import { Poll } from '../entities/poll.entity';

export class PollOptionResponseDto {
  id: number;
  text: string;
  votesCount: number;
  voters: UserSummaryDto[];

  constructor(option: PollOption) {
    this.id = option.id;
    this.text = option.text;
    this.votesCount = option.votes.length;
    this.voters = option.votes.map((vote) => new UserSummaryDto(vote.user));
  }
}

export class PollResponseDto {
  id: number;
  tripId: number;
  question: string;
  createdAt: Date;
  createdBy: UserSummaryDto;
  options: PollOptionResponseDto[];
  totalVotes: number;

  constructor(poll: Poll) {
    this.id = poll.id;
    this.tripId = poll.tripId;
    this.question = poll.question;
    this.createdAt = poll.createdAt;
    this.createdBy = new UserSummaryDto(poll.createdBy);
    this.options = [...poll.options]
      .sort((a, b) => a.position - b.position)
      .map((option) => new PollOptionResponseDto(option));
    this.totalVotes = this.options.reduce((sum, o) => sum + o.votesCount, 0);
  }
}