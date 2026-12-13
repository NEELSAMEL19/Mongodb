/*
 * School Management MongoDB dynamic seed generator
 * Run from this folder:
 * mongosh "mongodb://localhost:27017/school_management" --file "Setup.js"
 *
 * This inserts new sample data. It does not delete existing records.
 */

const DB_NAME = "school_management";

const CONFIG = {
  schools: 2,
  studentsPerSchool: 12,
  teachersPerSchool: 4,
  classesPerSchool: 4,
  sectionsPerClass: 2,
  subjectsPerSchool: 5,
  guardiansPerStudent: 1,
  attendanceDays: 5,
  examsPerSchool: 2,
  booksPerSchool: 12,
};

const database = db.getSiblingDB(DB_NAME);
const runTag =
  new Date()
    .toISOString()
    .replace(/[-:.TZ]/g, "")
    .slice(0, 14) + Math.random().toString(36).slice(2, 6).toUpperCase();

const now = new Date();
const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const daysFromNow = (n) => new Date(Date.now() + n * 86400000);
const oid = () => new ObjectId();
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const int = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const money = (n) => Math.round(n * 100) / 100;
const emailSafe = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ".");

const firstNames = [
  "Aarav",
  "Aanya",
  "Rohan",
  "Riya",
  "Ishaan",
  "Meera",
  "Vivaan",
  "Diya",
  "Arjun",
  "Anaya",
  "Kabir",
  "Kiara",
  "Dev",
  "Saanvi",
  "Reyansh",
  "Myra",
];

const lastNames = [
  "Patel",
  "Shah",
  "Mehta",
  "Desai",
  "Joshi",
  "Trivedi",
  "Rao",
  "Singh",
  "Kapoor",
  "Bhatt",
];

const cities = [
  { city: "Ahmedabad", state: "Gujarat", postalCode: "380015" },
  { city: "Surat", state: "Gujarat", postalCode: "395007" },
  { city: "Vadodara", state: "Gujarat", postalCode: "390007" },
  { city: "Rajkot", state: "Gujarat", postalCode: "360001" },
];

const fullName = () => `${pick(firstNames)} ${pick(lastNames)}`;

const address = () => ({
  line1: `${int(1, 99)} ${pick([
    "Satellite Road",
    "Riverfront Road",
    "Park Street",
    "Station Road",
  ])}`,
  ...pick(cities),
});

const makeEmail = (name, suffix) => `${emailSafe(name)}.${suffix}@example.com`;

const insert = (name, docs) => {
  if (docs.length) {
    database.getCollection(name).insertMany(docs, { ordered: true });
  }
  print(`${name}: inserted ${docs.length}`);
};

const refs = {};
const all = (name) => refs[name] || [];

const one = (name) => {
  const values = all(name);
  if (!values.length) throw new Error(`No records available for ${name}`);
  return pick(values);
};

const remember = (name, docs) => {
  refs[name] = docs;
  return docs;
};

print(`Seeding ${DB_NAME}; runTag=${runTag}`);

// 1. SCHOOLS
const schools = remember(
  "schools",
  Array.from({ length: CONFIG.schools }, (_, i) => ({
    _id: oid(),
    name: `${pick([
      "Sunrise",
      "Greenfield",
      "Riverdale",
      "Bright Future",
    ])} ${i + 1} School ${runTag}`,
    type: pick(["PUBLIC", "PRIVATE", "OTHER"]),
    board: pick(["CBSE", "ICSE", "STATE", "OTHER"]),
    ...pick(cities),
    website: `https://school-${i + 1}-${runTag.toLowerCase()}.example.com`,
    udiseNumber: `UDISE-${runTag}-${i + 1}`,
    isVerified: true,
    isActive: true,
    createdAt: daysAgo(400),
    updatedAt: now,
    deletedAt: null,
  })),
);

insert("schools", schools);

// 2. ROLES
const roles = remember(
  "roles",
  schools.flatMap((school) =>
    ["Admin", "Staff", "Teacher", "Student"].map((name, i) => ({
      _id: oid(),
      schoolId: school._id,
      name,
      portalType: ["ADMIN", "STAFF", "TEACHER", "STUDENT"][i],
      createdAt: daysAgo(300),
      updatedAt: now,
    })),
  ),
);

insert("roles", roles);

// 3. PERMISSIONS
const permissionDefs = [
  ["Students", "View Students", "STAFF"],
  ["Students", "Create Students", "STAFF"],
  ["Attendance", "Mark Attendance", "TEACHER"],
  ["Attendance", "View Attendance", "ADMIN"],
  ["Exams", "Manage Exams", "STAFF"],
  ["Fees", "Manage Fees", "ADMIN"],
  ["Homework", "Manage Homework", "TEACHER"],
  ["Reports", "View Reports", "ADMIN"],
];

const permissions = remember(
  "permissions",
  permissionDefs.map(([module, feature, portalType], i) => {
    let permission = database.permissions.findOne({
      module,
      feature,
      portalType,
    });

    if (!permission) {
      permission = {
        _id: oid(),
        module,
        feature,
        portalType,
        label: feature,
        order: i + 1,
        createdAt: daysAgo(250),
      };

      database.permissions.insertOne(permission);
    }

    return permission;
  }),
);

print(`permissions: reused/created ${permissions.length}`);

// 4. ROLE PERMISSIONS
const rolePermissions = remember(
  "rolePermissions",
  roles.flatMap((role) =>
    permissions
      .filter(
        (permission) =>
          permission.portalType === role.portalType ||
          role.portalType === "ADMIN",
      )
      .map((permission) => ({
        _id: oid(),
        roleId: role._id,
        permissionId: permission._id,
        canRead: true,
        canCreate:
          role.portalType === "ADMIN" ||
          permission.feature.startsWith("Create") ||
          permission.feature.startsWith("Mark"),
        canUpdate:
          role.portalType === "ADMIN" || permission.feature.startsWith("Mark"),
        canDelete: role.portalType === "ADMIN",
        updatedAt: now,
        updatedBy: null,
      })),
  ),
);

insert("rolePermissions", rolePermissions);

// 5. USERS
const users = [];
const usersBySchool = {};

for (const school of schools) {
  const schoolRoles = roles.filter((role) => role.schoolId.equals(school._id));

  const schoolUsers = [];

  const addUser = (roleName, name) => {
    const role = schoolRoles.find((r) => r.name === roleName);

    const user = {
      _id: oid(),
      schoolId: school._id,
      roleId: role._id,
      fullName: name,
      email: makeEmail(
        name,
        `${runTag.toLowerCase()}.${school._id.toString().slice(-4)}`,
      ),
      // Replace this placeholder with a real bcrypt hash for login testing.
      passwordHash: "$2b$12$REPLACE_WITH_REAL_BCRYPT_HASH",
      phoneNumber: `9${int(100000000, 999999999)}`,
      isVerified: true,
      isActive: true,
      createdAt: daysAgo(int(5, 500)),
      updatedAt: now,
      deletedAt: null,
    };

    users.push(user);
    schoolUsers.push(user);
    return user;
  };

  const admin = addUser("Admin", `Admin ${school.name}`);
  const staff = addUser("Staff", `Staff ${school.name}`);

  const teachers = Array.from({ length: CONFIG.teachersPerSchool }, () =>
    addUser("Teacher", fullName()),
  );

  const students = Array.from({ length: CONFIG.studentsPerSchool }, () =>
    addUser("Student", fullName()),
  );

  usersBySchool[school._id.toString()] = {
    admin,
    staff,
    teachers,
    students,
    all: schoolUsers,
  };
}

remember("users", users);
insert("users", users);

// 6. ACADEMIC YEARS
const academicYears = remember(
  "academicYears",
  schools.flatMap((school) => [
    {
      _id: oid(),
      schoolId: school._id,
      label: "2025-26",
      startDate: ISODate("2025-04-01T00:00:00Z"),
      endDate: ISODate("2026-03-31T00:00:00Z"),
      isActive: false,
      createdAt: daysAgo(500),
      updatedAt: now,
    },
    {
      _id: oid(),
      schoolId: school._id,
      label: "2026-27",
      startDate: ISODate("2026-04-01T00:00:00Z"),
      endDate: ISODate("2027-03-31T00:00:00Z"),
      isActive: true,
      createdAt: daysAgo(100),
      updatedAt: now,
    },
  ]),
);

insert("academicYears", academicYears);

// 7. CLASSES
const classes = remember(
  "classes",
  schools.flatMap((school) =>
    Array.from({ length: CONFIG.classesPerSchool }, (_, i) => ({
      _id: oid(),
      schoolId: school._id,
      name: `Class ${i + 1}`,
      createdAt: daysAgo(300),
      updatedAt: now,
      deletedAt: null,
    })),
  ),
);

insert("classes", classes);

// 8. SECTIONS
const sections = remember(
  "sections",
  classes.flatMap((cls) =>
    Array.from({ length: CONFIG.sectionsPerClass }, (_, i) => ({
      _id: oid(),
      schoolId: cls.schoolId,
      classId: cls._id,
      name: String.fromCharCode(65 + i),
      createdAt: daysAgo(250),
      updatedAt: now,
      deletedAt: null,
    })),
  ),
);

insert("sections", sections);

// 9. SUBJECTS
const subjectNames = [
  "Mathematics",
  "English",
  "Science",
  "Social Studies",
  "Computer Science",
  "Gujarati",
  "Hindi",
];

const subjects = remember(
  "subjects",
  schools.flatMap((school) =>
    subjectNames.slice(0, CONFIG.subjectsPerSchool).map((name) => ({
      _id: oid(),
      schoolId: school._id,
      name,
      code: name.replace(/\s/g, "").toUpperCase().slice(0, 5),
      isActive: true,
      createdAt: daysAgo(200),
      updatedAt: now,
    })),
  ),
);

insert("subjects", subjects);

// 10. STUDENT PROFILES
// 11. TEACHER PROFILES
// 12. GUARDIANS
// 13. STUDENT-GUARDIAN LINKS
const studentProfiles = [];
const teacherProfiles = [];
const guardians = [];
const studentGuardians = [];

for (const school of schools) {
  const group = usersBySchool[school._id.toString()];

  group.students.forEach((student, i) => {
    studentProfiles.push({
      _id: oid(),
      schoolId: school._id,
      userId: student._id,
      admissionNumber: `ADM-${runTag}-${school._id.toString().slice(-3)}-${String(i + 1).padStart(3, "0")}`,
      dateOfBirth: ISODate(
        `${int(2010, 2018)}-${String(int(1, 12)).padStart(2, "0")}-${String(int(1, 28)).padStart(2, "0")}T00:00:00Z`,
      ),
      gender: pick(["MALE", "FEMALE", "OTHER"]),
      bloodGroup: pick(["A+", "A-", "B+", "O+", "O-", "AB+"]),
      address: address(),
      emergencyContact: {
        name: fullName(),
        phoneNumber: `9${int(100000000, 999999999)}`,
      },
      createdAt: daysAgo(int(1, 200)),
      updatedAt: now,
    });

    for (let g = 0; g < CONFIG.guardiansPerStudent; g++) {
      const guardianName = fullName();

      const guardian = {
        _id: oid(),
        schoolId: school._id,
        fullName: guardianName,
        email: makeEmail(guardianName, `guardian.${runTag.toLowerCase()}`),
        phoneNumber: `9${int(100000000, 999999999)}`,
        occupation: pick([
          "Business",
          "Teacher",
          "Engineer",
          "Doctor",
          "Service",
        ]),
        address: address(),
        createdAt: daysAgo(150),
        updatedAt: now,
      };

      guardians.push(guardian);

      studentGuardians.push({
        _id: oid(),
        schoolId: school._id,
        studentId: student._id,
        guardianId: guardian._id,
        relationship: pick(["FATHER", "MOTHER", "GUARDIAN"]),
        isPrimary: g === 0,
        canReceiveNotifications: true,
        createdAt: now,
      });
    }
  });

  group.teachers.forEach((teacher, i) =>
    teacherProfiles.push({
      _id: oid(),
      schoolId: school._id,
      userId: teacher._id,
      employeeNumber: `EMP-${runTag}-${school._id.toString().slice(-3)}-${String(i + 1).padStart(3, "0")}`,
      qualification: pick(["B.Ed", "M.Ed", "B.Sc, B.Ed", "M.Sc, B.Ed"]),
      specialization: pick(subjectNames),
      joiningDate: daysAgo(int(100, 2000)),
      employmentStatus: "ACTIVE",
      createdAt: daysAgo(100),
      updatedAt: now,
    }),
  );
}

remember("studentProfiles", studentProfiles);
insert("studentProfiles", studentProfiles);

remember("teacherProfiles", teacherProfiles);
insert("teacherProfiles", teacherProfiles);

remember("guardians", guardians);
insert("guardians", guardians);

remember("studentGuardians", studentGuardians);
insert("studentGuardians", studentGuardians);

// 14. STUDENT ENROLLMENTS
// 15. TEACHER ASSIGNMENTS
// 16. CLASS TEACHERS

const studentEnrollments = [];
const teacherAssignments = [];
const classTeachers = [];

for (const school of schools) {
  const group = usersBySchool[school._id.toString()];
  const year = academicYears.find(
    (y) => y.schoolId.equals(school._id) && y.isActive,
  );

  const schoolClasses = classes.filter((c) => c.schoolId.equals(school._id));

  const schoolSections = sections.filter((s) => s.schoolId.equals(school._id));

  const schoolSubjects = subjects.filter((s) => s.schoolId.equals(school._id));

  group.students.forEach((student, i) => {
    const cls = schoolClasses[i % schoolClasses.length];

    const sec = schoolSections.find(
      (s) => s.classId.equals(cls._id) && s.name === (i % 2 === 0 ? "A" : "B"),
    );

    studentEnrollments.push({
      _id: oid(),
      schoolId: school._id,
      studentId: student._id,
      classId: cls._id,
      sectionId: sec._id,
      academicYearId: year._id,
      enrollmentDate: daysAgo(int(5, 180)),
      status: "ACTIVE",
      createdAt: daysAgo(100),
      updatedAt: now,
    });
  });

  schoolClasses.forEach((cls) => {
    for (const sec of schoolSections.filter((s) => s.classId.equals(cls._id))) {
      classTeachers.push({
        _id: oid(),
        schoolId: school._id,
        teacherId: pick(group.teachers)._id,
        classId: cls._id,
        sectionId: sec._id,
        academicYearId: year._id,
        createdAt: daysAgo(100),
        updatedAt: now,
      });
    }
  });

  for (const teacher of group.teachers) {
    const cls = pick(schoolClasses);

    const sec = pick(schoolSections.filter((s) => s.classId.equals(cls._id)));

    const subject = pick(schoolSubjects);

    teacherAssignments.push({
      _id: oid(),
      schoolId: school._id,
      teacherId: teacher._id,
      classId: cls._id,
      sectionId: sec._id,
      subjectId: subject._id,
      academicYearId: year._id,
      createdAt: daysAgo(100),
      updatedAt: now,
    });
  }
}

remember("studentEnrollments", studentEnrollments);
insert("studentEnrollments", studentEnrollments);

remember("teacherAssignments", teacherAssignments);
insert("teacherAssignments", teacherAssignments);

remember("classTeachers", classTeachers);
insert("classTeachers", classTeachers);

// 17. STUDENT ATTENDANCE
// 18. TEACHER ATTENDANCE
// 19. LEAVE REQUESTS

const studentAttendances = [];
const teacherAttendances = [];
const leaveRequests = [];

for (const school of schools) {
  const group = usersBySchool[school._id.toString()];

  const year = academicYears.find(
    (y) => y.schoolId.equals(school._id) && y.isActive,
  );

  const enrollments = studentEnrollments.filter((e) =>
    e.schoolId.equals(school._id),
  );

  for (let d = CONFIG.attendanceDays; d >= 1; d--) {
    const date = daysAgo(d);
    date.setUTCHours(0, 0, 0, 0);

    enrollments.forEach((enrollment) =>
      studentAttendances.push({
        _id: oid(),
        schoolId: school._id,
        studentId: enrollment.studentId,
        classId: enrollment.classId,
        sectionId: enrollment.sectionId,
        academicYearId: year._id,
        date,
        status: pick(["PRESENT", "PRESENT", "PRESENT", "ABSENT", "LATE"]),
        remarks: "",
        markedBy: pick(group.teachers)._id,
        createdAt: date,
        updatedAt: date,
      }),
    );

    group.teachers.forEach((teacher) =>
      teacherAttendances.push({
        _id: oid(),
        schoolId: school._id,
        teacherId: teacher._id,
        academicYearId: year._id,
        date,
        status: pick(["PRESENT", "PRESENT", "PRESENT", "ABSENT", "LATE"]),
        remarks: "",
        createdAt: date,
        updatedAt: date,
      }),
    );
  }

  for (let i = 0; i < 3; i++) {
    const applicant = pick([...group.students, ...group.teachers]);
    const leaveStartOffset = int(1, 20);

    leaveRequests.push({
      _id: oid(),
      schoolId: school._id,
      userId: applicant._id,
      applicantType: group.students.some((s) => s._id.equals(applicant._id))
        ? "STUDENT"
        : "TEACHER",
      startDate: daysFromNow(leaveStartOffset),
      endDate: daysFromNow(leaveStartOffset + int(1, 3)),
      reason: pick([
        "Medical appointment",
        "Family function",
        "Personal reasons",
      ]),
      status: pick(["PENDING", "APPROVED", "REJECTED"]),
      reviewedBy: pick([group.admin._id, group.staff._id]),
      reviewedAt: now,
      createdAt: daysAgo(int(1, 20)),
      updatedAt: now,
    });
  }
}

remember("studentAttendances", studentAttendances);
insert("studentAttendances", studentAttendances);

remember("teacherAttendances", teacherAttendances);
insert("teacherAttendances", teacherAttendances);

remember("leaveRequests", leaveRequests);
insert("leaveRequests", leaveRequests);

// 20. TIMETABLES

const timetables = [];

for (const school of schools) {
  const group = usersBySchool[school._id.toString()];

  const year = academicYears.find(
    (y) => y.schoolId.equals(school._id) && y.isActive,
  );

  const schoolClasses = classes.filter((c) => c.schoolId.equals(school._id));

  const schoolSections = sections.filter((s) => s.schoolId.equals(school._id));

  const schoolSubjects = subjects.filter((s) => s.schoolId.equals(school._id));

  for (const cls of schoolClasses) {
    for (const sec of schoolSections.filter((s) => s.classId.equals(cls._id))) {
      for (let day = 1; day <= 5; day++) {
        for (let period = 1; period <= 4; period++) {
          const subject =
            schoolSubjects[(day + period) % schoolSubjects.length];

          timetables.push({
            _id: oid(),
            schoolId: school._id,
            academicYearId: year._id,
            classId: cls._id,
            sectionId: sec._id,
            dayOfWeek: day,
            period,
            subjectId: subject._id,
            teacherId: pick(group.teachers)._id,
            startTime: `${String(8 + period).padStart(2, "0")}:00`,
            endTime: `${String(9 + period).padStart(2, "0")}:00`,
            room: `Room ${int(1, 20)}`,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    }
  }
}

remember("timetables", timetables);
insert("timetables", timetables);

// 21. EXAMS
// 22. EXAM SUBJECTS
// 23. MARKS

const exams = [];
const examSubjects = [];
const marks = [];

for (const school of schools) {
  const year = academicYears.find(
    (y) => y.schoolId.equals(school._id) && y.isActive,
  );

  const schoolClasses = classes.filter((c) => c.schoolId.equals(school._id));

  const schoolSubjects = subjects.filter((s) => s.schoolId.equals(school._id));

  const enrollments = studentEnrollments.filter((e) =>
    e.schoolId.equals(school._id),
  );

  for (let i = 0; i < CONFIG.examsPerSchool; i++) {
    const exam = {
      _id: oid(),
      schoolId: school._id,
      academicYearId: year._id,
      name: i === 0 ? "Unit Test 1" : "Final Examination",
      examType: i === 0 ? "UNIT_TEST" : "FINAL",
      startDate: i === 0 ? daysAgo(20) : daysFromNow(30),
      endDate: i === 0 ? daysAgo(16) : daysFromNow(34),
      status: i === 0 ? "COMPLETED" : "SCHEDULED",
      createdAt: daysAgo(50),
      updatedAt: now,
    };

    exams.push(exam);

    for (const cls of schoolClasses) {
      for (const subject of schoolSubjects) {
        const examSubject = {
          _id: oid(),
          schoolId: school._id,
          examId: exam._id,
          classId: cls._id,
          subjectId: subject._id,
          maxMarks: 100,
          passingMarks: 35,
          examDate: exam.startDate,
          createdAt: now,
          updatedAt: now,
        };

        examSubjects.push(examSubject);

        if (exam.status === "COMPLETED") {
          enrollments
            .filter((e) => e.classId.equals(cls._id))
            .forEach((enrollment) => {
              const obtainedMarks = int(20, 100);

              marks.push({
                _id: oid(),
                schoolId: school._id,
                examId: exam._id,
                examSubjectId: examSubject._id,
                studentId: enrollment.studentId,
                obtainedMarks,
                maxMarks: 100,
                grade:
                  obtainedMarks >= 90
                    ? "A+"
                    : obtainedMarks >= 80
                      ? "A"
                      : obtainedMarks >= 70
                        ? "B"
                        : obtainedMarks >= 60
                          ? "C"
                          : obtainedMarks >= 35
                            ? "D"
                            : "F",
                remarks: obtainedMarks < 35 ? "Needs improvement" : "",
                createdAt: now,
                updatedAt: now,
              });
            });
        }
      }
    }
  }
}

remember("exams", exams);
insert("exams", exams);

remember("examSubjects", examSubjects);
insert("examSubjects", examSubjects);

remember("marks", marks);
insert("marks", marks);

// 33. LIBRARY BOOKS
// 34. BOOK LOANS
// 35. AUDIT LOGS

const libraryBooks = [];
const bookLoans = [];
const auditLogs = [];

const bookTitles = [
  ["Mathematics for Schools", "Education"],
  ["English Grammar", "Language"],
  ["Science Explorer", "Science"],
  ["World History", "History"],
  ["Computer Fundamentals", "Technology"],
  ["Gujarati Reader", "Language"],
  ["Hindi Stories", "Language"],
  ["General Knowledge", "Reference"],
  ["The Solar System", "Science"],
  ["Basic Algebra", "Mathematics"],
  ["Environmental Studies", "Science"],
  ["Geography Atlas", "Reference"],
];

for (const school of schools) {
  const group = usersBySchool[school._id.toString()];

  const schoolBooks = bookTitles
    .slice(0, CONFIG.booksPerSchool)
    .map(([title, category], i) => ({
      _id: oid(),
      schoolId: school._id,
      title,
      author: fullName(),
      isbn: `ISBN-${runTag}-${school._id.toString().slice(-3)}-${i + 1}`,
      category,
      totalCopies: int(5, 15),
      availableCopies: 0,
      shelfLocation: `${String.fromCharCode(65 + (i % 5))}-${int(1, 30)}`,
      createdAt: daysAgo(300),
      updatedAt: now,
    }));

  for (const book of schoolBooks) {
    book.availableCopies = book.totalCopies;
  }

  libraryBooks.push(...schoolBooks);

  const enrollments = studentEnrollments.filter((e) =>
    e.schoolId.equals(school._id),
  );

  for (let i = 0; i < Math.min(8, enrollments.length); i++) {
    const book = pick(schoolBooks);
    const returned = Math.random() < 0.65;

    bookLoans.push({
      _id: oid(),
      schoolId: school._id,
      bookId: book._id,
      studentId: enrollments[i].studentId,
      issuedAt: daysAgo(int(5, 50)),
      dueDate: daysAgo(int(-10, 20)),
      returnedAt: returned ? daysAgo(int(0, 10)) : null,
      fineAmount: returned ? 0 : int(0, 100),
      status: returned ? "RETURNED" : "ISSUED",
      issuedBy: group.staff._id,
      createdAt: daysAgo(20),
      updatedAt: now,
    });
  }

  auditLogs.push({
    _id: oid(),
    schoolId: school._id,
    userId: group.admin._id,
    action: "SEED_DATA_CREATED",
    entityType: "School",
    entityId: school._id,
    details: {
      runTag,
      generatedBy: "Setup.js",
    },
    createdAt: now,
  });
}

remember("libraryBooks", libraryBooks);
insert("libraryBooks", libraryBooks);

remember("bookLoans", bookLoans);
insert("bookLoans", bookLoans);

remember("auditLogs", auditLogs);
insert("auditLogs", auditLogs);

// FINAL SUMMARY

print("\nSeed complete.");
print(`Run tag: ${runTag}`);
print("Collection counts:");

for (const name of [
  "schools",
  "users",
  "roles",
  "permissions",
  "rolePermissions",
  "academicYears",
  "classes",
  "sections",
  "subjects",
  "studentProfiles",
  "teacherProfiles",
  "guardians",
  "studentGuardians",
  "studentEnrollments",
  "teacherAssignments",
  "classTeachers",
  "studentAttendances",
  "teacherAttendances",
  "leaveRequests",
  "timetables",
  "exams",
  "examSubjects",
  "marks",
  "feeStructures",
  "studentFees",
  "payments",
  "homework",
  "homeworkSubmissions",
  "announcements",
  "transportRoutes",
  "vehicles",
  "studentTransport",
  "libraryBooks",
  "bookLoans",
  "auditLogs",
]) {
  print(`${name}: ${database.getCollection(name).countDocuments({})}`);
}

// open cmd and enter this
// mongosh "mongodb://localhost:27017/school_management" --file "C:\Users\Neel\OneDrive\Desktop\Mongodb\School-Management\Setup.js"