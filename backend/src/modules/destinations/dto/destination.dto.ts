import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateDestinationDto {
  @ApiProperty({ example: 'meghalaya' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase words joined by hyphens',
  })
  @MaxLength(80)
  slug!: string;

  @ApiProperty({ example: 'Meghalaya' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiProperty({ example: 'India' })
  @IsString()
  @MaxLength(80)
  region!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  blurb!: string;

  @ApiProperty()
  @IsString()
  @MaxLength(5000)
  description!: string;

  @ApiProperty({
    example: 'https://assets.ghumone.com/uploads/2026/12/meghalaya.jpg',
  })
  @IsString()
  @MaxLength(500)
  imageUrl!: string;

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  mapX?: number;

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  mapY?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;
}

export class UpdateDestinationDto extends PartialType(CreateDestinationDto) {}
