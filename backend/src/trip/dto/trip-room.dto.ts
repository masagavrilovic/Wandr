import { IsInt } from 'class-validator';

export class TripRoomDto {
  @IsInt()
  tripId: number;
}