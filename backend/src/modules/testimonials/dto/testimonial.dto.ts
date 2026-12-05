import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateTestimonialDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(100) authorName!: string;
  @ApiProperty() @IsString() @MaxLength(100) authorLocation!: string;
  @ApiProperty() @IsString() @MaxLength(150) tripTitle!: string;
  @ApiProperty() @IsString() @MinLength(10) @MaxLength(1000) quote!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() sortOrder?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isPublished?: boolean;
}

export class UpdateTestimonialDto extends PartialType(CreateTestimonialDto) {}
