import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsObject,
  ValidateNested,
  IsIn,
  MaxLength,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ChatbotHistoryItemDto {
  @IsIn(['user', 'assistant'])
  role!: 'user' | 'assistant';

  @IsString()
  @MaxLength(2000)
  content!: string;
}

export class ChatbotContextDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  page?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  tab?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  branch?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  semester?: string;
}

export class ChatbotQueryDto {
  @ApiProperty({ description: 'User question for the campus assistant', maxLength: 600 })
  @IsString()
  @IsNotEmpty({ message: 'Message cannot be empty.' })
  @MaxLength(2000)
  message!: string;

  @ApiPropertyOptional({ type: [ChatbotHistoryItemDto], description: 'Bounded conversation history' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ChatbotHistoryItemDto)
  history?: ChatbotHistoryItemDto[];

  @ApiPropertyOptional({ type: ChatbotContextDto, description: 'Non-authoritative UI context' })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ChatbotContextDto)
  context?: ChatbotContextDto;
}

