import { User } from "../entities/user.entity";

export class UserResponseDto {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    imagePath?: string | null;

    constructor(user: User) {
        this.id = user.id;
        this.firstName = user.firstName;
        this.lastName = user.lastName;
        this.email = user.email;
        this.imagePath = user.imagePath;
    }
}

export class UserSummaryDto {
    id: number;
    firstName: string;
    lastName: string;
    imagePath?: string | null;

    constructor(user: User) {
        this.id = user.id;
        this.firstName = user.firstName;
        this.lastName = user.lastName;
        this.imagePath = user.imagePath;
    }
}