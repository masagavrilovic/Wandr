import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePollDto } from './dto/create-poll.dto';
import { Poll } from './entities/poll.entity';
import { PollVote } from './entities/poll-vote.entity';
import { TripService } from '../trip/trip.service';
import { PollResponseDto } from './dto/poll-response.dto';
import { RealtimeService } from '../common/realtime/realtime.service';

@Injectable()
export class PollService {
  constructor(
    @InjectRepository(Poll)
    private pollRepository: Repository<Poll>,
    @InjectRepository(PollVote)
    private voteRepository: Repository<PollVote>,
    private tripService: TripService,
    private realtime: RealtimeService,
  ) {}

  async create(userId: number, tripId: number, createPollDto: CreatePollDto): Promise<PollResponseDto> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const poll = this.pollRepository.create({
      tripId,
      createdById: userId,
      question: createPollDto.question,
      options: createPollDto.options.map((text, position) => ({ text, position })),
    });
    const saved = await this.pollRepository.save(poll);

    const newPoll = new PollResponseDto(await this.findOne(tripId, saved.id));

    this.realtime.emitToTrip(tripId, 'poll:created', newPoll);
    return newPoll;
  }

  async findAll(userId: number, tripId: number): Promise<PollResponseDto[]> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const polls = await this.pollRepository.find({
      where: { tripId },
      relations: { createdBy: true, options: { votes: { user: true } } },
      order: { createdAt: 'DESC' },
    });

    return polls.map((p) => new PollResponseDto(p));
  }

  private async findOne(tripId: number, id: number): Promise<Poll> {
    const poll = await this.pollRepository.findOne({
      where: { id, tripId },
      relations: { createdBy: true, options: { votes: { user: true } } },
    });
    if (!poll) throw new NotFoundException('Poll not found');
    return poll;
  }

  async vote(userId: number, tripId: number, pollId: number, optionId: number): Promise<PollResponseDto> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const poll = await this.findOne(tripId, pollId);
    if (!poll.options.some((o) => o.id === optionId)) {
      throw new BadRequestException('Invalid option');
    }

    await this.voteRepository.upsert({ pollId, optionId, userId }, ['pollId', 'userId']);

    const updatedPoll = new PollResponseDto(await this.findOne(tripId, pollId));
    this.realtime.emitToTrip(tripId, 'poll:updated', updatedPoll);

    return updatedPoll;
  }

  async removeVote(userId: number, tripId: number, pollId: number): Promise<PollResponseDto> {
    await this.tripService.ensureTripAccess(tripId, userId);

    await this.findOne(tripId, pollId);
    await this.voteRepository.delete({ pollId, userId });

    const updatedPoll = new PollResponseDto(await this.findOne(tripId, pollId));
    this.realtime.emitToTrip(tripId, 'poll:updated', updatedPoll);

    return updatedPoll;
  }

  async remove(userId: number, tripId: number, pollId: number): Promise<void> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const poll = await this.findOne(tripId, pollId);
    if (poll.createdById !== userId) throw new ForbiddenException('Not allowed to delete');

    await this.pollRepository.delete(pollId);
    this.realtime.emitToTrip(tripId, 'poll:deleted', { tripId, pollId });
  }
}