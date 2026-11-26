import { IsBoolean, IsOptional, IsString, MinLength } from "class-validator";
import { Transform } from 'class-transformer';

export class UpdateUserDto {
    @IsString()
    @MinLength(2)
    @IsOptional()
    firstName?: string;

    @IsString()
    @MinLength(2)
    @IsOptional()
    lastName?: string;

    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    @IsBoolean()
    removeImage?: boolean;
}