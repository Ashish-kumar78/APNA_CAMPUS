import { Controller, Get, Post, Put, Delete, Body, Param, Query, Res, UseGuards, ForbiddenException } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { StudentsService } from './students.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { Permissions } from '../auth/permissions.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { normalizeRole } from '../rbac/rbac';

@ApiTags('Students')
@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get students with strict RBAC scoping, filters and pagination' })
  async getAllStudents(
    @CurrentUser() user: any,
    @Query('search') search?: string,
    @Query('department') department?: string,
    @Query('semester') semester?: string,
    @Query('section') section?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const role = normalizeRole(user.role);

    if (role === 'student') {
      throw new ForbiddenException('Access denied. Students are not authorized to access student rosters.');
    }

    const allowedRoles = ['super_admin', 'management', 'principal', 'admin', 'admissions', 'hod', 'faculty', 'exam_cell', 'placement', 'accounts'];
    if (!allowedRoles.includes(role)) {
      throw new ForbiddenException(`Access denied for role ${user.role} to view student records.`);
    }

    let scopedDept = department;
    if (role === 'hod' || role === 'faculty') {
      if (!user.department) {
        throw new ForbiddenException('Your account has no assigned department. Contact the administrator.');
      }
      if (department && department.trim().toLowerCase() !== user.department.trim().toLowerCase()) {
        throw new ForbiddenException('Access denied. You may only view students within your assigned department.');
      }
      scopedDept = user.department;
    }

    const data = await this.studentsService.getAllStudents({
      search,
      department: scopedDept,
      semester,
      section,
      status,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
    return { success: true, count: data.length, data };
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.PRINCIPAL, Role.MANAGEMENT, Role.ADMISSIONS)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get real-time PostgreSQL student management statistics' })
  async getStats() {
    const data = await this.studentsService.getStudentManagementStats();
    return { success: true, data };
  }

  @Get('export')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.PRINCIPAL, Role.ADMISSIONS)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Export authorized student roster as CSV' })
  async exportStudents(
    @Query('department') department: string | undefined,
    @Query('semester') semester: string | undefined,
    @Query('section') section: string | undefined,
    @Query('status') status: string | undefined,
    @Res() res: Response,
  ) {
    const csv = await this.studentsService.exportStudentsCsv({ department, semester, section, status });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="students_export.csv"');
    return res.status(200).send(csv);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get logged-in student full profile' })
  async getProfile(@CurrentUser() user: any) {
    if (normalizeRole(user.role) !== 'student') {
      throw new ForbiddenException('Only students can access their personal profile.');
    }

    const identifier = user.student?.id || user.student?.rollNumber || user.identifier || user.id;
    const student = await this.studentsService.getProfile(identifier);
    return { success: true, data: student };
  }

  @Get('attendance')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get logged-in student authentic attendance records & statistics' })
  async getAttendance(@CurrentUser() user: any) {
    if (normalizeRole(user.role) !== 'student') {
      throw new ForbiddenException('Only students can access their personal attendance.');
    }

    const identifier = user.student?.id || user.student?.rollNumber || user.identifier || user.id;
    return this.studentsService.getStudentAttendance(identifier);
  }

  @Post('transfer-preference')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Save temporary campus preference declaration from student dashboard' })
  async saveTransfer(
    @CurrentUser() user: any,
    @Body() body: { campus: string; city: string; confirmed: boolean },
  ) {
    if (normalizeRole(user.role) !== 'student') {
      throw new ForbiddenException('Only students can save a campus transfer preference.');
    }

    const student = await this.studentsService.saveTransferPreference(
      user.student?.id || user.identifier,
      body.campus,
      body.city,
    );
    return { success: true, message: `Preference saved: ${body.campus}, ${body.city}.`, data: student };
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @Permissions('student.create')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create new student (Admin portal only)' })
  async createStudent(@CurrentUser() user: any, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'admin' && role !== 'super_admin') {
      throw new ForbiddenException('Access denied. Only Campus Admin or Super Admin can register student records.');
    }
    const student = await this.studentsService.createStudent(body);
    return { success: true, message: `Student ${student.name} created successfully!`, data: student };
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update student by ID (Admin portal only)' })
  async updateStudent(@CurrentUser() user: any, @Param('id') id: string, @Body() body: any) {
    const role = normalizeRole(user.role);
    if (role !== 'admin' && role !== 'super_admin') {
      throw new ForbiddenException('Access denied. Only Campus Admin or Super Admin can modify student records.');
    }
    const updated = await this.studentsService.updateStudent(id, body);
    return { success: true, message: `Student ${updated.name} updated.`, data: updated };
  }

  @Post(':id/allocate-section')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Allocate approved student to academic section (HOD or Admin)' })
  async allocateSection(@CurrentUser() user: any, @Param('id') id: string, @Body() body: { section: string; semester?: string }) {
    const role = normalizeRole(user.role);
    if (!['admin', 'super_admin', 'hod', 'principal'].includes(role)) {
      throw new ForbiddenException('Access denied. Only HOD, Principal, or Academic Admin can allocate student sections.');
    }
    const updated = await this.studentsService.allocateStudentSection(id, body.section, body.semester);
    return { success: true, message: `Student allocated to ${body.section} successfully!`, data: updated };
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get single student profile with strict ownership & department scoping' })
  async getStudentById(@CurrentUser() user: any, @Param('id') id: string) {
    const role = normalizeRole(user.role);
    const student = await this.studentsService.getProfile(id);

    if (role === 'student') {
      const ownIds = [user.id, user.student?.id, user.student?.studentId, user.student?.rollNumber, user.identifier].filter(Boolean);
      if (!ownIds.includes(student.id) && !ownIds.includes(student.studentId) && !ownIds.includes(student.rollNumber) && !ownIds.includes(student.userId)) {
        throw new ForbiddenException('Access denied. Students can view only their own profile.');
      }
    } else if (role === 'hod' || role === 'faculty') {
      const userDept = String(user.department || '').trim().toLowerCase();
      const stuDept = String(student.department || '').trim().toLowerCase();
      const stuCode = String(student.deptCode || '').trim().toLowerCase();
      if (!userDept || (userDept !== stuDept && !stuDept.includes(userDept) && userDept !== stuCode)) {
        throw new ForbiddenException('Access denied. Student is outside your assigned department.');
      }
    } else if (!['super_admin', 'admin', 'principal', 'management', 'admissions', 'accounts', 'exam_cell', 'placement'].includes(role)) {
      throw new ForbiddenException('Access denied to student profile.');
    }

    return { success: true, data: student };
  }

  @Post(':id/deactivate')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Soft-deactivate student account without deleting academic records' })
  async deactivateStudent(@Param('id') id: string) {
    const updated = await this.studentsService.deactivateStudent(id);
    return { success: true, message: `Student ${updated.studentId} deactivated safely.`, data: updated };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @Roles(Role.SUPER_ADMIN)
  @Permissions('student.delete')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete student by ID (Super Admin only)' })
  async deleteStudent(@CurrentUser() user: any, @Param('id') id: string) {
    const role = normalizeRole(user.role);
    if (role !== 'super_admin') {
      throw new ForbiddenException('Access denied. Only Super Admin can purge student records.');
    }
    await this.studentsService.deleteStudent(id);
    return { success: true, message: 'Student deleted successfully.' };
  }
}
