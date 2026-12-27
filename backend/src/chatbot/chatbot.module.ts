import { Module } from '@nestjs/common';
import { ChatbotService } from './chatbot.service';
import { ChatbotController } from './chatbot.controller';
import { ChatbotRateLimiterService } from './chatbot-rate-limiter.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ReportsModule } from '../reports/reports.module';

@Module({
  imports: [PrismaModule, ReportsModule],
  controllers: [ChatbotController],
  providers: [ChatbotService, ChatbotRateLimiterService],
  exports: [ChatbotService],
})
export class ChatbotModule {}
