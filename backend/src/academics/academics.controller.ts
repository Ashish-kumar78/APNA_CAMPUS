import { Controller, Get, Post, Put, Patch, Delete, Body, Param, Query, UseGuards, ForbiddenException, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AcademicsService } from './academics.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { normalizeRole } from '../rbac/rbac';

@ApiTags('Academics')
@Controller('academics')
export class AcademicsController {
  constructor(private readonly academicsService: AcademicsService) {}

  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get real aggregate academic structure dashboard KPIs' })
  async getAcademicDashboard() {
    const data = await this.academicsService.getAcademicDashboard();
    return { success: true, data };
  }

  @Get('history')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get academic structure & promotion audit history' })
  async getAcademicHistory() {
    const data = await this.academicsService.getAcademicHistory();
    return { success: true, data };
  }

  @Patch('academic-years/:id/activate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Activate academic session (preserves historical sessions)' })
  async activateAcademicYear(@CurrentUser() user: any, @Param('id') id: string) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') {
      throw new ForbiddenException('Access denied.');
    }
    const data = await this.academicsService.activateAcademicYear(id, user.name || user.identifier);
    return { success: true, message: `Session ${data.year} activated.`, data };
  }

  @Post('semesters')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create semester definition' })
  async createSemester(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.createSemester(body);
    return { success: true, data };
  }

  @Put('semesters/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update semester definition' })
  async updateSemester(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.updateSemester(id, body);
    return { success: true, data };
  }

  @Post('sections')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create academic section' })
  async createSection(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin' && role !== 'hod') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.createSection(body);
    return { success: true, data };
  }

  @Put('sections/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update academic section or class advisor' })
  async updateSection(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin' && role !== 'hod') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.updateSection(id, body);
    return { success: true, data };
  }

  @Get('subjects/export')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Export subject catalogue as CSV' })
  async exportSubjectsCsv(@Query('department') department?: string, @Query('semester') semester?: string) {
    const csv = await this.academicsService.exportSubjectsCsv(department, semester);
    return { success: true, fileName: `subjects-${new Date().toISOString().slice(0, 10)}.csv`, csv };
  }

  @Post('enrollments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enroll student in academic semester & section (duplicate-safe)' })
  async createEnrollment(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin' && role !== 'hod') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.createEnrollmentRecord(body);
    return { success: true, data };
  }

  @Post('progression/preview')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Preview semester promotion candidates without modifying records' })
  async previewPromotion(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin' && role !== 'hod') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.previewSemesterPromotion(body);
    return { success: true, data };
  }

  // ==========================================
  // PHASE 1.3B — BRANCHES, ADMISSION BATCHES & CURRICULUM VERSIONING
  // ==========================================
  @Get('branches')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getBranches(@Query('departmentCode') departmentCode?: string) {
    const data = await this.academicsService.getBranches(departmentCode);
    return { success: true, count: data.length, data };
  }

  @Post('branches')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async createBranch(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.createBranch(body);
    return { success: true, data };
  }

  @Put('branches/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async updateBranch(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.updateBranch(id, body);
    return { success: true, data };
  }

  @Get('batches')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getAdmissionBatches(@Query('branchId') branchId?: string, @Query('programmeId') programmeId?: string) {
    const data = await this.academicsService.getAdmissionBatches({ branchId, programmeId });
    return { success: true, count: data.length, data };
  }

  @Post('batches')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async createAdmissionBatch(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.createAdmissionBatch(body);
    return { success: true, data };
  }

  @Put('batches/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async updateAdmissionBatch(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.updateAdmissionBatch(id, body);
    return { success: true, data };
  }

  @Get('curricula')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async getCurricula() {
    const data = await this.academicsService.getCurricula();
    return { success: true, count: data.length, data };
  }

  @Post('curricula')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async createCurriculum(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.createCurriculum(body);
    return { success: true, data };
  }

  @Post('curricula/:id/versions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async createCurriculumVersion(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.createCurriculumVersion(id, body);
    return { success: true, data };
  }

  @Post('curriculum-versions/:id/subjects')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async addCurriculumSubject(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.addCurriculumSubject(id, body);
    return { success: true, data };
  }

  @Patch('curriculum-versions/:id/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async transitionCurriculumVersionStatus(@CurrentUser() user: any, @Param('id') id: string, @Body() body: { status: string }) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.transitionCurriculumVersionStatus(id, body?.status, user.name || user.identifier);
    return { success: true, data };
  }

  @Post('curriculum-versions/:id/duplicate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async duplicateCurriculumVersion(@CurrentUser() user: any, @Param('id') id: string, @Body() body: { versionLabel: string; regulationYear?: number }) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') throw new ForbiddenException('Access denied.');
    const data = await this.academicsService.duplicateCurriculumVersion(id, body?.versionLabel, body?.regulationYear);
    return { success: true, data };
  }

  @Get('departments')
  @ApiOperation({ summary: 'Get all college departments' })
  async getDepartments() {
    const data = await this.academicsService.getDepartments();
    return { success: true, count: data.length, data };
  }

  @Post('departments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create new department (Super Admin & Admin only)' })
  async createDepartment(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') {
      throw new ForbiddenException('Access denied. Only System Administrator can establish academic departments.');
    }
    const dept = await this.academicsService.createDepartment(body);
    return { success: true, message: `Department ${dept.name} created.`, data: dept };
  }

  @Put('departments/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update department (Super Admin & Admin only)' })
  async updateDepartment(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') {
      throw new ForbiddenException('Access denied. Only System Administrator can modify academic departments.');
    }
    const dept = await this.academicsService.updateDepartment(id, body);
    return { success: true, message: `Department ${dept.name} updated.`, data: dept };
  }

  @Delete('departments/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete department (Super Admin only)' })
  async deleteDepartment(@CurrentUser() user: any, @Param('id') id: string) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin') {
      throw new ForbiddenException('Access denied. Only Super Admin can delete academic departments.');
    }
    await this.academicsService.deleteDepartment(id);
    return { success: true, message: 'Department deleted successfully.' };
  }

  @Get('semesters')
  @ApiOperation({ summary: 'Get all college semesters' })
  async getSemesters() {
    const data = await this.academicsService.getSemesters();
    return { success: true, count: data.length, data };
  }

  @Get('sections')
  @ApiOperation({ summary: 'Get active sections' })
  async getSections() {
    const data = await this.academicsService.getSections();
    return { success: true, count: data.length, data };
  }

  @Get('subjects')
  @ApiOperation({ summary: 'Get subjects with optional department and semester filters' })
  async getSubjects(@Query('department') department?: string, @Query('semester') semester?: string) {
    const data = await this.academicsService.getSubjects(department, semester);
    return { success: true, count: data.length, data };
  }

  @Post('subjects')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create subject (HOD / Admin / Super Admin only)' })
  async createSubject(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'hod' && role !== 'admin' && role !== 'super_admin') {
      throw new ForbiddenException('Access denied. Only HOD or Administrator can create course curricula.');
    }
    const sub = await this.academicsService.createSubject(body);
    return { success: true, message: `Subject ${sub.name} created.`, data: sub };
  }

  @Put('subjects/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update subject' })
  async updateSubject(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'hod' && role !== 'admin' && role !== 'super_admin') {
      throw new ForbiddenException('Access denied.');
    }
    const sub = await this.academicsService.updateSubject(id, body);
    return { success: true, message: `Subject ${sub.name} updated.`, data: sub };
  }

  @Delete('subjects/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete subject' })
  async deleteSubject(@CurrentUser() user: any, @Param('id') id: string) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin') {
      throw new ForbiddenException('Access denied. Only Super Admin can delete curriculum subjects.');
    }
    await this.academicsService.deleteSubject(id);
    return { success: true, message: 'Subject deleted successfully.' };
  }

  @Get('timetable')
  @ApiOperation({ summary: 'Get weekly academic timetable schedule' })
  getTimetable() {
    return { success: true, data: this.academicsService.getWeeklyTimetable() };
  }

  // Programmes
  @Get('programmes')
  @ApiOperation({ summary: 'Get all degree and diploma programmes' })
  async getProgrammes() {
    const data = await this.academicsService.getProgrammes();
    return { success: true, count: data.length, data };
  }

  @Post('programmes')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create new institutional programme (B.Tech, BBA, BCA, Diploma)' })
  async createProgramme(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') {
      throw new ForbiddenException('Access denied. Only Super Admin or Admin can create programmes.');
    }
    const prog = await this.academicsService.createProgramme(body);
    return { success: true, message: `Programme ${prog.name} established.`, data: prog };
  }

  @Put('programmes/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update programme details' })
  async updateProgramme(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') {
      throw new ForbiddenException('Access denied.');
    }
    const prog = await this.academicsService.updateProgramme(id, body);
    return { success: true, message: `Programme ${prog.name} updated.`, data: prog };
  }

  // Academic Years
  @Get('academic-years')
  @ApiOperation({ summary: 'Get all institutional academic sessions' })
  async getAcademicYears() {
    const data = await this.academicsService.getAcademicYears();
    return { success: true, count: data.length, data };
  }

  @Post('academic-years')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Establish new academic year session' })
  async createAcademicYear(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin') {
      throw new ForbiddenException('Access denied.');
    }
    const year = await this.academicsService.createAcademicYear(body);
    return { success: true, message: `Academic year ${year.year} configured.`, data: year };
  }

  // Course Offerings
  @Get('course-offerings')
  @ApiOperation({ summary: 'Get active course offerings and faculty assignments' })
  async getCourseOfferings(
    @Query('department') department?: string,
    @Query('semester') semester?: string,
    @Query('academicYear') academicYear?: string,
    @Query('programmeId') programmeId?: string,
  ) {
    const data = await this.academicsService.getCourseOfferings({ department, semester, academicYear, programmeId });
    return { success: true, count: data.length, data };
  }

  @Post('course-offerings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create course offering for session' })
  async createCourseOffering(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin' && role !== 'hod') {
      throw new ForbiddenException('Access denied.');
    }
    const offering = await this.academicsService.createCourseOffering(body);
    return { success: true, message: `Course offering ${offering.subjectCode} created.`, data: offering };
  }

  @Post('faculty-assignments')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Allocate faculty to course offering and section' })
  async assignFaculty(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin' && role !== 'hod') {
      throw new ForbiddenException('Access denied. Only HOD or Administrator can assign faculty.');
    }
    const assignment = await this.academicsService.assignFacultyToCourse(body);
    return { success: true, message: 'Faculty assigned successfully!', data: assignment };
  }

  // Student Enrollments & Progression
  @Get('enrollments/:studentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get student academic enrollment history across semesters' })
  async getStudentEnrollments(@CurrentUser() user: any, @Param('studentId') studentId: string) {
    const role = normalizeRole(user.role);
    // Student can ONLY access their own enrollments
    if (role === 'student') {
      const myId = user.student?.id || user.identifier;
      if (studentId !== myId && studentId !== user.identifier) {
        throw new ForbiddenException('Access denied. You can only view your own enrollment history.');
      }
    }
    const data = await this.academicsService.getStudentEnrollments(studentId);
    return { success: true, count: data.length, data };
  }

  @Post('progression/promote')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Promote student to next academic semester with historical record preservation' })
  async promoteStudent(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin' && role !== 'admin' && role !== 'hod') {
      throw new ForbiddenException('Access denied. Only Academic Administrators can execute semester progression.');
    }
    const result = await this.academicsService.promoteStudentSemester(body, user.name || user.identifier);
    return { success: true, message: `Student promoted to ${body.targetSemester} successfully!`, data: result };
  }

  // ==========================================
  // COMPREHENSIVE STUDENT ACADEMIC DOSSIER
  // ==========================================
  @Get('student/dossier')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get complete authenticated student academic dossier & semester records' })
  async getStudentAcademicDossier(@CurrentUser() user: any, @Query('studentId') studentId?: string) {
    const role = normalizeRole(user?.role);
    let targetId = user.student?.id || user.student?.rollNumber || user.identifier || user.id;
    if (studentId && ['admin', 'super_admin', 'exam_cell', 'principal', 'hod', 'faculty'].includes(role)) {
      targetId = studentId;
    }
    const data = await this.academicsService.getStudentAcademicDossier(targetId);
    return { success: true, data };
  }

  @Post('notes/:id/helpful')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark a study material or note as helpful' })
  async markNoteHelpful(@Param('id') id: string) {
    const result = await this.academicsService.markNoteHelpful(id);
    return result;
  }

  @Post('notes/request')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit request for missing study material or class notes' })
  async submitNoteRequest(@CurrentUser() user: any, @Body() body: any) {
    const result = await this.academicsService.submitNoteRequest({
      ...body,
      requestedBy: user?.name || user?.identifier,
      studentId: user.student?.id || user.identifier,
    });
    return result;
  }

  @Post('supplementary/apply')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Apply for backlog supplementary examination' })
  async applySupplementary(@CurrentUser() user: any, @Body() body: any) {
    const result = await this.academicsService.applySupplementary({
      ...body,
      studentName: user?.name || user?.identifier,
      studentRoll: user?.student?.rollNumber || user?.identifier,
    });
    return result;
  }
}
