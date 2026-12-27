/**
 * APNA CAMPUS — Comprehensive Idempotent Development Seed Script (Phase 0.4C)
 *
 * Target dataset (147 users, ALL 22 Prisma Role values):
 *   - 1 Super Admin, 1 Principal, 2 Management, 3 Admin Office
 *   - 5 Departments (CSE, ECE, ME, EE, CE)
 *   - 5 HODs (1 per department, linked User <-> Hod)
 *   - 20 Faculty members (4 per department, linked User <-> Faculty)
 *   - 100 Students (20 per department, linked User <-> Student)
 *   - 15 Remaining role accounts (1 per remaining Role enum value)
 *   - Relational data: AcademicYear, Programmes (5), Semesters (5), Sections (5),
 *     Subjects (10), CourseOfferings (10), FacultyAssignments (10),
 *     StudentEnrollments (100), AttendanceRecords (200), AssessmentMarks (100),
 *     FeeStructures (5), FeeTransactions (100), Rooms (5), Timetables (5),
 *     TimetableEntries (10), Hostels (2), HostelRooms (10), HostelComplaints (5),
 *     Notices (5), Notifications (5)
 *
 * SAFETY GUARDRAILS:
 *   1. Refuses to run when NODE_ENV === 'production'.
 *   2. Refuses to run unless ALLOW_DEV_SEED === 'true'.
 *   3. Refuses to run unless DATABASE_URL targets apna_campus_dev or localhost test DB.
 *   4. Refuses to run without DEV_SEED_PASSWORD (>= 12 chars; NO hardcoded password).
 *   5. Uses explicit RBAC permission lists (NO '*' wildcard permissions).
 *   6. 100% idempotent via upsert() — safe to re-run with identical record counts.
 */
import { PrismaClient, Role, AccountStatus, RoomType, TimetableStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

function assertSafeExecution() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SAFETY BLOCK: Refusing to run seed.dev.ts in production.');
  }
  if (process.env.ALLOW_DEV_SEED !== 'true') {
    throw new Error('SAFETY BLOCK: Set ALLOW_DEV_SEED=true explicitly before seeding.');
  }
  const url = process.env.DATABASE_URL || '';
  if (!url) {
    throw new Error('DATABASE_URL is not set.');
  }
  const isAllowedTarget = /\/apna_campus_dev(\?|$)/i.test(url) || /(localhost|127\.0\.0\.1)/i.test(url);
  if (!isAllowedTarget) {
    throw new Error('SAFETY BLOCK: DATABASE_URL must target apna_campus_dev or a localhost test database.');
  }
  if (!process.env.DEV_SEED_PASSWORD || process.env.DEV_SEED_PASSWORD.length < 12) {
    throw new Error('DEV_SEED_PASSWORD must be set (minimum 12 characters). No hardcoded password permitted.');
  }
}

const DEPARTMENTS = [
  { code: 'CSE', name: 'Computer Science & Engineering', progCode: 'BTECH-CSE', progName: 'B.Tech Computer Science & Engineering' },
  { code: 'ECE', name: 'Electronics & Communication Engineering', progCode: 'BTECH-ECE', progName: 'B.Tech Electronics & Communication Engineering' },
  { code: 'ME',  name: 'Mechanical Engineering', progCode: 'BTECH-ME',  progName: 'B.Tech Mechanical Engineering' },
  { code: 'EE',  name: 'Electrical Engineering', progCode: 'BTECH-EE',  progName: 'B.Tech Electrical Engineering' },
  { code: 'CE',  name: 'Civil Engineering', progCode: 'BTECH-CE',  progName: 'B.Tech Civil Engineering' },
];

const FIRST_NAMES = ['Aarav', 'Ananya', 'Ishaan', 'Diya', 'Kabir', 'Meera', 'Rohan', 'Sneha', 'Vikram', 'Priya', 'Arjun', 'Kavya', 'Siddharth', 'Neha', 'Aditya', 'Riya', 'Pranav', 'Pooja', 'Nikhil', 'Shreya'];
const LAST_NAMES  = ['Mohanty', 'Panda', 'Nayak', 'Sahoo', 'Mishra', 'Das', 'Patra', 'Tripathy', 'Behera', 'Swain'];

const CORE_USERS: Array<{
  identifier: string;
  email: string;
  name: string;
  role: Role;
  department: string;
  designation: string;
  permissions: string[];
}> = [
  // 1 Super Admin
  { identifier: 'SA-DEV-001', email: 'superadmin.dev@campus.test', name: 'Dev Super Admin', role: Role.SUPER_ADMIN, department: 'Information Technology', designation: 'System Administrator', permissions: ['users.manage', 'roles.manage', 'system.config', 'reports.read'] },
  // 1 Principal
  { identifier: 'PRIN-DEV-001', email: 'principal.dev@campus.test', name: 'Dr. Dev Principal', role: Role.PRINCIPAL, department: 'Office of Principal', designation: 'Principal', permissions: ['reports.read', 'exam.publish'] },
  // 2 Management
  { identifier: 'MGMT-DEV-001', email: 'management1.dev@campus.test', name: 'Dev Trustee One', role: Role.MANAGEMENT, department: 'Governing Body', designation: 'Managing Trustee', permissions: ['reports.read'] },
  { identifier: 'MGMT-DEV-002', email: 'management2.dev@campus.test', name: 'Dev Trustee Two', role: Role.MANAGEMENT, department: 'Governing Body', designation: 'Executive Trustee', permissions: ['reports.read'] },
  // 3 Admin Office
  { identifier: 'ADM-DEV-001', email: 'admin1.dev@campus.test', name: 'Dev Admin Officer One', role: Role.ADMIN, department: 'Administration', designation: 'Chief Admin Officer', permissions: ['student.read', 'student.create', 'student.update', 'reports.read'] },
  { identifier: 'ADM-DEV-002', email: 'admin2.dev@campus.test', name: 'Dev Admin Officer Two', role: Role.ADMIN, department: 'Administration', designation: 'Records Officer', permissions: ['student.read', 'student.update', 'reports.read'] },
  { identifier: 'ADM-DEV-003', email: 'admin3.dev@campus.test', name: 'Dev Admin Officer Three', role: Role.ADMIN, department: 'Administration', designation: 'Academic Admin Clerk', permissions: ['student.read', 'student.create'] },
  // 15 remaining supported role accounts (covers all 22 Prisma Role values)
  { identifier: 'EXM-DEV-001', email: 'exam.dev@campus.test', name: 'Dev Exam Controller', role: Role.EXAM_CELL, department: 'Examination Cell', designation: 'Controller of Examinations', permissions: ['exam.create', 'exam.publish', 'marks.read', 'reports.read'] },
  { identifier: 'ACC-DEV-001', email: 'accounts.dev@campus.test', name: 'Dev Accounts Officer', role: Role.ACCOUNTS, department: 'Finance & Accounts', designation: 'Accounts Officer', permissions: ['fees.read', 'fees.verify', 'reports.read'] },
  { identifier: 'LIB-DEV-001', email: 'library.dev@campus.test', name: 'Dev Librarian', role: Role.LIBRARY, department: 'Central Library', designation: 'Chief Librarian', permissions: ['student.read'] },
  { identifier: 'PLC-DEV-001', email: 'placement.dev@campus.test', name: 'Dev Placement Officer', role: Role.PLACEMENT, department: 'Training & Placement', designation: 'Training & Placement Officer', permissions: ['student.read', 'reports.read'] },
  { identifier: 'TRN-DEV-001', email: 'transport.dev@campus.test', name: 'Dev Transport Officer', role: Role.TRANSPORT, department: 'Transport', designation: 'Transport Coordinator', permissions: [] },
  { identifier: 'HST-DEV-001', email: 'hostel.dev@campus.test', name: 'Dev Hostel Admin', role: Role.HOSTEL, department: 'Hostel Office', designation: 'Chief Hostel Officer', permissions: ['complaints.assign', 'complaints.resolve'] },
  { identifier: 'STF-DEV-001', email: 'staff.dev@campus.test', name: 'Dev Support Staff', role: Role.STAFF, department: 'Operations', designation: 'Campus Staff', permissions: [] },
  { identifier: 'WRD-DEV-001', email: 'warden.dev@campus.test', name: 'Dev Warden Block A', role: Role.WARDEN, department: 'Hostel Block A', designation: 'Resident Warden', permissions: ['complaints.assign', 'complaints.resolve'] },
  { identifier: 'CNT-DEV-001', email: 'canteen.dev@campus.test', name: 'Dev Canteen Manager', role: Role.CANTEEN, department: 'Canteen', designation: 'Canteen Supervisor', permissions: [] },
  { identifier: 'ADMS-DEV-001', email: 'admissions.dev@campus.test', name: 'Dev Admissions Officer', role: Role.ADMISSIONS, department: 'Admissions Cell', designation: 'Admissions Officer', permissions: ['student.read', 'student.create'] },
  { identifier: 'MNT-DEV-001', email: 'maintenance.dev@campus.test', name: 'Dev Maintenance Lead', role: Role.MAINTENANCE, department: 'Campus Maintenance', designation: 'Maintenance Supervisor', permissions: ['complaints.resolve'] },
  { identifier: 'NT-DEV-001', email: 'nonteaching.dev@campus.test', name: 'Dev Lab Assistant', role: Role.NON_TEACHING, department: 'Computer Science & Engineering', designation: 'Lab Assistant', permissions: [] },
  { identifier: 'SCH-DEV-001', email: 'scholarship.dev@campus.test', name: 'Dev Scholarship Officer', role: Role.SCHOLARSHIP, department: 'Scholarship Cell', designation: 'Scholarship Officer', permissions: ['student.read', 'fees.read'] },
  { identifier: 'SEC-DEV-001', email: 'security.dev@campus.test', name: 'Dev Security Officer', role: Role.SECURITY, department: 'Campus Security', designation: 'Chief Security Officer', permissions: [] },
  { identifier: 'MSS-DEV-001', email: 'mess.dev@campus.test', name: 'Dev Mess Manager', role: Role.MESS_MANAGER, department: 'Mess Operations', designation: 'Mess Manager', permissions: [] },
];

async function main() {
  assertSafeExecution();
  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash(process.env.DEV_SEED_PASSWORD as string, 10);

    // 1. Academic Year & Semesters (1-5)
    await prisma.academicYear.upsert({
      where: { year: '2026-27' },
      update: { isCurrent: true },
      create: { year: '2026-27', startDate: '2026-08-01', endDate: '2027-06-30', isCurrent: true },
    });

    for (const semNum of [1, 2, 3, 4, 5]) {
      const yearLabel = semNum <= 2 ? '1st Year' : semNum <= 4 ? '2nd Year' : '3rd Year';
      await prisma.semester.upsert({
        where: { number: semNum },
        update: { label: `Semester ${semNum}`, status: 'Active' },
        create: { number: semNum, label: `Semester ${semNum}`, year: yearLabel, academicYear: '2026-27', status: 'Active', subjectsCount: 2, studentsCount: semNum === 5 ? 100 : 0 },
      });
    }

    // 2. Core non-dept users (22 accounts)
    for (const u of CORE_USERS) {
      await prisma.user.upsert({
        where: { identifier: u.identifier },
        update: {
          name: u.name,
          role: u.role,
          department: u.department,
          designation: u.designation,
          permissions: u.permissions,
          status: AccountStatus.ACTIVE,
          isActive: true,
          isActivated: true,
        },
        create: {
          identifier: u.identifier,
          email: u.email,
          passwordHash,
          name: u.name,
          role: u.role,
          department: u.department,
          designation: u.designation,
          permissions: u.permissions,
          status: AccountStatus.ACTIVE,
          isActive: true,
          isActivated: true,
        },
      });
    }

    // 3. Hostels & Rooms
    const hostels = [
      { id: 'hst-dev-boys-a', name: 'Synthetic Boys Hostel Block A', type: 'Boys', warden: 'Dev Warden Block A' },
      { id: 'hst-dev-girls-a', name: 'Synthetic Girls Hostel Block A', type: 'Girls', warden: 'Dev Warden Block A' },
    ];
    for (const h of hostels) {
      await prisma.hostel.upsert({
        where: { id: h.id },
        update: { name: h.name, warden: h.warden },
        create: { id: h.id, name: h.name, type: h.type, totalFloors: 3, totalRooms: 30, totalBeds: 60, occupiedBeds: 50, availableBeds: 10, warden: h.warden, contact: '0000000000' },
      });
      for (let r = 1; r <= 5; r++) {
        await prisma.hostelRoom.upsert({
          where: { id: `${h.id}-rm-10${r}` },
          update: { occupied: 2 },
          create: { id: `${h.id}-rm-10${r}`, hostelId: h.id, hostelName: h.name, floor: 'Floor 1', roomNumber: `10${r}`, capacity: 4, occupied: 2, type: 'Standard' },
        });
      }
    }

    // 4. Departments, Programmes, HODs, Sections, Rooms, Subjects, CourseOfferings, FeeStructures
    const programmeIds = new Map<string, string>();
    const facultyIdsByDept = new Map<string, string[]>();
    const subjectCodesByDept = new Map<string, string[]>();

    for (const [dIdx, dept] of DEPARTMENTS.entries()) {
      const hodIdent = `HOD-${dept.code}-DEV`;
      const hodEmail = `hod.${dept.code.toLowerCase()}.dev@campus.test`;
      const hodName = `Dr. Dev HOD ${dept.code}`;

      await prisma.department.upsert({
        where: { code: dept.code },
        update: { name: dept.name, hod: hodName, hodEmail, studentsCount: 20, facultyCount: 4, subjectsCount: 2, status: 'Active' },
        create: { code: dept.code, name: dept.name, hod: hodName, hodEmail, studentsCount: 20, facultyCount: 4, subjectsCount: 2, status: 'Active' },
      });

      const prog = await prisma.programme.upsert({
        where: { code: dept.progCode },
        update: { name: dept.progName, departmentCode: dept.code, status: 'Active' },
        create: { code: dept.progCode, name: dept.progName, degreeType: 'UG', departmentCode: dept.code, durationYears: 4, totalSemesters: 8, creditsRequired: 160, status: 'Active' },
      });
      programmeIds.set(dept.code, prog.id);

      const hodUser = await prisma.user.upsert({
        where: { identifier: hodIdent },
        update: { name: hodName, role: Role.HOD, department: dept.name, permissions: ['student.read', 'attendance.read', 'marks.read', 'marks.approve', 'marks.reject', 'reports.read'], status: AccountStatus.ACTIVE, isActive: true, isActivated: true },
        create: { identifier: hodIdent, email: hodEmail, passwordHash, name: hodName, role: Role.HOD, department: dept.name, designation: 'Professor & HOD', permissions: ['student.read', 'attendance.read', 'marks.read', 'marks.approve', 'marks.reject', 'reports.read'], status: AccountStatus.ACTIVE, isActive: true, isActivated: true },
      });

      await prisma.hod.upsert({
        where: { employeeId: hodIdent },
        update: { userId: hodUser.id, deptCode: dept.code, department: dept.name, status: 'Active' },
        create: { userId: hodUser.id, employeeId: hodIdent, name: hodName, email: hodEmail, department: dept.name, deptCode: dept.code, status: 'Active' },
      });

      await prisma.section.upsert({
        where: { id: `sec-dev-${dept.code.toLowerCase()}-5a` },
        update: { studentsCount: 20, room: `LH-${dIdx + 1}01` },
        create: { id: `sec-dev-${dept.code.toLowerCase()}-5a`, semester: 'Semester 5', section: 'Section A', department: dept.code, studentsCount: 20, room: `LH-${dIdx + 1}01`, facultyCoordinator: `Prof. Dev ${dept.code} 1` },
      });

      const room = await prisma.room.upsert({
        where: { roomNumber: `LH-${dIdx + 1}01` },
        update: { department: dept.code, status: 'Active' },
        create: { roomNumber: `LH-${dIdx + 1}01`, building: 'Academic Block', floor: `${dIdx + 1}th Floor`, roomType: RoomType.CLASSROOM, capacity: 60, department: dept.code, isLab: false, status: 'Active' },
      });

      await prisma.feeStructure.upsert({
        where: { id: `fstr-dev-${dept.code.toLowerCase()}-s5` },
        update: { total: 65000 },
        create: { id: `fstr-dev-${dept.code.toLowerCase()}-s5`, term: 'Semester 5', program: dept.progName, tuitionFee: 45000, developmentFee: 8000, labLibraryFee: 5000, examinationFee: 2000, hostelMessFee: 5000, total: 65000 },
      });

      // 2 Subjects & CourseOfferings per dept
      const sCodes = [`${dept.code}501`, `${dept.code}502`];
      subjectCodesByDept.set(dept.code, sCodes);
      const offeringIds: string[] = [];
      for (const [sIdx, sCode] of sCodes.entries()) {
        const sName = sIdx === 0 ? `${dept.code} Core Systems` : `${dept.code} Applied Engineering`;
        await prisma.subject.upsert({
          where: { code: sCode },
          update: { name: sName, department: dept.code, semester: 'Semester 5' },
          create: { code: sCode, name: sName, department: dept.code, semester: 'Semester 5', credits: 4, type: 'Theory + Lab', assignedFaculty: `Prof. Dev ${dept.code} ${sIdx + 1}`, status: 'Active' },
        });
        const co = await prisma.courseOffering.upsert({
          where: { subjectCode_academicYear_semester: { subjectCode: sCode, academicYear: '2026-27', semester: 'Semester 5' } },
          update: { subjectName: sName, programmeId: prog.id, status: 'Active' },
          create: { subjectCode: sCode, subjectName: sName, programmeId: prog.id, department: dept.code, semester: 'Semester 5', academicYear: '2026-27', credits: 4, status: 'Active' },
        });
        offeringIds.push(co.id);
      }

      // 4 Faculty per dept (20 total)
      const deptFacIds: string[] = [];
      for (let f = 1; f <= 4; f++) {
        const empId = `FAC-${dept.code}-0${f}`;
        const fEmail = `fac.${dept.code.toLowerCase()}.${f}@campus.test`;
        const fName = `Prof. ${FIRST_NAMES[(dIdx * 4 + f - 1) % FIRST_NAMES.length]} ${LAST_NAMES[(dIdx + f) % LAST_NAMES.length]}`;
        const assignedSubjs = f <= 2 ? [sCodes[0]] : [sCodes[1]];

        const fUser = await prisma.user.upsert({
          where: { identifier: empId },
          update: { name: fName, role: Role.FACULTY, department: dept.name, permissions: ['student.read', 'attendance.read', 'attendance.create', 'attendance.update', 'marks.read', 'marks.create', 'marks.update'], status: AccountStatus.ACTIVE, isActive: true, isActivated: true },
          create: { identifier: empId, email: fEmail, passwordHash, name: fName, role: Role.FACULTY, department: dept.name, designation: f === 1 ? 'Associate Professor' : 'Assistant Professor', permissions: ['student.read', 'attendance.read', 'attendance.create', 'attendance.update', 'marks.read', 'marks.create', 'marks.update'], status: AccountStatus.ACTIVE, isActive: true, isActivated: true },
        });

        const fac = await prisma.faculty.upsert({
          where: { employeeId: empId },
          update: { userId: fUser.id, department: dept.name, assignedSubjects: assignedSubjs, assignedSections: ['Section A'], status: 'Active' },
          create: { userId: fUser.id, employeeId: empId, name: fName, email: fEmail, department: dept.name, designation: f === 1 ? 'Associate Professor' : 'Assistant Professor', assignedSubjects: assignedSubjs, assignedSections: ['Section A'], status: 'Active' },
        });
        deptFacIds.push(fac.id);

        if (f <= 2) {
          await prisma.facultyAssignment.upsert({
            where: { courseOfferingId_facultyId_section: { courseOfferingId: offeringIds[f - 1], facultyId: fac.id, section: 'Section A' } },
            update: { role: 'Lead Instructor', allocatedHours: 4 },
            create: { courseOfferingId: offeringIds[f - 1], facultyId: fac.id, section: 'Section A', academicYear: '2026-27', role: 'Lead Instructor', allocatedHours: 4 },
          });
        }
      }
      facultyIdsByDept.set(dept.code, deptFacIds);

      // Timetable & 2 Entries per dept
      const ttId = `tt-dev-${dept.code.toLowerCase()}-5a`;
      await prisma.timetable.upsert({
        where: { id: ttId },
        update: { status: TimetableStatus.PUBLISHED, isPublished: true },
        create: { id: ttId, title: `${dept.code} Sem 5 Section A (Dev)`, academicYear: '2026-27', semester: 'Semester 5', department: dept.code, programmeId: prog.id, section: 'Section A', status: TimetableStatus.PUBLISHED, isPublished: true, createdBy: hodName, approvedBy: hodName, publishedBy: hodName },
      });
      await prisma.timetableEntry.upsert({
        where: { id: `${ttId}-mon-0` },
        update: { subjectCode: sCodes[0], roomId: room.id },
        create: { id: `${ttId}-mon-0`, timetableId: ttId, dayOfWeek: 'Monday', periodIndex: 0, startTime: '09:00 AM', endTime: '10:00 AM', subjectCode: sCodes[0], subjectName: `${dept.code} Core Systems`, facultyId: deptFacIds[0], roomId: room.id, roomNumber: room.roomNumber, section: 'Section A' },
      });
      await prisma.timetableEntry.upsert({
        where: { id: `${ttId}-tue-1` },
        update: { subjectCode: sCodes[1], roomId: room.id },
        create: { id: `${ttId}-tue-1`, timetableId: ttId, dayOfWeek: 'Tuesday', periodIndex: 1, startTime: '10:00 AM', endTime: '11:00 AM', subjectCode: sCodes[1], subjectName: `${dept.code} Applied Engineering`, facultyId: deptFacIds[1], roomId: room.id, roomNumber: room.roomNumber, section: 'Section A' },
      });
    }

    // 5. 100 Students (20 per department) + Enrollments + Attendance + Marks + Fees + 5 Complaints
    let stuGlobal = 0;
    for (const [dIdx, dept] of DEPARTMENTS.entries()) {
      const progId = programmeIds.get(dept.code)!;
      const sCodes = subjectCodesByDept.get(dept.code)!;
      for (let s = 1; s <= 20; s++) {
        stuGlobal++;
        const roll = `23${dept.code}${String(s).padStart(3, '0')}`;
        const email = `student.${dept.code.toLowerCase()}.${String(s).padStart(2, '0')}@campus.test`;
        const name = `${FIRST_NAMES[(s - 1) % FIRST_NAMES.length]} ${LAST_NAMES[(dIdx * 2 + s) % LAST_NAMES.length]}`;
        const isBoys = s % 2 === 1;
        const hostelName = isBoys ? 'Synthetic Boys Hostel Block A' : 'Synthetic Girls Hostel Block A';
        const roomNo = `10${((s - 1) % 5) + 1}`;

        const sUser = await prisma.user.upsert({
          where: { identifier: roll },
          update: { name, role: Role.STUDENT, department: dept.name, permissions: [], status: AccountStatus.ACTIVE, isActive: true, isActivated: true },
          create: { identifier: roll, email, passwordHash, name, role: Role.STUDENT, department: dept.name, designation: 'B.Tech Student', permissions: [], status: AccountStatus.ACTIVE, isActive: true, isActivated: true },
        });

        const stu = await prisma.student.upsert({
          where: { rollNumber: roll },
          update: { userId: sUser.id, programmeId: progId, department: dept.name, deptCode: dept.code, hostelName, roomNumber: roomNo, status: 'Active' },
          create: {
            userId: sUser.id,
            studentId: `STU-DEV-${String(stuGlobal).padStart(3, '0')}`,
            rollNumber: roll,
            name,
            email,
            department: dept.name,
            deptCode: dept.code,
            semester: 'Semester 5',
            section: 'Section A',
            academicYear: '2026-27',
            programmeId: progId,
            hostelName,
            roomNumber: roomNo,
            bedNumber: `Bed 0${((s - 1) % 4) + 1}`,
            floor: 'Floor 1',
            cgpa: Number((6.8 + (s % 25) * 0.1).toFixed(2)),
            attendance: 76 + (s % 20),
            status: 'Active',
          },
        });

        await prisma.studentEnrollment.upsert({
          where: { id: `enr-dev-${roll}-s5` },
          update: { studentId: stu.id, programmeId: progId, status: 'Enrolled' },
          create: { id: `enr-dev-${roll}-s5`, studentId: stu.id, programmeId: progId, academicYear: '2026-27', semester: 'Semester 5', section: 'Section A', status: 'Enrolled', sgpa: 7.8, cgpa: stu.cgpa, attendanceRate: stu.attendance },
        });

        for (const [scIdx, sCode] of sCodes.entries()) {
          const held = 40;
          const attended = 30 + ((s + scIdx) % 10);
          await prisma.attendanceRecord.upsert({
            where: { id: `att-dev-${roll}-${sCode.toLowerCase()}` },
            update: { held, attended, percentage: Number(((attended / held) * 100).toFixed(1)) },
            create: { id: `att-dev-${roll}-${sCode.toLowerCase()}`, studentId: stu.id, subjectCode: sCode, subjectName: scIdx === 0 ? `${dept.code} Core Systems` : `${dept.code} Applied Engineering`, faculty: `Prof. Dev ${dept.code} ${scIdx + 1}`, type: 'Theory', held, attended, percentage: Number(((attended / held) * 100).toFixed(1)) },
          });
        }

        const totalMarks = 55 + (s % 38);
        await prisma.assessmentMark.upsert({
          where: { studentId_subjectCode: { studentId: stu.id, subjectCode: sCodes[0] } },
          update: { totalMarks, finalWeightage: Number((totalMarks * 0.5).toFixed(1)) },
          create: { id: `mrk-dev-${roll}-${sCodes[0].toLowerCase()}`, studentId: stu.id, rollNumber: roll, studentName: name, subjectCode: sCodes[0], subjectName: `${dept.code} Core Systems`, semester: 'Semester 5', section: 'Section A', modular1: 14 + (s % 6), modular2: 13 + (s % 7), totalMarks, finalWeightage: Number((totalMarks * 0.5).toFixed(1)) },
        });

        await prisma.feeTransaction.upsert({
          where: { receiptNo: `DEV-RCPT-${roll}-S5` },
          update: { status: s % 5 === 0 ? 'Pending' : 'Verified' },
          create: { id: `fee-dev-${roll}-s5`, studentName: name, rollNumber: roll, semester: 'Semester 5', head: 'Tuition Fee', amount: 45000, dueAmount: s % 5 === 0 ? 15000 : 0, mode: s % 2 === 0 ? 'UPI' : 'NEFT', date: '2026-12-01', status: s % 5 === 0 ? 'Pending' : 'Verified', receiptNo: `DEV-RCPT-${roll}-S5` },
        });

        if (s === 1) {
          await prisma.hostelComplaint.upsert({
            where: { id: `cmp-dev-${dept.code.toLowerCase()}-1` },
            update: { studentId: stu.id, status: 'Pending' },
            create: { id: `cmp-dev-${dept.code.toLowerCase()}-1`, studentId: stu.id, studentName: name, rollNumber: roll, hostel: hostelName, roomNumber: roomNo, category: 'Electrical', title: `Synthetic ${dept.code} room lighting check`, priority: 'Medium', status: 'Pending', filedDate: '2026-12-15' },
          });
        }
      }
    }

    // 6. Notices & Notifications (5 each)
    for (let i = 1; i <= 5; i++) {
      await prisma.notice.upsert({
        where: { id: `notc-dev-0${i}` },
        update: { title: `Synthetic Campus Notice ${i}` },
        create: { id: `notc-dev-0${i}`, title: `Synthetic Campus Notice ${i}`, tag: i % 2 === 0 ? 'Exam' : 'Academic', date: '2026-12-20', publisher: 'Office of Principal', pinned: i === 1, summary: `Development notice summary #${i}.`, content: `Synthetic development notice body #${i} for apna_campus_dev.` },
      });

      await prisma.notification.upsert({
        where: { dedupKey: `dev-seed-notif-${i}` },
        update: { title: `Dev System Notification ${i}` },
        create: { title: `Dev System Notification ${i}`, message: `Synthetic notification #${i} for testing.`, category: 'GENERAL', priority: 'NORMAL', sourceModule: 'system', dedupKey: `dev-seed-notif-${i}`, role: 'ALL', time: '2026-12-20 10:00', unread: true },
      });
    }

    console.log('✅ Comprehensive dev seed complete (147 users, 22 roles, 5 depts, 5 HODs, 20 faculty, 100 students).');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Dev seed failed:', String(err.message).replace(/postgres(ql)?:\/\/[^\s'"]+/gi, '[REDACTED]'));
  process.exit(1);
});
