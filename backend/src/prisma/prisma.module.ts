import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { AuditLoggerService } from '../common/audit-logger.service';

@Global()
@Module({
  providers: [PrismaService, AuditLoggerService],
  exports: [PrismaService, AuditLoggerService],
})
export class PrismaModule {}
