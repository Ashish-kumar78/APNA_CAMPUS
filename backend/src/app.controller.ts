import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from './auth/public.decorator';
import { PrismaService } from './prisma/prisma.service';

@ApiTags('System')
@Public()
@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}
  @Get()
  @ApiOperation({ summary: 'Root API Status' })
  @ApiResponse({ status: 200, description: 'API is operational' })
  root() {
    return {
      status: 'ok',
      success: true,
      message: 'Apna Campus (CollegeFlow) NestJS API is operational.',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      api: '/api',
      docs: '/api/docs',
    };
  }

  @Get('api')
  @ApiOperation({ summary: 'API Base Status' })
  @ApiResponse({ status: 200, description: 'API is operational' })
  apiRoot() {
    return {
      status: 'ok',
      success: true,
      message: 'Apna Campus (CollegeFlow) NestJS API is operational.',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      docs: '/api/docs',
    };
  }

  @Get('health')
  @ApiOperation({ summary: 'Service Health Endpoint' })
  @ApiResponse({ status: 200, description: 'Service health check passed' })
  health() {
    return {
      status: 'ok',
      success: true,
      message: 'Apna Campus (CollegeFlow) NestJS API is healthy.',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('api/health')
  @ApiOperation({ summary: 'API Health Endpoint' })
  @ApiResponse({ status: 200, description: 'API health check passed' })
  apiHealth() {
    return {
      status: 'ok',
      success: true,
      message: 'Apna Campus (CollegeFlow) NestJS API is healthy.',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health/db')
  @ApiOperation({ summary: 'Database Readiness Check' })
  @ApiResponse({ status: 200, description: 'Database is reachable' })
  @ApiResponse({ status: 503, description: 'Database is unreachable' })
  async dbHealth() {
    const readiness = await this.prisma.checkReadiness();
    if (!readiness.ready) {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'unavailable',
        latencyMs: readiness.latencyMs,
        timestamp: new Date().toISOString(),
      });
    }
    return {
      status: 'ok',
      database: 'ready',
      latencyMs: readiness.latencyMs,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('api/health/db')
  @ApiOperation({ summary: 'API Database Readiness Check' })
  async apiDbHealth() {
    return this.dbHealth();
  }
}


