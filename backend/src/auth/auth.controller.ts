import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ActivateAccountDto } from './dto/activate-account.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import { Public } from './public.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user and receive JWT access token' })
  @ApiResponse({ status: 200, description: 'Login successful with token and profile' })
  @ApiResponse({ status: 401, description: 'Invalid login credentials' })
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user profile' })
  @ApiResponse({ status: 200, description: 'Current user profile returned' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  async getProfile(@CurrentUser() user: any) {
    if (!user || !user.id) {
      throw new UnauthorizedException('Authentication required.');
    }
    return {
      success: true,
      user: this.authService.formatAuthenticatedUser(user),
    };
  }

  @Get('preferences')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get theme and language preferences for the authenticated user' })
  @ApiResponse({ status: 200, description: 'User preferences returned' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  async getPreferences(@CurrentUser() user: any) {
    if (!user || !user.id) {
      throw new UnauthorizedException('Authentication required.');
    }
    const userId = String(user.id);
    const preferences = await this.authService.getUserPreferences(userId);
    return {
      success: true,
      userId,
      preferences,
    };
  }

  @Patch('preferences')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update theme and language preferences for the authenticated user' })
  @ApiResponse({ status: 200, description: 'User preferences updated' })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  async updatePreferences(
    @CurrentUser() user: any,
    @Body() body: { theme?: string; language?: string },
  ) {
    if (!user || !user.id) {
      throw new UnauthorizedException('Authentication required.');
    }
    const userId = String(user.id);
    const preferences = await this.authService.updateUserPreferences(userId, body || {});
    return {
      success: true,
      userId,
      preferences,
    };
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'End current client session' })
  async logout() {
    return {
      success: true,
      message: 'Logged out successfully.',
    };
  }

  @Public()
  @Get('verify-activation-token')
  @ApiOperation({ summary: 'Validate a student account activation token' })
  @ApiQuery({ name: 'token', required: true, description: 'Student account activation token' })
  @ApiResponse({ status: 200, description: 'Token is valid, returns student profile' })
  @ApiResponse({ status: 400, description: 'Invalid or expired activation link' })
  async verifyActivationToken(@Query('token') token: string) {
    return this.authService.checkActivationToken(token);
  }

  @Public()
  @Post('activate-account')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate student account and set password using activation token' })
  @ApiResponse({ status: 200, description: 'Account activated successfully with auth token' })
  @ApiResponse({ status: 400, description: 'Invalid token or password requirements not met' })
  async activateAccount(@Body() body: ActivateAccountDto) {
    if (!body || !body.token || !body.newPassword) {
      throw new BadRequestException('Activation token and newPassword are required.');
    }
    return this.authService.activateAccount(body.token, body.newPassword);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset token' })
  @ApiResponse({ status: 200, description: 'Reset token dispatched or simulated' })
  @ApiResponse({ status: 400, description: 'Identifier missing or invalid' })
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    if (!body || !body.identifier) {
      throw new BadRequestException('Identifier is required.');
    }
    return this.authService.forgotPassword(body.identifier);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password with security token' })
  @ApiResponse({ status: 200, description: 'Password reset completed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid reset token or password' })
  async resetPassword(@Body() body: ResetPasswordDto) {
    if (!body || !body.resetToken || !body.newPassword) {
      throw new BadRequestException('Reset token and newPassword are required.');
    }
    return this.authService.resetPassword(body.resetToken, body.newPassword);
  }
}
