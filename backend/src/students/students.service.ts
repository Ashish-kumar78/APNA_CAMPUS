import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllStudents(query?: {
    search?: string;
    department?: string;
    semester?: string;
    section?: string;
    status?: string;
    unallocatedOnly?: boolean;
    page?: number;
    limit?: number;
  }) {
    const andFilters: any[] = [];

    if (query?.unallocatedOnly || query?.section === 'UNALLOCATED' || query?.status === 'Pending Section Allocation') {
      andFilters.push({
        OR: [
          { section: 'Pending Section Allocation' },
          { status: 'Pending Section Allocation' },
        ],
      });
    } else {
      if (query?.status && query.status !== 'All') {
        andFilters.push({ status: query.status });
      }
      if (query?.section && query.section !== 'All') {
        andFilters.push({ section: query.section });
      }
    }

    if (query?.semester && query.semester !== 'All') {
      andFilters.push({ semester: query.semester });
    }
    if (query?.department && query.department !== 'All') {
      andFilters.push({
        OR: [
          { deptCode: query.department },
          { department: query.department },
        ],
      });
    }
    if (query?.search) {
      const q = query.search.trim();
      andFilters.push({
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { rollNumber: { contains: q, mode: 'insensitive' } },
          { studentId: { contains: q, mode: 'insensitive' } },
          { email: { contains: q, mode: 'insensitive' } },
        ],
      });
    }

    const where = andFilters.length > 0 ? { AND: andFilters } : {};
    const take = query?.limit && Number.isFinite(query.limit) && query.limit > 0 ? Math.min(query.limit, 500) : undefined;
    const skip = take && query?.page && query.page > 1 ? (query.page - 1) * take : undefined;

    return this.prisma.student.findMany({
      where,
      include: {
        user: { select: { id: true, isActive: true, isActivated: true, lastLogin: true } },
        programme: { select: { id: true, code: true, name: true } },
      },
      orderBy: { rollNumber: 'asc' },
      ...(take ? { take, skip } : {}),
    });
  }

  async getStudentManagementStats() {
    const [total, active, inactive, pendingAdmissions, pendingActivation, byDept, bySem, recent] = await Promise.all([
      this.prisma.student.count(),
      this.prisma.student.count({ where: { status: 'Active' } }),
      this.prisma.student.count({ where: { status: 'Inactive' } }),
      this.prisma.applicant.count({ where: { status: { in: ['APPLIED', 'VERIFIED', 'APPROVED'] } } }),
      this.prisma.user.count({ where: { role: 'STUDENT', isActivated: false, isActive: true } }),
      this.prisma.student.groupBy({ by: ['deptCode'], _count: { id: true } }),
      this.prisma.student.groupBy({ by: ['semester'], _count: { id: true } }),
      this.prisma.student.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          studentId: true,
          rollNumber: true,
          name: true,
          deptCode: true,
          department: true,
          semester: true,
          section: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      totalStudents: total,
      activeStudents: active,
      inactiveStudents: inactive,
      pendingAdmissions,
      pendingActivation,
      departmentCounts: byDept.map((d) => ({ deptCode: d.deptCode, count: d._count.id })),
      semesterCounts: bySem.map((s) => ({ semester: s.semester, count: s._count.id })),
      recentlyAdmitted: recent,
    };
  }

  async deactivateStudent(id: string) {
    const student = await this.prisma.student.findFirst({
      where: { OR: [{ id }, { studentId: id }, { rollNumber: id }] },
    });
    if (!student) throw new NotFoundException('Student record not found.');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.student.update({
        where: { id: student.id },
        data: { status: 'Inactive' },
      });
      if (student.userId) {
        await tx.user.update({
          where: { id: student.userId },
          data: { isActive: false },
        });
      }
      return updated;
    });
  }

  async exportStudentsCsv(query?: { department?: string; semester?: string; section?: string; status?: string }) {
    const rows = await this.getAllStudents(query);
    const cell = (v: unknown) => {
      const s = String(v ?? '');
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = ['Student ID', 'Roll Number', 'Name', 'Email', 'Department', 'Dept Code', 'Semester', 'Section', 'Status', 'Account Activated'];
    const lines = [header.map(cell).join(',')];
    for (const r of rows) {
      lines.push([
        r.studentId,
        r.rollNumber,
        r.name,
        r.email,
        r.department,
        r.deptCode,
        r.semester,
        r.section,
        r.status,
        r.user?.isActivated ? 'Yes' : 'No',
      ].map(cell).join(','));
    }
    return lines.join('\n');
  }

  async getProfile(userIdOrRoll: string) {
    const student = await this.prisma.student.findFirst({
      where: {
        OR: [
          { id: userIdOrRoll },
          { userId: userIdOrRoll },
          { rollNumber: userIdOrRoll },
          { studentId: userIdOrRoll },
        ],
      },
      include: {
        guardians: true,
        addresses: true,
        documents: true,
        programme: true,
        enrollments: {
          orderBy: { enrolledAt: 'asc' },
        },
        attendanceRecords: true,
        marks: true,
      },
    });

    if (!student) {
      throw new NotFoundException('Student profile not found.');
    }

    // 1. Authentic attendance calculation (NEVER fabricate 92% / 120 / 110)
    const attRecords = student.attendanceRecords || [];
    const totalHeld = attRecords.reduce((sum, r) => sum + (r.held || 0), 0);
    const totalAttended = attRecords.reduce((sum, r) => sum + (r.attended || 0), 0);
    const hasAttendance = attRecords.length > 0 && totalHeld > 0;
    const attendancePercentage = hasAttendance ? Math.round((totalAttended / totalHeld) * 100) : null;
    const finalHeld = hasAttendance ? totalHeld : 0;
    const finalAttended = hasAttendance ? totalAttended : 0;

    // 2. Authentic academic marks & CGPA (NEVER fabricate 8.42)
    const studentMarks = student.marks || [];
    const hasMarks = studentMarks.length > 0 && studentMarks.some((m) => (m.totalMarks || 0) > 0 || (m.finalWeightage || 0) > 0);
    const resolvedCgpa = hasMarks && student.cgpa > 0 ? student.cgpa : null;

    // 3. Resolve Academic Advisor & Mentor from DB only (no hardcoded fallback)
    let classAdvisor: string | null = null;
    let classAdvisorEmail: string | null = null;
    let classAdvisorPhone: string | null = null;
    let classAdvisorDesignation: string | null = null;

    try {
      const sectionRecord = await this.prisma.section.findFirst({
        where: {
          department: { contains: student.deptCode || 'CSE' },
          section: student.section || 'Section A',
        },
      });

      if (sectionRecord?.facultyCoordinator) {
        const advisorFaculty = await this.prisma.faculty.findFirst({
          where: {
            OR: [
              { name: { contains: sectionRecord.facultyCoordinator } },
              { id: sectionRecord.facultyCoordinator },
            ],
          },
        });
        if (advisorFaculty) {
          classAdvisor = advisorFaculty.name;
          classAdvisorEmail = advisorFaculty.email || null;
          classAdvisorPhone = advisorFaculty.phone || null;
          classAdvisorDesignation = advisorFaculty.designation || null;
        } else {
          classAdvisor = sectionRecord.facultyCoordinator;
        }
      }
    } catch {}

    // 4. Authentic Enrolled Courses from Course Offerings (NEVER fabricate fake subjects)
    let enrolledSubjects: any[] = [];
    try {
      const dbOfferings = await this.prisma.courseOffering.findMany({
        where: {
          semester: student.semester || 'Semester 1',
          OR: [
            { department: student.deptCode || '' },
            { department: student.department || '' },
          ],
        },
        include: {
          facultyAssignments: {
            include: {
              faculty: true,
            },
          },
        },
        orderBy: { subjectCode: 'asc' },
      });

      enrolledSubjects = dbOfferings.map((off) => {
        const studentSection = (student.section || '').trim().toLowerCase();
        const assignment = off.facultyAssignments.find(
          (a) => (a.section || '').trim().toLowerCase() === studentSection,
        );
        const facultyObj = assignment?.faculty;

        return {
          code: off.subjectCode,
          name: off.subjectName,
          credits: off.credits,
          type: off.type,
          department: off.department,
          semester: off.semester,
          section: student.section || 'Pending Section Allocation',
          academicSession: off.academicYear,
          faculty: facultyObj?.name || null,
          facultyEmployeeId: facultyObj?.employeeId || null,
          facultyEmail: facultyObj?.email || null,
          facultyPhone: facultyObj?.phone || null,
          facultyDesignation: facultyObj?.designation || null,
          facultyDepartment: facultyObj?.department || null,
          facultyStatus: facultyObj ? 'Assigned' : 'Faculty assignment pending',
        };
      });
    } catch {}

    // 5. Real Fee Balances from FeeTransaction / FeeStructure only (NEVER fabricate ₹322,600 / ₹194,680)
    let totalFees: number | null = null;
    let paidFees = 0;
    let hasFeeRecords = false;
    try {
      const roll = student.rollNumber || student.studentId || userIdOrRoll;
      const txns = await this.prisma.feeTransaction.findMany({
        where: { rollNumber: roll },
      });
      if (txns.length > 0) {
        hasFeeRecords = true;
        paidFees = txns
          .filter((t) => t.status === 'Paid' || t.status === 'Verified' || t.status === 'Successful')
          .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
        const dueSum = txns.reduce((sum, t) => sum + (Number(t.dueAmount) || 0), 0);
        totalFees = paidFees + dueSum;
      }
    } catch {}

    const dueFees = totalFees !== null ? Math.max(0, totalFees - paidFees) : null;
    const isHosteller = Boolean(student.hostelName && student.roomNumber);

    return {
      ...student,
      academicSession: student.academicYear || null,
      course: student.programme?.name || student.department || null,
      department: student.department || null,
      branch: student.deptCode || null,
      admissionBatch: student.academicYear || null,
      currentSemester: student.semester || null,
      section: student.section || null,
      classAdvisor,
      classAdvisorEmail,
      classAdvisorPhone,
      classAdvisorDesignation,
      attendance: attendancePercentage,
      attendancePercentage,
      classesHeld: finalHeld,
      classesAttended: finalAttended,
      classesMissed: Math.max(0, finalHeld - finalAttended),
      hasAttendanceRecords: hasAttendance,
      cgpa: resolvedCgpa,
      hasAcademicMarks: hasMarks,
      enrolledSubjects,
      enrollments: student.enrollments || [],
      coursesCount: enrolledSubjects.length,
      totalFees,
      paidFees: hasFeeRecords ? paidFees : null,
      dueFees,
      totalFeesFormatted: totalFees !== null ? `₹${totalFees.toLocaleString('en-IN')}.00` : null,
      paidFeesFormatted: hasFeeRecords ? `₹${paidFees.toLocaleString('en-IN')}.00` : null,
      dueFeesFormatted: dueFees !== null ? `₹${dueFees.toLocaleString('en-IN')}.00` : null,
      hasFeeRecords,
      isHosteller,
      hostelName: student.hostelName || null,
      roomNumber: student.roomNumber || null,
    };
  }

  async getStudentAttendance(studentIdOrRoll: string) {
    const student = await this.prisma.student.findFirst({
      where: {
        OR: [
          { id: studentIdOrRoll },
          { userId: studentIdOrRoll },
          { rollNumber: studentIdOrRoll },
          { studentId: studentIdOrRoll },
        ],
      },
      include: {
        attendanceRecords: true,
      },
    });

    if (!student) {
      throw new NotFoundException('Student profile not found.');
    }

    const records = student.attendanceRecords || [];
    const totalHeld = records.reduce((sum, r) => sum + (r.held || 0), 0);
    const totalAttended = records.reduce((sum, r) => sum + (r.attended || 0), 0);
    const hasAttendance = records.length > 0 && totalHeld > 0;
    const attendancePercentage = hasAttendance ? Math.round((totalAttended / totalHeld) * 100) : null;

    return {
      success: true,
      data: {
        hasAttendance,
        records: records.map((r) => ({
          code: r.subjectCode,
          name: r.subjectName,
          faculty: r.faculty,
          type: r.type,
          held: r.held,
          attended: r.attended,
          percentage: r.held > 0 ? Math.round((r.attended / r.held) * 100) : null,
        })),
        totalHeld: hasAttendance ? totalHeld : 0,
        totalAttended: hasAttendance ? totalAttended : 0,
        totalMissed: hasAttendance ? Math.max(0, totalHeld - totalAttended) : 0,
        attendancePercentage,
      },
    };
  }

  async updateProfile(id: string, data: any) {
    return this.prisma.student.update({
      where: { id },
      data,
    });
  }

  async allocateStudentSection(studentId: string, section: string, semester?: string) {
    const student = await this.prisma.student.findFirst({
      where: {
        OR: [{ id: studentId }, { studentId }, { rollNumber: studentId }],
      },
    });

    if (!student) {
      throw new NotFoundException('Student record not found.');
    }

    const updatedStudent = await this.prisma.student.update({
      where: { id: student.id },
      data: {
        section,
        status: 'Active',
        ...(semester ? { semester } : {}),
      },
    });

    // Update active enrollment record
    const targetSemester = semester || student.semester || 'Semester 1';
    const enrollment = await this.prisma.studentEnrollment.findFirst({
      where: {
        studentId: student.id,
        semester: targetSemester,
      },
    });

    if (enrollment) {
      await this.prisma.studentEnrollment.update({
        where: { id: enrollment.id },
        data: {
          section,
          status: 'Enrolled',
        },
      });
    }

    // Also update User account detail
    if (student.userId) {
      await this.prisma.user.update({
        where: { id: student.userId },
        data: {
          detail: `${targetSemester} · ${section}`,
          isActive: true,
        },
      }).catch(() => {});
    }

    return updatedStudent;
  }

  async saveTransferPreference(studentIdOrRoll: string, campus: string, city: string) {
    const student = await this.prisma.student.findFirst({
      where: {
        OR: [
          { studentId: studentIdOrRoll },
          { rollNumber: studentIdOrRoll },
          { id: studentIdOrRoll },
        ],
      },
    });

    if (!student) {
      throw new NotFoundException('Student record not found.');
    }

    return this.prisma.student.update({
      where: { id: student.id },
      data: {
        transferConfirmed: true,
        transferCampus: campus,
        transferCity: city,
      },
    });
  }

  async createStudent(data: any) {
    return this.prisma.student.create({ data });
  }

  async updateStudent(id: string, data: any) {
    return this.prisma.student.update({
      where: { id },
      data,
    });
  }

  async deleteStudent(id: string) {
    return this.prisma.student.delete({
      where: { id },
    });
  }
}
