import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class RequestOtpDto {
  @ApiProperty({
    example: '9876543210',
    description: 'Indian mobile number (WhatsApp)',
  })
  @IsString()
  @MaxLength(20)
  phone!: string;
}
