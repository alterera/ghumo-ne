import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { PaymentMethod } from '../../../generated/prisma/enums.js';

/** A payment received outside the website (UPI to our number, bank transfer, cash). */
export class RecordPaymentDto {
  @ApiProperty({
    example: 500000,
    description: 'Amount in paise (₹5,000 = 500000)',
  })
  @IsInt()
  @Min(100)
  amountPaise!: number;

  @ApiProperty({ enum: PaymentMethod })
  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  @ApiPropertyOptional({ description: 'UTR / transaction id / receipt number' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;

  @ApiPropertyOptional({ example: '2026-12-05T10:30:00+05:30' })
  @IsOptional()
  @IsDateString()
  paidAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @ApiPropertyOptional({
    description: 'Also confirm the booking if it is pending',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  confirmBooking?: boolean;
}
