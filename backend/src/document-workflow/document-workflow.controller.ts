import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { PermissionsGuard } from '../auth/permissions.guard';
import { Roles } from '../auth/roles.decorator';
import { Permissions } from '../auth/permissions.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { DocumentWorkflowService } from './document-workflow.service';

@ApiTags('Document Workflow')
@Controller('documents')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@ApiBearerAuth()
export class DocumentWorkflowController {
  constructor(private readonly service: DocumentWorkflowService) {}

  @Post('submit')
  @Permissions('documents.read')
  @ApiOperation({ summary: 'Submit a new document for verification and queue routing' })
  async submitDocument(@CurrentUser() user: any, @Body() body: any) {
    if (!body?.title || !body?.category) {
      throw new BadRequestException('Document title and category are required.');
    }
    // Never allow client callers to spoof ownerUserId, status, or accessPolicy
    const result = await this.service.submitDocument({
      ownerUserId: user.id,
      title: body.title,
      category: body.category,
      purpose: body.purpose,
      relatedEntityType: body.relatedEntityType || 'STUDENT',
      relatedEntityId: user.id,
      storageReference: body.storageReference,
      originalFileName: body.originalFileName,
      status: 'PENDING_VERIFICATION',
    });

    return { success: true, data: result };
  }

  @Get('queue')
  @Roles(
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.PRINCIPAL,
    Role.HOD,
    Role.ACCOUNTS,
    Role.ADMISSIONS,
  )
  @Permissions('documents.read')
  @ApiOperation({ summary: 'List documents in the current verification queue' })
  async getQueue(
    @CurrentUser() user: any,
    @Query('status') status?: string,
    @Query('category') category?: string,
  ) {
    const result = await this.service.getQueue({
      verifierUserId: user.id,
      verifierRole: user.role,
      category,
      status,
    });

    return { success: true, count: result.length, data: result };
  }

  @Patch(':id/review')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.PRINCIPAL, Role.HOD, Role.ACCOUNTS)
  @Permissions('documents.manage')
  @ApiOperation({ summary: 'Approve, reject, request correction, or escalate a document' })
  async reviewDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    const result = await this.service.reviewDocument({
      documentId: id,
      reviewerUserId: user.id,
      action: body.action,
      reason: body.reason,
      nextVerifierUserId: body.nextVerifierUserId,
    });

    return { success: true, data: result };
  }

  @Post('approvals')
  @Roles(
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.PRINCIPAL,
    Role.HOD,
    Role.ACCOUNTS,
    Role.MANAGEMENT,
  )
  @Permissions('documents.manage')
  @ApiOperation({ summary: 'Create a shared approval workflow record for a business request' })
  async createApprovalWorkflow(@CurrentUser() user: any, @Body() body: any) {
    const result = await this.service.createApprovalWorkflow({
      workflowType: body.workflowType,
      linkedEntityType: body.linkedEntityType,
      linkedEntityId: body.linkedEntityId,
      ownerUserId: user.id,
      currentApproverUserId: body.currentApproverUserId,
      currentApproverRole: body.currentApproverRole,
      threshold: body.threshold,
      dueAt: body.dueAt ? new Date(body.dueAt) : null,
      documentId: body.documentId,
    });

    return { success: true, data: result };
  }

  @Patch('approvals/:id/resolve')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.PRINCIPAL, Role.HOD, Role.MANAGEMENT)
  @Permissions('documents.manage')
  @ApiOperation({ summary: 'Resolve a shared approval workflow' })
  async resolveApprovalWorkflow(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
  ) {
    const result = await this.service.resolveApprovalWorkflow({
      workflowId: id,
      actorUserId: user.id,
      action: body.action,
      note: body.note,
    });

    return { success: true, data: result };
  }
}
