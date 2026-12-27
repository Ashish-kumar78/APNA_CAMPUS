import { Module } from '@nestjs/common';
import { AdmissionController } from './admission.controller';
import { AdmissionService } from './admission.service';
import { PrismaModule } from '../prisma/prisma.module';
import { PrivateDocumentStorageService } from '../common/storage/private-document-storage.service';
import { EmailService } from '../common/email/email.service';

@Module({
  imports: [PrismaModule],
  controllers: [AdmissionController],
  providers: [AdmissionService, PrivateDocumentStorageService, EmailService],
  exports: [AdmissionService, PrivateDocumentStorageService, EmailService],
})
export class AdmissionModule {}
