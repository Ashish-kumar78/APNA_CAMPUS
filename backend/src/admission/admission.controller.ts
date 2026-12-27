import { Controller, Get, Post, Patch, Body, Param, Query, Res, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { Response } from 'express';
import { Role } from '@prisma/client';
import { AdmissionService } from './admission.service';
import { CreateApplicantDto } from './dto/create-applicant.dto';
import { UpdateApplicantDto } from './dto/update-applicant.dto';
import { RejectApplicantDto } from './dto/reject-applicant.dto';
import { ApproveApplicantDto } from './dto/approve-applicant.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Public } from '../auth/public.decorator';
import { Permissions } from '../auth/permissions.decorator';
import { Roles } from '../auth/roles.decorator';

const ADMISSION_STAFF_ROLES = [Role.ADMISSIONS, Role.ADMIN, Role.PRINCIPAL, Role.MANAGEMENT, Role.SUPER_ADMIN] as const;

@ApiTags('Admissions & Intake')
@Controller('admission')
export class AdmissionController {
  constructor(private readonly admissionService: AdmissionService) {}

  // ==========================================
  // PUBLIC APPLICANT ENDPOINTS
  // ==========================================

  @Public()
  @Post('apply')
  @ApiOperation({ summary: 'Public candidate self-registration admission portal' })
  @ApiResponse({ status: 201, description: 'Application submitted successfully with tracking number' })
  async publicApply(@Body() body: CreateApplicantDto) {
    const applicant = await this.admissionService.createApplicant(body);
    return {
      success: true,
      message: `Application submitted successfully! Keep your Application No: ${applicant.applicationNo} safe for tracking.`,
      data: applicant,
    };
  }

  @Public()
  @Get('track/:applicationNo')
  @ApiOperation({ summary: 'Track real-time application status and clearance dossier' })
  @ApiParam({ name: 'applicationNo', example: 'APP-2026-0001' })
  async trackApplication(@Param('applicationNo') applicationNo: string) {
    const data = await this.admissionService.trackApplicant(applicationNo);
    return { success: true, data };
  }

  @Public()
  @Get('programmes')
  @ApiOperation({ summary: 'Public list of active institutional academic programmes (DB-backed)' })
  async getPublicProgrammes() {
    const programmes = await this.admissionService.getPublicProgrammes();
    return { success: true, data: programmes };
  }

  // ==========================================
  // PROTECTED ADMISSIONS DIRECTORATE ENDPOINTS
  // ==========================================

  @Get('meta/options')
  @UseGuards(JwtAuthGuard)
  @Roles(...ADMISSION_STAFF_ROLES, Role.HOD)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get DB-backed departments, programmes, semesters, sections, and academic years' })
  async getFormOptions() {
    const data = await this.admissionService.getAdmissionFormOptions();
    return { success: true, data };
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @Roles(...ADMISSION_STAFF_ROLES)
  @Permissions('admission.read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get admission pipeline statistics and conversion rate' })
  async getAdmissionStats() {
    const data = await this.admissionService.getAdmissionStats();
    return { success: true, data };
  }

  @Get('export')
  @UseGuards(JwtAuthGuard)
  @Roles(...ADMISSION_STAFF_ROLES)
  @Permissions('admission.read')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Export authorized admission records as CSV' })
  async exportApplicants(
    @Query('status') status: string | undefined,
    @Query('programmeId') programmeId: string | undefined,
    @Query('academicYear') academicYear: string | undefined,
    @Res() res: Response,
  ) {
    const csv = await this.admissionService.exportApplicantsCsv({ status, programmeId, academicYear });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="admissions_export.csv"');
    return res.status(200).send(csv);
  }

  @Get('applicants')
  @UseGuards(JwtAuthGuard)
  @Roles(...ADMISSION_STAFF_ROLES, Role.HOD)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Search and filter applicants by status, programme, or term' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'programmeId', required: false })
  @ApiQuery({ name: 'academicYear', required: false })
  async getApplicants(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('programmeId') programmeId?: string,
    @Query('academicYear') academicYear?: string,
  ) {
    const data = await this.admissionService.getApplicants({ search, status, programmeId, academicYear });
    return { success: true, count: data.length, data };
  }

  @Get('applicants/:id')
  @UseGuards(JwtAuthGuard)
  @Roles(...ADMISSION_STAFF_ROLES, Role.HOD)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get single applicant details' })
  async getApplicantById(@Param('id') id: string) {
    const data = await this.admissionService.getApplicantById(id);
    return { success: true, data };
  }

  @Post('applicants/draft')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Save admission application draft' })
  async saveDraft(@CurrentUser() user: any, @Body() body: any) {
    const actor = `${user.name || user.identifier} (${user.role})`;
    const data = await this.admissionService.saveDraftApplicant(body, actor);
    return { success: true, message: `Draft ${data.applicationNo} saved.`, data };
  }

  @Post('applicants')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Register a new applicant into admission system' })
  async createApplicant(@Body() body: CreateApplicantDto) {
    const applicant = await this.admissionService.createApplicant(body);
    return {
      success: true,
      message: `Applicant ${applicant.name} registered with App No: ${applicant.applicationNo}`,
      data: applicant,
    };
  }

  @Patch('applicants/:id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update student admission details' })
  async updateApplicant(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: UpdateApplicantDto,
  ) {
    const updaterName = `${user.name || user.identifier} (${user.role})`;
    const updated = await this.admissionService.updateApplicant(id, body, updaterName);
    return {
      success: true,
      message: `Student ${updated.name} (${updated.applicationNo}) admission details updated successfully.`,
      data: updated,
    };
  }

  @Post('applicants/:id/submit')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit draft or corrected application' })
  async submitApplication(@CurrentUser() user: any, @Param('id') id: string) {
    const actor = `${user.name || user.identifier} (${user.role})`;
    const data = await this.admissionService.transitionWorkflowState(id, 'SUBMITTED', actor, 'Application submitted');
    return { success: true, data };
  }

  @Patch('applicants/:id/review')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Move application into UNDER_REVIEW state' })
  async markUnderReview(@CurrentUser() user: any, @Param('id') id: string) {
    const actor = `${user.name || user.identifier} (${user.role})`;
    const data = await this.admissionService.transitionWorkflowState(id, 'UNDER_REVIEW', actor, 'Application under review');
    return { success: true, data };
  }

  @Post('applicants/:id/request-correction')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Request corrections from applicant with reason' })
  async requestCorrection(@CurrentUser() user: any, @Param('id') id: string, @Body() body: { reason: string }) {
    const actor = `${user.name || user.identifier} (${user.role})`;
    const data = await this.admissionService.transitionWorkflowState(id, 'CORRECTION_REQUIRED', actor, body?.reason);
    return { success: true, data };
  }

  @Post('applicants/:id/documents')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload validated admission document to private storage' })
  async uploadDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { docType: string; fileName: string; mimeType: string; dataUrl: string },
  ) {
    const actor = `${user.name || user.identifier} (${user.role})`;
    const data = await this.admissionService.uploadApplicantDocument(id, body, actor);
    return { success: true, message: 'Document uploaded securely.', data };
  }

  @Get('applicants/:id/documents/:docId/preview')
  @UseGuards(JwtAuthGuard)
  @Roles(...ADMISSION_STAFF_ROLES, Role.HOD)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Authorized private preview/download of admission document' })
  async previewDocument(@Param('id') id: string, @Param('docId') docId: string, @Res() res: Response) {
    const file = await this.admissionService.getApplicantDocumentPreview(id, docId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${file.fileName.replace(/"/g, '')}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(200).send(file.buffer);
  }

  @Patch('applicants/:id/documents/:docId/verify')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify or reject individual admission document' })
  async verifyDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Param('docId') docId: string,
    @Body() body: { decision: 'VERIFIED' | 'REJECTED'; reason?: string },
  ) {
    const actor = `${user.name || user.identifier} (${user.role})`;
    const data = await this.admissionService.verifyApplicantDocument(id, docId, body.decision, body.reason, actor);
    return { success: true, data };
  }

  @Patch('applicants/:id/verify')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify applicant academic documents and eligibility' })
  async verifyApplicant(@CurrentUser() user: any, @Param('id') id: string) {
    const verifierName = `${user.name || user.identifier} (${user.role})`;
    const updated = await this.admissionService.verifyApplicant(id, verifierName);
    return {
      success: true,
      message: `Applicant ${updated.applicationNo} marked as VERIFIED.`,
      data: updated,
    };
  }

  @Post('applicants/:id/reject')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reject an application with documented rationale' })
  async rejectApplicant(@CurrentUser() user: any, @Param('id') id: string, @Body() body: RejectApplicantDto) {
    const reviewerName = `${user.name || user.identifier} (${user.role})`;
    const updated = await this.admissionService.rejectApplicant(id, body?.reason, reviewerName);
    return {
      success: true,
      message: `Application ${updated.applicationNo} has been rejected.`,
      data: updated,
    };
  }

  @Post('applicants/:id/approve')
  @UseGuards(JwtAuthGuard)
  @Roles(...ADMISSION_STAFF_ROLES)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve admission and provision student account, enrollment and activation token' })
  async approveAndEnroll(@CurrentUser() user: any, @Param('id') id: string, @Body() body?: ApproveApplicantDto) {
    const approverName = `${user.name || user.identifier} (${user.role})`;
    return this.admissionService.approveAndEnroll(id, approverName, body?.password);
  }

  @Post('applicants/:id/resend-activation')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMISSIONS, Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Regenerate and resend single-use student activation link' })
  async resendActivation(@CurrentUser() user: any, @Param('id') id: string) {
    const actor = `${user.name || user.identifier} (${user.role})`;
    return this.admissionService.resendActivationLink(id, actor);
  }
}
