import {
  IsString,
  IsOptional,
  IsDateString,
  IsEnum,
  IsArray,
} from 'class-validator';

export class CreateBookingDto {
  @IsString() salonId!: string;
  @IsOptional() @IsString() barberId?: string;
  @IsString() serviceId!: string;
  @IsOptional() @IsArray() @IsString({ each: true }) serviceIds?: string[];
  @IsDateString() scheduledAt!: string;
  @IsOptional() @IsString() notes?: string;
}

export class CancelBookingDto {
  @IsOptional() @IsString() reason?: string;
}

export class CheckInDto {
  @IsOptional() @IsString() verificationCode?: string;
}
