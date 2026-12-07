import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Message } from './entities/chat.entity';
import { IsNull, LessThan, MoreThan, Not, Repository } from 'typeorm';
import { TripService } from '../trip/trip.service';
import { MessageResponseDto } from './dto/message-response.dto';
import { CursorPaginationQueryDto } from '../common/dto/cursor-pagination.dto';
import { PaginatedResponseDto } from '../common/dto/paginated-response.dto';
import { ReadState } from './entities/read-state.entity';
import { ReadStateResponseDto } from './dto/read-state-response.dto';
import { UnreadTripDto } from './dto/mark-read.dto';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Message)
    private readonly messagesRepository: Repository<Message>,
    @InjectRepository(ReadState)
    private readonly readStateRepository: Repository<ReadState>,
    private readonly tripService: TripService,
  ) {}

  async create(userId: number, tripId: number, createMessageDto: CreateMessageDto): Promise<MessageResponseDto> {
    await this.tripService.ensureTripAccess(tripId, userId);
    
    const newMsg = this.messagesRepository.create({
      ...createMessageDto,
      tripId,
      senderId: userId
    })
    const savedMsg = await this.messagesRepository.save(newMsg);

    const full = await this.messagesRepository.findOneOrFail({
      where: { id: savedMsg.id },
      relations: { sender: true },
    });
    return new MessageResponseDto(full);
  }

  async findAll(userId: number, tripId: number, query: CursorPaginationQueryDto): Promise<PaginatedResponseDto<MessageResponseDto>> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const { limit = 10, cursor } = query;

    const msgs = await this.messagesRepository.find({ 
      where: cursor ? { tripId, id: LessThan(cursor) } : { tripId },
      relations: { sender: true },
      order: { id: 'DESC' },
      take: limit + 1,
      withDeleted: true,
     });

    const hasNextPage = msgs.length > limit;
    if (hasNextPage) msgs.pop();

    msgs.reverse(); 
    const nextCursor = hasNextPage ? msgs[0].id : null;
    const data = msgs.map((m) => new MessageResponseDto(m));
    return new PaginatedResponseDto(data, nextCursor, hasNextPage);
  }

  async findOne(userId: number, tripId: number, id: number): Promise<MessageResponseDto> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const msg = await this.messagesRepository.findOne({ where: { tripId, id } });
    if (!msg) throw new NotFoundException('Message not found');
    return  new MessageResponseDto(msg);
  }

  async remove(userId: number, tripId: number, id: number) {
    await this.tripService.ensureTripAccess(tripId, userId);
    const msg = await this.messagesRepository.findOne({
      where: { id, tripId },
      relations: { sender: true },
    });
    if (!msg || msg.senderId !== userId) throw new NotFoundException('Message not found');
    
    await this.messagesRepository.softDelete({ id, tripId });
    msg.deletedAt = new Date();
    return new MessageResponseDto(msg);
  }

  async update(userId: number, tripId: number, id: number, dto: CreateMessageDto): Promise<MessageResponseDto> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const msg = await this.messagesRepository.findOne({ where: { id, tripId } });
    if (!msg || msg.senderId !== userId) throw new NotFoundException('Message not found');

    await this.messagesRepository.update({ id, tripId }, { content: dto.content });

    const full = await this.messagesRepository.findOneOrFail({
      where: { id },
      relations: { sender: true },
    });
    return new MessageResponseDto(full);
  }

  async markRead(userId: number, tripId: number, id: number): Promise<ReadStateResponseDto> {
    await this.tripService.ensureTripAccess(tripId, userId);

    const msg = await this.messagesRepository.findOne({
      where: { id, tripId },
      withDeleted: true,
    });
    if (!msg) throw new NotFoundException('Message not found');

    const existing = await this.readStateRepository.findOne({
      where: { userId, tripId },
      relations: { user: true },
    });
    if (existing && existing.lastReadMessageId >= id) return new ReadStateResponseDto(existing);

    const newState = this.readStateRepository.create({ userId, tripId, lastReadMessageId: id });
    await this.readStateRepository.save(newState);

    const fullState = await this.readStateRepository.findOneOrFail({
      where: { userId, tripId },
      relations: { user: true },
    });

    return new ReadStateResponseDto(fullState);
  }

  async getReadStates(userId: number, tripId: number): Promise<ReadStateResponseDto[]> {
    await this.tripService.ensureTripAccess(tripId, userId);
    const states = await this.readStateRepository.find({
      where: { tripId },
      relations: { user: true },
    });
    return states.map((s) => new ReadStateResponseDto(s));
  }

  async getUnread(userId: number): Promise<UnreadTripDto[]> {
    const trips = await this.tripService.findAllForUser(userId, {});
    if (!trips.length) return [];

    const readStates = await this.readStateRepository.find({ where: { userId } });
    const lastReadByTrip = new Map(readStates.map((s) => [s.tripId, s.lastReadMessageId]));

    const counts = await Promise.all(
      trips.map(async (trip) => {
        const lastRead = lastReadByTrip.get(trip.id) ?? 0;
        const unreadCount = await this.messagesRepository.count({
          where: [
            { tripId: trip.id, id: MoreThan(lastRead), senderId: Not(userId) },
            { tripId: trip.id, id: MoreThan(lastRead), senderId: IsNull() },
          ],
        });
        return { tripId: trip.id, destination: trip.destination, unreadCount };
      }),
    );

    return counts.filter((c) => c.unreadCount > 0);
  }
}
