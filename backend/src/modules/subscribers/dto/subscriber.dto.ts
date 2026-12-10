import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination.dto.js';
import { ToBoolean } from '../../../common/utils/transform.util.js';

export class SubscribeDto {
  @ApiProperty({ example: '9876543210' })
  @IsString()
  @MaxLength(20)
  phone!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ enum: ['popup', 'footer', 'trip'] })
  @IsOptional()
  @IsIn(['popup', 'footer', 'trip'])
  source?: string;
}

export class ListSubscribersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Phone or name' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ description: 'false = only unsubscribed' })
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  active?: boolean;
}

export class UpdateSubscriberDto {
  @ApiProperty() @IsBoolean() subscribed!: boolean;
}
