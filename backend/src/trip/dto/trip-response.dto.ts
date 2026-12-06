import { UserSummaryDto } from "../../user/dto/user-response.dto";
import { Trip, TripStatus } from "../entities/trip.entity";

export class TripSummaryDto {
    id: number;
    destination: string;
    startDate: string;
    endDate: string;
    status: TripStatus;
    imagePath?: string | null;

    constructor(trip: Trip) {
        this.id = trip.id;
        this.destination = trip.destination;
        this.startDate = trip.startDate;
        this.endDate = trip.endDate;
        this.status = trip.status;
        this.imagePath = trip.imagePath;
    }
}

export class TripResponseDto extends TripSummaryDto {
    ownerId: number;
    inviteCode: string;
    baseCurrency: string;
    members: UserSummaryDto[];

    constructor(trip: Trip) {
        super(trip);
        this.ownerId = trip.ownerId;
        this.inviteCode = trip.inviteCode;
        this.baseCurrency = trip.baseCurrency;
        this.members = trip.members.map((m) => new UserSummaryDto(m));
    }
}