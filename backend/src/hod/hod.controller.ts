import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { HodService } from './hod.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { normalizeRole } from '../rbac/rbac';

@ApiTags('HOD Academic Governance')
@Controller('hod')
@UseGuards(JwtAuthGuard)
@Roles(Role.HOD, Role.PRINCIPAL, Role.MANAGEMENT, Role.ADMIN, Role.SUPER_ADMIN)
@ApiBearerAuth()
export class HodController {
  constructor(private readonly hodService: HodService) {}

  private checkHodAccess(user: any) {
    const role = normalizeRole(user.role);
    const authorized = ['super_admin', 'principal', 'management', 'hod', 'admin'];
    if (!authorized.includes(role)) {
      throw new ForbiddenException(`Access denied. Role ${user.role} is not authorized for HOD Department Governance.`);
    }
    return role;
  }

  private resolveScopedDept(user: any, requestedDept?: string): string {
    const role = this.checkHodAccess(user);
    if (role === 'hod') {
      if (!user.department) {
        throw new ForbiddenException('HOD account has no assigned department.');
      }
      if (requestedDept && requestedDept.trim().toLowerCase() !== user.department.trim().toLowerCase()) {
        // Allow short code match if user.department is full name (e.g. CSE <-> Computer Science & Engineering)
        const reqLc = requestedDept.trim().toLowerCase();
        const userLc = user.department.trim().toLowerCase();
        const sameCode =
          (userLc.includes('computer science') && reqLc === 'cse') ||
          (userLc.includes('electronics') && reqLc === 'ece') ||
          (userLc.includes('electrical') && reqLc === 'ee') ||
          (userLc.includes('mechanical') && reqLc === 'me') ||
          (userLc.includes('civil') && reqLc === 'ce') ||
          (reqLc.includes('computer science') && userLc === 'cse') ||
          (reqLc.includes('electronics') && userLc === 'ece');
        if (!sameCode) {
          throw new ForbiddenException('Access denied. HOD can only access their assigned department.');
        }
      }
      return user.department;
    }
    return requestedDept || user.department || '';
  }

  @Get('faculty')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get real database-backed faculty directory scoped to department' })
  async getDepartmentFaculty(@CurrentUser() user: any, @Query('deptCode') deptCode?: string) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getDepartmentFacultyDirectory(dept);
  }

  @Get('unassigned-offerings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get course offerings without assigned faculty scoped to department' })
  async getUnassignedOfferings(@CurrentUser() user: any, @Query('deptCode') deptCode?: string) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getUnassignedOfferings(dept);
  }

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get real-time department command centre KPIs and analytics' })
  async getDashboard(@CurrentUser() user: any, @Query('deptCode') deptCode?: string) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getDashboard(dept);
  }

  @Get('approval-queue')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get continuous internal assessment approval queue' })
  async getApprovalQueue(@CurrentUser() user: any) {
    this.checkHodAccess(user);
    return this.hodService.getApprovalQueue();
  }

  @Post('approve')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Approve marks submission' })
  async approveMarks(@CurrentUser() user: any, @Body() body: { id: string }) {
    this.checkHodAccess(user);
    return this.hodService.approveMarks(body.id, user.name || user.identifier);
  }

  @Post('reject')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Reject marks submission with mandatory reason' })
  async rejectMarks(@CurrentUser() user: any, @Body() body: { id: string; rejectionReason: string }) {
    this.checkHodAccess(user);
    return this.hodService.rejectMarks(body.id, body.rejectionReason, user.name || user.identifier);
  }

  @Post('unlock')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Controlled reopening of approved marks register' })
  async unlockMarks(@CurrentUser() user: any, @Body() body: { id: string; reason?: string }) {
    this.checkHodAccess(user);
    return this.hodService.unlockMarks(body.id, body.reason, user.name || user.identifier);
  }

  @Get('at-risk')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get department at-risk students registry' })
  async getAtRiskStudents(@CurrentUser() user: any) {
    this.checkHodAccess(user);
    return this.hodService.getAtRiskStudents();
  }

  @Post('interventions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Log student remedial intervention' })
  async logIntervention(@CurrentUser() user: any, @Body() body: any) {
    this.checkHodAccess(user);
    return this.hodService.logIntervention(body, user.name || user.identifier);
  }

  @Post('interventions/bulk-dispatch')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bulk dispatch remedial mentoring notices' })
  async bulkDispatchNotices(@CurrentUser() user: any, @Body() body: { count?: number }) {
    this.checkHodAccess(user);
    return this.hodService.bulkDispatchNotices(body.count || 3, user.name || user.identifier);
  }

  @Get('audit-logs')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get department governance audit trail' })
  async getAuditLogs(@CurrentUser() user: any) {
    this.checkHodAccess(user);
    return this.hodService.getAuditLogs();
  }

  @Get('academic-structure')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get department academic structure (Courses, Degrees, Branches, Semesters)' })
  async getAcademicStructure(@CurrentUser() user: any, @Query('deptCode') deptCode?: string) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getAcademicStructure(dept);
  }

  @Get('batches-sections')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get batches, sections and assigned class coordinators' })
  async getBatchesAndSections(@CurrentUser() user: any, @Query('deptCode') deptCode?: string) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getBatchesAndSections(dept);
  }

  @Post('allocate-advisor')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Allocate a faculty member as Class Advisor for a section' })
  async allocateClassAdvisor(@CurrentUser() user: any, @Body() body: any) {
    this.resolveScopedDept(user, body?.deptCode || body?.department);
    return this.hodService.allocateClassAdvisor(body, user.name || user.identifier);
  }

  @Get('faculty-workload')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get department faculty teaching workload distribution' })
  async getFacultyWorkload(@CurrentUser() user: any, @Query('deptCode') deptCode?: string) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getFacultyWorkload(dept);
  }

  @Get('attendance-monitoring')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get department-wide attendance monitoring across sections' })
  async getAttendanceMonitoring(@CurrentUser() user: any, @Query('deptCode') deptCode?: string) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getAttendanceMonitoring(dept);
  }

  @Get('academic-performance')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get department academic performance and pass percentage statistics' })
  async getAcademicPerformance(@CurrentUser() user: any, @Query('deptCode') deptCode?: string) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getAcademicPerformance(dept);
  }

  @Get('faculty-allocations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get faculty subject & section allocations with multi-level filtering' })
  async getFacultyAllocations(
    @CurrentUser() user: any,
    @Query('deptCode') deptCode?: string,
    @Query('semester') semester?: string,
    @Query('section') section?: string,
    @Query('academicYear') academicYear?: string,
    @Query('subjectCode') subjectCode?: string,
  ) {
    const dept = this.resolveScopedDept(user, deptCode);
    return this.hodService.getFacultyAllocations(dept, {
      semester,
      section,
      academicYear,
      subjectCode,
    });
  }

  @Post('faculty-allocations')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Allocate existing faculty to existing subject and section' })
  async allocateFacultySubject(@CurrentUser() user: any, @Body() body: any) {
    const dept = this.resolveScopedDept(user, body?.deptCode || body?.department);
    return this.hodService.allocateFacultySubject({ ...body, department: body?.department || dept }, user.name || user.identifier);
  }
}
