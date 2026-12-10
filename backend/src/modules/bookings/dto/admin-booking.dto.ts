import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto.js';
import { BookingStatus } from '../../../generated/prisma/enums.js';
import { CreateBookingDto } from './create-booking.dto.js';

/** A booking taken over WhatsApp or phone and entered by the team. */
export class AdminCreateBookingDto extends CreateBookingDto {
  @ApiProperty({ example: '9876543210' })
  @IsString()
  @MaxLength(20)
  phone!: string;

  @ApiProperty({ enum: ['WHATSAPP', 'ADMIN'] })
  @IsIn(['WHATSAPP', 'ADMIN'])
  source!: 'WHATSAPP' | 'ADMIN';

  @ApiPropertyOptional({ description: 'Negotiated price per person, in paise' })
  @IsOptional()
  @IsInt()
  @Min(0)
  unitPricePaise?: number;

  @ApiPropertyOptional({
    description: 'Confirm immediately instead of holding as pending',
  })
  @IsOptional()
  @IsBoolean()
  confirm?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  internalNotes?: string;
}

export class UpdateBookingStatusDto {
  @ApiProperty({ enum: ['CONFIRMED', 'CANCELLED', 'COMPLETED'] })
  @IsIn(['CONFIRMED', 'CANCELLED', 'COMPLETED'])
  status!: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}

export class UpdateBookingNotesDto {
  @ApiProperty() @IsString() @MaxLength(2000) internalNotes!: string;
}

export class ListBookingsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: BookingStatus })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;

  @ApiPropertyOptional() @IsOptional() @IsUUID() departureId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() tripId?: string;

  @ApiPropertyOptional({ description: 'Reference, phone, name or trip title' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Departures on or after',
  })
  @IsOptional()
  @Type(() => String)
  @IsString()
  from?: string;
}
