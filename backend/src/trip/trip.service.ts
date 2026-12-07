import { BadRequestException, ForbiddenException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripDto } from './dto/update-trip.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Trip, TripStatus } from './entities/trip.entity';
import { In, Repository } from 'typeorm';
import { TripResponseDto, TripSummaryDto } from './dto/trip-response.dto';
import { User } from '../user/entities/user.entity';
import { customAlphabet } from 'nanoid';
import { deleteImage } from '../common/multer.config';
import { FindTripsQueryDto, TripGroup } from './dto/find-trip.dto';

const GROUP_STATUSES: Record<TripGroup, TripStatus[]> = {
  [TripGroup.ACTIVE]: [TripStatus.PLANNING, TripStatus.ONGOING],
  [TripGroup.ARCHIVED]: [TripStatus.FINISHED, TripStatus.CANCELED],
};

@Injectable()
export class TripService {
  constructor(
    @InjectRepository(Trip)
    private tripsRepository: Repository<Trip>,
    @InjectRepository(User)
    private usersRepository: Repository<User>
  ) {}

  private validateDates(startDate: string | Date, endDate: string | Date) {
    if (new Date(startDate) > new Date(endDate)) {
      throw new BadRequestException('End date cannot be before start date');
    }
  }

  private async generateUniqueInviteCode(): Promise<string> {
    const generateCode = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 7);
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateCode();
      const exists = await this.tripsRepository.findOneBy({ inviteCode: code });
      if (!exists) return code;
    }
    throw new InternalServerErrorException('Failed to generate unique invite code after multiple attempts');
  }

  async ensureTripAccess(tripId: number, userId: number): Promise<Trip> {
    const trip = await this.tripsRepository.findOne({
      where: { id: tripId },
      relations: { members: true },
    });
    if (!trip?.members.some((m) => m.id === userId)) throw new NotFoundException('Trip not found');
    return trip;
  }

  assertMembers(trip: Trip, userIds: number[]) {
    const memberIds = new Set(trip.members.map((m) => m.id));
    const invalid = userIds.filter((id) => !memberIds.has(id));

    if (invalid.length > 0) throw new BadRequestException('One or more users not found');
  }
  
  async create(ownerId: number, createTripDto: CreateTripDto, imagePath?: string): Promise<TripResponseDto> {
    this.validateDates(createTripDto.startDate, createTripDto.endDate);
    const owner = await this.usersRepository.findOneBy({ id: ownerId });
    if (!owner) throw new NotFoundException('Owner not found');

    const inviteCode = await this.generateUniqueInviteCode();

    const newTrip = this.tripsRepository.create({
      ...createTripDto,
      ownerId,
      owner,
      members: [owner],
      inviteCode,
      imagePath: imagePath
    });

    const savedTrip = await this.tripsRepository.save(newTrip);
    return new TripResponseDto(savedTrip);
  }

  async findAllForUser(userId: number, query: FindTripsQueryDto): Promise<TripSummaryDto[]> {
    const { group } = query;

    const trips = await this.tripsRepository.find({
      where: {
        members: { id: userId },
        ...(group ? { status: In(GROUP_STATUSES[group]) } : {}),
      },
      select: { id: true, destination: true, startDate: true, endDate: true, status: true, imagePath: true },
    });

    return trips.map((trip) => new TripSummaryDto(trip));
  }

  async findOne(id: number, userId: number): Promise<TripResponseDto> {
    const trip = await this.ensureTripAccess(id, userId);
    return new TripResponseDto(trip);
  }

  async update(id: number, dto: UpdateTripDto, userId: number, imagePath?: string) {
    const trip = await this.ensureTripAccess(id, userId);

    const { startDate, endDate, removeImage, ...rest } = dto;

    const newStart = startDate ?? trip.startDate;
    const newEnd = endDate ?? trip.endDate;
    this.validateDates(newStart, newEnd);

    Object.assign(trip, rest);
    trip.startDate = newStart;
    trip.endDate = newEnd;

    const oldImage = trip.imagePath;
    if (imagePath) trip.imagePath = imagePath;
    else if (removeImage) trip.imagePath = null;

    const savedTrip = await this.tripsRepository.save(trip);

    if ((imagePath || removeImage) && oldImage) {
      await deleteImage(oldImage);
    }

    return new TripResponseDto(savedTrip);
  }

  async remove(id: number, userId: number) {
    const trip = await this.tripsRepository.findOneBy({ id });
    if (!trip) throw new NotFoundException('Trip not found');
    if (trip.ownerId !== userId) throw new ForbiddenException('Not allowed to delete this trip');

    await this.tripsRepository.delete(id);
    await deleteImage(trip.imagePath);
  }

  async joinTrip(userId: number, code: string) {
    const normalizedCode = code.trim().toUpperCase();
    const trip = await this.tripsRepository.findOne({
      where: { inviteCode: normalizedCode },
      relations: { owner: true, members: true },
    });

    if (!trip) throw new NotFoundException('Invalid invite code');

    const alreadyMember = trip.members.some((m) => m.id === userId);
    if (alreadyMember) return new TripResponseDto(trip);

    const user = await this.usersRepository.findOneBy({ id: userId });
    if (!user) throw new NotFoundException('User not found');

    trip.members.push(user);
    const savedTrip = await this.tripsRepository.save(trip);
    return new TripResponseDto(savedTrip);
  }

  async leaveTrip(userId: number, id: number) {
    const trip = await this.ensureTripAccess(id, userId);
    const remainingMembers = trip.members.filter((m) => m.id !== userId);

    if (trip.ownerId === userId) {
      if (remainingMembers.length === 0) {
        await this.tripsRepository.delete(id);
        await deleteImage(trip.imagePath);
        return;
      } 
      else {
        trip.ownerId = remainingMembers[0].id;
        trip.owner = remainingMembers[0];
        trip.members = remainingMembers;
      }
    } 
    else {
      trip.members = remainingMembers;
    }

    await this.tripsRepository.save(trip);
  }
}
