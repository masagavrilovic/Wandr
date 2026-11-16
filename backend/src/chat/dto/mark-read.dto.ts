import { IsInt } from 'class-validator';

export class MarkReadDto {
  @IsInt()
  tripId: number;

  @IsInt()
  messageId: number;
}

export class UnreadTripDto {
  tripId: number;
  destination: string;
  unreadCount: number;
}