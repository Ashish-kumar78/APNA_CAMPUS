import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { normalizeRole } from '../rbac/rbac';
import { AttendanceService } from './attendance.service';

@ApiTags('Centralized Attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('sessions')
  async createSession(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (!['faculty', 'hod', 'admin', 'super_admin'].includes(role)) {
      throw new ForbiddenException('Only faculty or authorized staff can create attendance sessions.');
    }
    const data = await this.attendanceService.createOrOpenDraftSession(body, user);
    return { success: true, data };
  }

  @Get('sessions')
  async getSessions(
    @CurrentUser() user: any,
    @Query('department') department?: string,
    @Query('semester') semester?: string,
    @Query('section') section?: string,
    @Query('status') status?: string,
  ) {
    const role = normalizeRole(user.role);
    if (role === 'student') throw new ForbiddenException('Students cannot browse faculty sessions.');
    const facultyId = role === 'faculty' ? (user.faculty?.employeeId || user.identifier || user.id) : undefined;
    const scopedDept = role === 'hod' ? user.department : department;
    const data = await this.attendanceService.getSessions({ facultyId, department: scopedDept, semester, section, status });
    return { success: true, count: data.length, data };
  }

  @Get('sessions/:id')
  async getSessionById(@CurrentUser() user: any, @Param('id') id: string) {
    const role = normalizeRole(user.role);
    if (role === 'student') throw new ForbiddenException('Access denied.');
    const data = await this.attendanceService.getSessionById(id);
    return { success: true, data };
  }

  @Patch('sessions/:id/draft')
  async saveDraft(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (!['faculty', 'hod', 'admin', 'super_admin'].includes(role)) throw new ForbiddenException('Access denied.');
    const data = await this.attendanceService.saveDraft(id, body?.entries || [], body?.version, user);
    return { success: true, data };
  }

  @Post('sessions/:id/submit')
  @HttpCode(HttpStatus.OK)
  async submitSession(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (!['faculty', 'hod', 'admin', 'super_admin'].includes(role)) throw new ForbiddenException('Access denied.');
    const data = await this.attendanceService.submitSession(id, body?.requiredStudentIds, user);
    return { success: true, message: 'Attendance submitted.', data };
  }

  @Post('sessions/:id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelSession(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (!['faculty', 'hod', 'admin', 'super_admin'].includes(role)) throw new ForbiddenException('Access denied.');
    const data = await this.attendanceService.cancelSession(id, body?.reason || '', user);
    return { success: true, data };
  }

  @Get('student/summary')
  async getStudentSummary(@CurrentUser() user: any, @Query('studentId') studentId?: string) {
    const role = normalizeRole(user.role);
    const ownId = user.student?.id || user.student?.studentId || user.identifier;
    if (role === 'student') {
      if (studentId && studentId !== ownId && studentId !== user.identifier && studentId !== user.student?.studentId) {
        throw new ForbiddenException('Students can only view their own attendance.');
      }
      const data = await this.attendanceService.getStudentSummary(ownId);
      return { success: true, data };
    }
    const target = studentId || ownId;
    const data = await this.attendanceService.getStudentSummary(target);
    return { success: true, data };
  }

  private sameDepartment(a?: string, b?: string): boolean {
    const x = String(a || '').trim().toLowerCase();
    const y = String(b || '').trim().toLowerCase();
    if (!x || !y) return false;
    if (x === y || x.includes(y) || y.includes(x)) return true;
    return (
      (x.includes('computer science') && y === 'cse') ||
      (y.includes('computer science') && x === 'cse') ||
      (x.includes('electronics') && y === 'ece') ||
      (y.includes('electronics') && x === 'ece')
    );
  }

  @Get('department/summary')
  async getDepartmentSummary(@CurrentUser() user: any, @Query('department') department?: string) {
    const role = normalizeRole(user.role);
    if (!['hod', 'principal', 'management', 'admin', 'super_admin'].includes(role)) {
      throw new ForbiddenException('Access denied.');
    }
    if (role === 'hod' && department && !this.sameDepartment(user.department, department)) {
      throw new ForbiddenException('HOD can only view attendance for their assigned department.');
    }
    const dept = role === 'hod' ? (department || user.department) : (department || user.department || '');
    const data = await this.attendanceService.getDepartmentSummary(dept);
    return { success: true, data };
  }

  @Get('institution/summary')
  async getInstitutionSummary(@CurrentUser() user: any) {
    const role = normalizeRole(user.role);
    if (!['principal', 'management', 'admin', 'super_admin'].includes(role)) {
      throw new ForbiddenException('Access denied.');
    }
    const data = await this.attendanceService.getInstitutionSummary();
    return { success: true, data };
  }

  @Post('corrections')
  async createCorrection(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    const studentId = role === 'student' ? (user.student?.id || user.student?.studentId || user.identifier) : body.studentId;
    const data = await this.attendanceService.createCorrectionRequest({ ...body, studentId }, user);
    return { success: true, data };
  }

  @Get('corrections')
  async getCorrections(@CurrentUser() user: any, @Query('status') status?: string) {
    const role = normalizeRole(user.role);
    const studentId = role === 'student' ? (user.student?.id || user.student?.studentId || user.identifier) : undefined;
    const data = await this.attendanceService.getCorrectionRequests({ studentId, status });
    return { success: true, count: data.length, data };
  }

  @Patch('corrections/:id/decision')
  async decideCorrection(@CurrentUser() user: any, @Param('id') id: string, @Body() body: { decision: 'APPROVED' | 'REJECTED'; decisionNotes?: string }) {
    const role = normalizeRole(user.role);
    if (!['faculty', 'hod', 'admin', 'super_admin'].includes(role)) throw new ForbiddenException('Access denied.');
    const data = await this.attendanceService.decideCorrection(id, body.decision, body.decisionNotes || '', user);
    return { success: true, data };
  }

  @Get('export')
  async exportCsv(@CurrentUser() user: any, @Query('department') department?: string) {
    const role = normalizeRole(user.role);
    if (!['hod', 'principal', 'management', 'admin', 'super_admin'].includes(role)) throw new ForbiddenException('Access denied.');
    const dept = role === 'hod' ? user.department : department;
    const csv = await this.attendanceService.exportAttendanceCsv(dept);
    return { success: true, fileName: `attendance-${new Date().toISOString().slice(0, 10)}.csv`, csv };
  }
}

