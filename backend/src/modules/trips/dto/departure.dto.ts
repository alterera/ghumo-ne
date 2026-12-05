import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { DepartureStatus } from '../../../generated/prisma/enums.js';

export class CreateDepartureDto {
  @ApiProperty({ example: '2026-12-20' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate must be YYYY-MM-DD' })
  startDate!: string;

  @ApiProperty({ example: 16 })
  @IsInt()
  @Min(1)
  @Max(500)
  seatsTotal!: number;

  @ApiPropertyOptional({ description: 'Overrides the trip price, in paise' })
  @IsOptional()
  @IsInt()
  @Min(100)
  pricePaise?: number;
}

export class UpdateDepartureDto {
  @ApiPropertyOptional({ example: '2026-12-20' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate must be YYYY-MM-DD' })
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  seatsTotal?: number;

  @ApiPropertyOptional({
    nullable: true,
    description: 'null clears the override',
  })
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(100)
  pricePaise?: number | null;

  @ApiPropertyOptional({ enum: DepartureStatus })
  @IsOptional()
  @IsEnum(DepartureStatus)
  status?: DepartureStatus;
}
