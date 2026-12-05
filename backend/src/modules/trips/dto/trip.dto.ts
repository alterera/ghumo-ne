import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  TripDifficulty,
  TripStatus,
  TripType,
} from '../../../generated/prisma/enums.js';
import { ToBoolean } from '../../../common/utils/transform.util.js';
import { CreateDepartureDto } from './departure.dto.js';

export class ItineraryDayDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  @Max(60)
  dayNumber!: number;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title!: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  @MaxLength(3000)
  description!: string;

  @ApiPropertyOptional({ example: ['Breakfast', 'Dinner'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  meals: string[] = [];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  stay?: string;
}

export class TripImageDto {
  @ApiProperty()
  @IsString()
  @MaxLength(500)
  url!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  alt!: string;
}

export class TripFaqDto {
  @ApiProperty()
  @IsString()
  @MaxLength(300)
  question!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(2000)
  answer!: string;
}

export class CreateTripDto {
  @ApiPropertyOptional({ description: 'Generated from the title when omitted' })
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase words joined by hyphens',
  })
  @MaxLength(80)
  slug?: string;

  @ApiProperty() @IsString() @MinLength(3) @MaxLength(150) title!: string;
  @ApiProperty() @IsString() @MaxLength(200) tagline!: string;
  @ApiProperty() @IsString() @MinLength(20) @MaxLength(3000) summary!: string;

  @ApiProperty({ enum: TripType }) @IsEnum(TripType) type!: TripType;
  @ApiProperty() @IsInt() @Min(1) @Max(60) durationDays!: number;
  @ApiProperty() @IsInt() @Min(0) @Max(60) durationNights!: number;
  @ApiProperty({ enum: TripDifficulty })
  @IsEnum(TripDifficulty)
  difficulty!: TripDifficulty;
  @ApiProperty({ example: '8–16 people' })
  @IsString()
  @MaxLength(60)
  groupSize!: string;

  @ApiProperty({
    example: 1299900,
    description: 'Price per person in paise (₹12,999 = 1299900)',
  })
  @IsInt()
  @Min(100)
  basePricePaise!: number;

  @ApiProperty() @IsString() @MaxLength(150) startPoint!: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  highlights: string[] = [];
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(40)
  inclusions: string[] = [];
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(40)
  exclusions: string[] = [];
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20)
  documents: string[] = [];

  @ApiPropertyOptional() @IsOptional() @IsBoolean() isFeatured?: boolean;
  @ApiPropertyOptional({ enum: TripStatus })
  @IsOptional()
  @IsEnum(TripStatus)
  status?: TripStatus;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(70)
  seoTitle?: string;
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(170)
  seoDescription?: string;

  @ApiProperty({
    type: [String],
    example: ['meghalaya'],
    description: 'First one is the primary destination',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  destinationSlugs!: string[];

  @ApiPropertyOptional({ type: [ItineraryDayDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItineraryDayDto)
  itinerary: ItineraryDayDto[] = [];

  @ApiPropertyOptional({ type: [TripImageDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => TripImageDto)
  images: TripImageDto[] = [];

  @ApiPropertyOptional({ type: [TripFaqDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => TripFaqDto)
  faqs: TripFaqDto[] = [];

  @ApiPropertyOptional({ type: [CreateDepartureDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CreateDepartureDto)
  departures: CreateDepartureDto[] = [];
}

/** Arrays (itinerary, images, faqs, destinations) replace the existing ones when sent. */
export class UpdateTripDto extends PartialType(
  OmitType(CreateTripDto, ['departures'] as const),
) {}

export class ListTripsQueryDto {
  @ApiPropertyOptional({ enum: TripType })
  @IsOptional()
  @IsEnum(TripType)
  type?: TripType;
  @ApiPropertyOptional({ example: 'meghalaya' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  destination?: string;
  @ApiPropertyOptional({ enum: TripDifficulty })
  @IsOptional()
  @IsEnum(TripDifficulty)
  difficulty?: TripDifficulty;

  @ApiPropertyOptional({
    example: '2026-12',
    description: 'Only trips with a departure in this month',
  })
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  month?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  featured?: boolean;
}
