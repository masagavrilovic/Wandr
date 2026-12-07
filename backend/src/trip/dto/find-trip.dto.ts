import { IsEnum, IsOptional } from 'class-validator';

export enum TripGroup {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

export class FindTripsQueryDto {
  @IsOptional()
  @IsEnum(TripGroup)
  group?: TripGroup;
}