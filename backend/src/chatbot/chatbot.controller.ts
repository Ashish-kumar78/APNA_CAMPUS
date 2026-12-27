import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  UnauthorizedException,
  BadRequestException,
  HttpException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ChatbotService } from './chatbot.service';
import { ChatbotRateLimiterService } from './chatbot-rate-limiter.service';
import { ChatbotQueryDto } from './dto/chatbot-query.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import { Public } from '../auth/public.decorator';
import { Permissions } from '../auth/permissions.decorator';

@ApiTags('AI Campus Assistant')
@Controller('chatbot')
export class ChatbotController {
  private readonly logger = new Logger(ChatbotController.name);

  constructor(
    private readonly chatbotService: ChatbotService,
    private readonly rateLimiter: ChatbotRateLimiterService,
  ) {}

  @Post('query')
  @ApiBearerAuth()
  @Permissions('chatbot.query')
  @ApiOperation({ summary: 'Send question to AI Campus Assistant with verified JWT identity and RBAC' })
  @ApiResponse({ status: 200, description: 'AI response with scoped data or safe guidance' })
  @ApiResponse({ status: 400, description: 'Invalid or oversized message' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  @ApiResponse({ status: 403, description: 'Role not permitted to query chatbot' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  async query(
    @CurrentUser() user: any,
    @Body() body: ChatbotQueryDto,
  ) {
    if (!user || !user.id || !user.role) {
      throw new UnauthorizedException('Authentication required to query the AI Campus Assistant.');
    }

    if (!body || typeof body.message !== 'string' || !body.message.trim()) {
      throw new BadRequestException('Please enter a valid non-empty message.');
    }

    // Per-user sliding window throttling
    this.rateLimiter.assertAllowed(String(user.id));

    // Never trust any client-supplied user/role/id — strictly use verified DB user from JWT
    const resolvedUser = {
      id: user.id,
      identifier: user.identifier,
      email: user.email,
      role: String(user.role).toLowerCase(),
      roleEnum: user.role,
      name: user.name,
      department: user.department,
      assignedHostel: user.assignedHostel || null,
      student: user.student || null,
      faculty: user.faculty || null,
      hod: user.hod || null,
    };

    try {
      return await this.chatbotService.processQuery(
        body.message,
        Array.isArray(body.history) ? body.history : [],
        body.context || {},
        resolvedUser,
      );
    } catch (err: any) {
      if (err instanceof HttpException) {
        throw err;
      }
      // Never expose internal stack traces or raw DB error details
      this.logger.warn(`Chatbot request failed for role=${resolvedUser.role}: ${err?.name || 'Error'}`);
      return {
        success: true,
        source: 'data-unavailable',
        reply: 'The requested campus service is temporarily unavailable. Please try again shortly or open the corresponding portal module.',
        suggestions: this.chatbotService.getSuggestedPrompts(resolvedUser.role, body.context?.page),
      };
    }
  }

  @Public()
  @Get('suggestions')
  @ApiOperation({ summary: 'Get role and page-specific suggested questions (non-sensitive)' })
  async getSuggestions(
    @Query('role') role?: string,
    @Query('page') page?: string,
  ) {
    return this.chatbotService.getSuggestedPrompts(role, page);
  }
}
