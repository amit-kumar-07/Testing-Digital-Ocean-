// ════════════════════════════════════════════════════════════
//  Leave DTOs — class-validator decorated
// ════════════════════════════════════════════════════════════

import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  MaxLength,
} from 'class-validator';

export enum LeaveTypeDto {
  SICK = 'SICK',
  PERSONAL = 'PERSONAL',
  VACATION = 'VACATION',
  EMERGENCY = 'EMERGENCY',
  OTHER = 'OTHER',
}

export class CreateLeaveRequestDto {
  @IsEnum(LeaveTypeDto)
  type!: LeaveTypeDto;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class ReviewLeaveDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
