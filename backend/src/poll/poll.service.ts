import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { TripService } from '../trip/trip.service';
import { UserSummaryDto } from '../user/dto/user-response.dto';
import { CreatePollDto } from './dto/create-poll.dto';
import { PollDeletedDto, PollVotedDto, PollVoteRemovedDto } from './dto/poll-events.dto';
import { PollResponseDto } from './dto/poll-response.dto';
import { PollOption } from './entities/poll-option.entity';
import { PollVote } from './entities/poll-vote.entity';
import { Poll } from './entities/poll.entity';
import { RealtimeService } from '../common/realtime/realtime.service';
import { PaginatedResponseDto } from '../common/dto/paginated-response.dto';
import { CursorPaginationQueryDto } from '../common/dto/cursor-pagination.dto';

export const POLL_EVENTS = {
  created: 'poll:created',
  voted: 'poll:voted',
  voteRemoved: 'poll:vote-removed',
  deleted: 'poll:deleted',
} as const;

@Injectable()
export class PollService {
  constructor(
    @InjectRepository(Poll) private readonly pollRepository: Repository<Poll>,
    @InjectRepository(PollOption) private readonly optionRepository: Repository<PollOption>,
    @InjectRepository(PollVote) private readonly voteRepository: Repository<PollVote>,
    private readonly tripService: TripService,
    private readonly realtime: RealtimeService,
  ) {}

  async create(userId: number, tripId: number, createPollDto: CreatePollDto): Promise<PollResponseDto> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const { question, options } = createPollDto;
    const newPoll = this.pollRepository.create({
      tripId,
      createdById: userId,
      question,
      options: options.map((text, position) => ({ text, position })),
    });
    const saved = await this.pollRepository.save(newPoll);
    const poll = new PollResponseDto(await this.findOne(tripId, saved.id));

    this.realtime.emitToTrip(tripId, POLL_EVENTS.created, poll);
    return poll;
  }

  async findAll(userId: number, tripId: number, query: CursorPaginationQueryDto): Promise<PaginatedResponseDto<PollResponseDto>> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const { limit = 10, cursor } = query;

    const polls = await this.pollRepository.find({
      where: {
        tripId,
        ...(cursor ? { id: LessThan(cursor) } : {}),
      },
      relations: { createdBy: true, options: { votes: { user: true } } },
      order: { id: 'DESC' },
      take: limit + 1,
    });

    const hasNextPage = polls.length > limit;
    if (hasNextPage) polls.pop();

    const nextCursor = hasNextPage && polls.length > 0 ? polls[polls.length - 1].id : null;

    const data = polls.map((poll) => new PollResponseDto(poll));
    return new PaginatedResponseDto(data, nextCursor, hasNextPage);
  }

  async vote(userId: number, tripId: number, pollId: number, optionId: number): Promise<PollVotedDto> {
    const trip = await this.tripService.ensureTripAccess(tripId, userId);
    const exists = await this.optionRepository.exists({ where: { id: optionId, pollId, poll: { tripId } } });
    if (!exists) throw new NotFoundException('Invalid option');

    await this.voteRepository.upsert({ pollId, optionId, userId }, ['pollId', 'userId']);
    const event = new PollVotedDto(tripId, pollId, optionId, new UserSummaryDto(trip.members.find((m) => m.id === userId)!));
    
    this.realtime.emitToTrip(tripId, POLL_EVENTS.voted, event);
    return event;
  }

  async removeVote(userId: number, tripId: number, pollId: number): Promise<PollVoteRemovedDto> {
    await this.tripService.ensureTripAccess(tripId, userId);
    const exists = await this.pollRepository.exists({ where: { id: pollId, tripId } });
    if (!exists) throw new NotFoundException('Poll not found');

    await this.voteRepository.delete({ pollId, userId });

    const event = new PollVoteRemovedDto(tripId, pollId, userId);
    this.realtime.emitToTrip(tripId, POLL_EVENTS.voteRemoved, event);
    return event;
  }

  async remove(userId: number, tripId: number, pollId: number): Promise<PollDeletedDto> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const poll = await this.pollRepository.findOne({
      where: { id: pollId, tripId },
      select: { id: true, createdById: true },
    });
    if (!poll) throw new NotFoundException('Poll not found');
    if (poll.createdById !== userId) throw new ForbiddenException('Not allowed to delete');

    await this.pollRepository.delete(pollId);

    const event = new PollDeletedDto(tripId, pollId);
    this.realtime.emitToTrip(tripId, POLL_EVENTS.deleted, event);
    return event;
  }

  private async findOne(tripId: number, id: number): Promise<Poll> {
    const poll = await this.pollRepository.findOne({
      where: { id, tripId },
      relations: { createdBy: true, options: { votes: { user: true } } },
    });
    if (!poll) throw new NotFoundException('Poll not found');
    return poll;
  }
}