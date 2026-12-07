import { UserSummary } from "../user/user.models";

export enum TripStatus {
    PLANNING = 'Planning',
    ONGOING = 'Ongoing',
    FINISHED = 'Finished',
    CANCELED = 'Canceled',
}

export type TripGroup = 'active' | 'archived';

export const tripGroupOf = (status: TripStatus): TripGroup =>
    status === TripStatus.FINISHED || status === TripStatus.CANCELED ? 'archived' : 'active';

export interface TripSummary {
    id: number;
    destination: string;
    startDate: string;
    endDate: string;
    imagePath: string | null;
    status: TripStatus;
}

export interface Trip extends TripSummary {
    ownerId: number;
    inviteCode: string;
    baseCurrency: string;
    members: UserSummary[];
}

export const toTripSummary = (trip: Trip): TripSummary => ({
    id: trip.id,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    imagePath: trip.imagePath,
    status: trip.status,
});

export interface CreateTripPayload {
    destination: string;
    startDate: string;
    endDate: string;
    baseCurrency: string;
}

export interface UpdateTripPayload {
    destination?: string;
    startDate?: string;
    endDate?: string;
    status?: TripStatus;
    removeImage?: boolean;
}