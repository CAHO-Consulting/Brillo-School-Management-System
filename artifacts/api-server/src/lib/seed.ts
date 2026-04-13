import { db } from "@workspace/db";
import { sql as rawSql } from "drizzle-orm";
import {
  schoolsTable, classroomsTable, studentsTable,
  parentsTable, studentParentsTable, authorizedPickupsTable,
  staffTable, billingPlansTable, feePlansTable,
  studentBillingPlansTable, invoicesTable, invoiceLineItemsTable,
  activityPostsTable, activityPostStudentsTable, infantLogsTable,
  attendanceTable, messagesTable, announcementsTable, documentsTable,
  clockRecordsTable, auditLogTable
} from "@workspace/db";

export async function seedDatabase() {
  // Truncate all tables and reset sequences so IDs are always predictable
  await db.execute(rawSql`
    TRUNCATE TABLE
      audit_log, announcements, messages, documents,
      infant_logs, activity_post_students, activity_posts,
      clock_records, invoice_line_items, invoices,
      student_billing_plans, fee_plans, billing_plans,
      attendance, authorized_pickups, student_parents,
      parents, students, staff, classrooms, schools
    RESTART IDENTITY CASCADE
  `);

  // School
  const [school] = await db.insert(schoolsTable).values({
    name: "Sunrise Montessori",
    address: "1234 Barton Springs Rd, Austin, TX 78704",
    timezone: "America/Chicago",
    photoRetentionHours: 48,
    latePickupGraceMinutes: 10,
    paymentReference: "Zelle: sunrise@sunrisemontessori.com",
  }).returning();

  // Classrooms
  const [infantI] = await db.insert(classroomsTable).values({
    schoolId: school.id,
    name: "Infant I",
    minAgeMonths: 3,
    maxAgeMonths: 12,
    capacity: 8,
  }).returning();

  const [infantII] = await db.insert(classroomsTable).values({
    schoolId: school.id,
    name: "Infant II",
    minAgeMonths: 12,
    maxAgeMonths: 18,
    capacity: 8,
  }).returning();

  const [toddler] = await db.insert(classroomsTable).values({
    schoolId: school.id,
    name: "Toddler",
    minAgeMonths: 18,
    maxAgeMonths: 36,
    capacity: 12,
  }).returning();

  const [primary] = await db.insert(classroomsTable).values({
    schoolId: school.id,
    name: "Primary",
    minAgeMonths: 36,
    maxAgeMonths: 120,
    capacity: 16,
  }).returning();

  // Students
  const today = new Date();
  function daysAgo(d: number) {
    const date = new Date(today);
    date.setDate(date.getDate() - d);
    return date.toISOString().slice(0, 10);
  }
  function monthsAgo(m: number) {
    const date = new Date(today);
    date.setMonth(date.getMonth() - m);
    return date.toISOString().slice(0, 10);
  }
  function yearsAgo(y: number, extraMonths = 0) {
    const date = new Date(today);
    date.setFullYear(date.getFullYear() - y);
    date.setMonth(date.getMonth() - extraMonths);
    return date.toISOString().slice(0, 10);
  }

  const [luna] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: infantI.id,
    firstName: "Luna", lastName: "Martinez",
    dateOfBirth: monthsAgo(7), enrollmentDate: monthsAgo(5),
  }).returning();

  // Mia is Isabella's second child (older sibling in the Toddler room)
  const [mia] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: toddler.id,
    firstName: "Mia", lastName: "Martinez",
    dateOfBirth: yearsAgo(2, 3), enrollmentDate: monthsAgo(14),
  }).returning();

  const [mateo] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: infantII.id,
    firstName: "Mateo", lastName: "Chen",
    dateOfBirth: monthsAgo(14), enrollmentDate: monthsAgo(10),
  }).returning();

  const [sofia] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: toddler.id,
    firstName: "Sofia", lastName: "Patel",
    dateOfBirth: yearsAgo(2), enrollmentDate: monthsAgo(8),
  }).returning();

  const [oliver] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: toddler.id,
    firstName: "Oliver", lastName: "Kim",
    dateOfBirth: yearsAgo(2, 6), enrollmentDate: monthsAgo(12),
  }).returning();

  const [daria] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: primary.id,
    firstName: "Daria", lastName: "Reyes",
    dateOfBirth: yearsAgo(4), enrollmentDate: yearsAgo(1),
  }).returning();

  const [finn] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: primary.id,
    firstName: "Finn", lastName: "O'Brien",
    dateOfBirth: yearsAgo(5), enrollmentDate: yearsAgo(2),
  }).returning();

  const [amara] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: primary.id,
    firstName: "Amara", lastName: "Johnson",
    dateOfBirth: yearsAgo(8), enrollmentDate: yearsAgo(3),
  }).returning();

  const [noah] = await db.insert(studentsTable).values({
    schoolId: school.id, classroomId: primary.id,
    firstName: "Noah", lastName: "Williams",
    dateOfBirth: yearsAgo(10), enrollmentDate: yearsAgo(4),
  }).returning();

  const allStudents = [luna, mateo, sofia, oliver, daria, finn, amara, noah];

  // Parents (2 per student)
  const parentData = [
    // Luna's parents (Isabella is also Mia's mom — multi-child demo)
    { firstName: "Isabella", lastName: "Martinez", email: "isabella.martinez@email.com", phone: "(512) 555-0101" },
    { firstName: "Carlos", lastName: "Martinez", email: "carlos.martinez@email.com", phone: "(512) 555-0102" },
    // Mateo's parents
    { firstName: "Wei", lastName: "Chen", email: "wei.chen@email.com", phone: "(512) 555-0103" },
    { firstName: "Amy", lastName: "Chen", email: "amy.chen@email.com", phone: "(512) 555-0104" },
    // Sofia's parents
    { firstName: "Priya", lastName: "Patel", email: "priya.patel@email.com", phone: "(512) 555-0105" },
    { firstName: "Raj", lastName: "Patel", email: "raj.patel@email.com", phone: "(512) 555-0106" },
    // Oliver's parents
    { firstName: "Ji-Young", lastName: "Kim", email: "jiyoung.kim@email.com", phone: "(512) 555-0107" },
    { firstName: "David", lastName: "Kim", email: "david.kim@email.com", phone: "(512) 555-0108" },
    // Daria's parents
    { firstName: "Maria", lastName: "Reyes", email: "maria.reyes@email.com", phone: "(512) 555-0109" },
    { firstName: "Jose", lastName: "Reyes", email: "jose.reyes@email.com", phone: "(512) 555-0110" },
    // Finn's parents
    { firstName: "Siobhan", lastName: "O'Brien", email: "siobhan.obrien@email.com", phone: "(512) 555-0111" },
    { firstName: "Patrick", lastName: "O'Brien", email: "patrick.obrien@email.com", phone: "(512) 555-0112" },
    // Amara's parents
    { firstName: "Aisha", lastName: "Johnson", email: "aisha.johnson@email.com", phone: "(512) 555-0113" },
    { firstName: "Marcus", lastName: "Johnson", email: "marcus.johnson@email.com", phone: "(512) 555-0114" },
    // Noah's parents
    { firstName: "Sarah", lastName: "Williams", email: "sarah.williams@email.com", phone: "(512) 555-0115" },
    { firstName: "James", lastName: "Williams", email: "james.williams@email.com", phone: "(512) 555-0116" },
  ];

  const insertedParents = await db.insert(parentsTable).values(parentData).returning();

  // Link parents to students
  const relationships = ["Mother", "Father"];
  for (let i = 0; i < allStudents.length; i++) {
    const student = allStudents[i];
    const parent1 = insertedParents[i * 2];
    const parent2 = insertedParents[i * 2 + 1];
    await db.insert(studentParentsTable).values([
      { studentId: student.id, parentId: parent1.id, relationship: relationships[0] },
      { studentId: student.id, parentId: parent2.id, relationship: relationships[1] },
    ]);
  }

  // Isabella (parent 1) and Carlos (parent 2) also have Mia — multi-child demo
  const isabellaMartinez = insertedParents[0];
  const carlosMartinez = insertedParents[1];
  await db.insert(studentParentsTable).values([
    { studentId: mia.id, parentId: isabellaMartinez.id, relationship: "Mother" },
    { studentId: mia.id, parentId: carlosMartinez.id, relationship: "Father" },
  ]);

  // Authorized pickups
  const pickupData = allStudents.map(student => ([
    { studentId: student.id, name: "Grandma Rosa", relationship: "Grandmother" },
    { studentId: student.id, name: "Uncle Tom", relationship: "Uncle" },
  ])).flat();
  await db.insert(authorizedPickupsTable).values(pickupData);

  // Staff
  const [elenaVoss] = await db.insert(staffTable).values({
    schoolId: school.id, classroomId: infantI.id,
    firstName: "Elena", lastName: "Voss",
    email: "elena.voss@sunrisemontessori.com", phone: "(512) 555-0201",
    role: "teacher", startDate: yearsAgo(2),
  }).returning();

  const [jamesOkafor] = await db.insert(staffTable).values({
    schoolId: school.id, classroomId: infantII.id,
    firstName: "James", lastName: "Okafor",
    email: "james.okafor@sunrisemontessori.com", phone: "(512) 555-0202",
    role: "teacher", startDate: yearsAgo(1),
  }).returning();

  const [priyaSharma] = await db.insert(staffTable).values({
    schoolId: school.id, classroomId: toddler.id,
    firstName: "Priya", lastName: "Sharma",
    email: "priya.sharma@sunrisemontessori.com", phone: "(512) 555-0203",
    role: "elevated_teacher", startDate: yearsAgo(3),
  }).returning();

  const [carmenRivera] = await db.insert(staffTable).values({
    schoolId: school.id, classroomId: primary.id,
    firstName: "Carmen", lastName: "Rivera",
    email: "carmen.rivera@sunrisemontessori.com", phone: "(512) 555-0204",
    role: "teacher", startDate: yearsAgo(2),
  }).returning();

  const [dianaWalsh] = await db.insert(staffTable).values({
    schoolId: school.id,
    firstName: "Diana", lastName: "Walsh",
    email: "diana.walsh@sunrisemontessori.com", phone: "(512) 555-0205",
    role: "administrator", startDate: yearsAgo(5),
  }).returning();

  const [samTorres] = await db.insert(staffTable).values({
    schoolId: school.id,
    firstName: "Sam", lastName: "Torres",
    email: "sam.torres@sunrisemontessori.com", phone: "(512) 555-0206",
    role: "super_admin", startDate: yearsAgo(6),
  }).returning();

  // Clock records for staff (this week)
  const now = new Date();
  const clockIn1 = new Date(now);
  clockIn1.setHours(7, 45, 0, 0);
  await db.insert(clockRecordsTable).values({
    staffId: elenaVoss.id,
    clockIn: clockIn1,
  });
  await db.insert(clockRecordsTable).values({
    staffId: jamesOkafor.id,
    clockIn: clockIn1,
  });
  await db.insert(clockRecordsTable).values({
    staffId: priyaSharma.id,
    clockIn: clockIn1,
  });

  // Yesterday's clocks (with clock-out)
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayIn = new Date(yesterday);
  yesterdayIn.setHours(7, 45, 0, 0);
  const yesterdayOut = new Date(yesterday);
  yesterdayOut.setHours(16, 30, 0, 0);

  await db.insert(clockRecordsTable).values([
    { staffId: elenaVoss.id, clockIn: yesterdayIn, clockOut: yesterdayOut },
    { staffId: jamesOkafor.id, clockIn: yesterdayIn, clockOut: yesterdayOut },
    { staffId: priyaSharma.id, clockIn: yesterdayIn, clockOut: yesterdayOut },
    { staffId: carmenRivera.id, clockIn: yesterdayIn, clockOut: yesterdayOut },
  ]);

  // Billing plans
  const [fullTime] = await db.insert(billingPlansTable).values({
    schoolId: school.id, name: "Full-Time Monthly", rateCents: 180000, cycle: "monthly"
  }).returning();

  const [partTime] = await db.insert(billingPlansTable).values({
    schoolId: school.id, name: "Part-Time Monthly", rateCents: 110000, cycle: "monthly"
  }).returning();

  const [threeDay] = await db.insert(billingPlansTable).values({
    schoolId: school.id, name: "3-Day Weekly", rateCents: 90000, cycle: "monthly"
  }).returning();

  // Fee plans
  const [latePickupFee] = await db.insert(feePlansTable).values({
    schoolId: school.id, name: "Late Pickup Fee", amountCents: 2500, feeType: "one_time"
  }).returning();

  const [registrationFee] = await db.insert(feePlansTable).values({
    schoolId: school.id, name: "Annual Registration Fee", amountCents: 15000, feeType: "recurring", recurrenceCycle: "annually"
  }).returning();

  const [supplyFee] = await db.insert(feePlansTable).values({
    schoolId: school.id, name: "Supply Fee", amountCents: 7500, feeType: "recurring", recurrenceCycle: "annually"
  }).returning();

  // Assign billing plans to students — snapshot name/rate/cycle at assignment time
  const todayStr = today.toISOString().slice(0, 10);
  const snap = (plan: typeof fullTime) => ({
    snapshotName: plan.name, snapshotRateCents: plan.rateCents, snapshotCycle: plan.cycle,
  });
  await db.insert(studentBillingPlansTable).values([
    { studentId: luna.id,  billingPlanId: fullTime.id, assignedDate: monthsAgo(5),  ...snap(fullTime) },
    { studentId: mia.id,   billingPlanId: partTime.id, assignedDate: monthsAgo(14), ...snap(partTime) },
    { studentId: mateo.id, billingPlanId: fullTime.id, assignedDate: monthsAgo(10), ...snap(fullTime) },
    { studentId: sofia.id, billingPlanId: partTime.id, assignedDate: monthsAgo(8),  ...snap(partTime) },
    { studentId: oliver.id,billingPlanId: fullTime.id, assignedDate: monthsAgo(12), ...snap(fullTime) },
    { studentId: daria.id, billingPlanId: fullTime.id, assignedDate: yearsAgo(1),   ...snap(fullTime) },
    { studentId: finn.id,  billingPlanId: threeDay.id, assignedDate: yearsAgo(2),   ...snap(threeDay) },
    { studentId: amara.id, billingPlanId: partTime.id, assignedDate: yearsAgo(3),   ...snap(partTime) },
    { studentId: noah.id,  billingPlanId: fullTime.id, assignedDate: yearsAgo(4),   ...snap(fullTime) },
  ]);

  // Generate invoices (mix of statuses)
  const getNextMonth = () => {
    const d = new Date(today);
    d.setMonth(d.getMonth() + 1);
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  };

  // Luna's invoices
  const [lunaInv1] = await db.insert(invoicesTable).values({
    studentId: luna.id, billingPlanId: fullTime.id,
    issuedDate: daysAgo(15), dueDate: daysAgo(1),
    status: "overdue", totalCents: 180000,
    paymentReference: school.paymentReference,
  }).returning();
  await db.insert(invoiceLineItemsTable).values([
    { invoiceId: lunaInv1.id, description: "Full-Time Monthly Tuition (March)", amountCents: 180000, lineType: "tuition" },
  ]);

  const [lunaInv2] = await db.insert(invoicesTable).values({
    studentId: luna.id, billingPlanId: fullTime.id,
    issuedDate: today.toISOString().slice(0, 10), dueDate: getNextMonth(),
    status: "due", totalCents: 180000,
    paymentReference: school.paymentReference,
  }).returning();
  await db.insert(invoiceLineItemsTable).values([
    { invoiceId: lunaInv2.id, description: "Full-Time Monthly Tuition (April)", amountCents: 180000, lineType: "tuition" },
  ]);

  // Mateo's invoice (paid)
  const [mateoInv] = await db.insert(invoicesTable).values({
    studentId: mateo.id, billingPlanId: fullTime.id,
    issuedDate: daysAgo(30), dueDate: daysAgo(2),
    status: "paid", totalCents: 185000,
    paymentReference: school.paymentReference,
  }).returning();
  await db.insert(invoiceLineItemsTable).values([
    { invoiceId: mateoInv.id, description: "Full-Time Monthly Tuition (March)", amountCents: 180000, lineType: "tuition" },
    { invoiceId: mateoInv.id, description: "Supply Fee", amountCents: 5000, lineType: "fee" },
  ]);

  // Sofia's invoice (due)
  const [sofiaInv] = await db.insert(invoicesTable).values({
    studentId: sofia.id, billingPlanId: partTime.id,
    issuedDate: today.toISOString().slice(0, 10), dueDate: getNextMonth(),
    status: "due", totalCents: 110000,
    paymentReference: school.paymentReference,
  }).returning();
  await db.insert(invoiceLineItemsTable).values([
    { invoiceId: sofiaInv.id, description: "Part-Time Monthly Tuition (April)", amountCents: 110000, lineType: "tuition" },
  ]);

  // Oliver (overdue)
  const [oliverInv] = await db.insert(invoicesTable).values({
    studentId: oliver.id, billingPlanId: fullTime.id,
    issuedDate: daysAgo(20), dueDate: daysAgo(5),
    status: "overdue", totalCents: 187500,
    paymentReference: school.paymentReference,
  }).returning();
  await db.insert(invoiceLineItemsTable).values([
    { invoiceId: oliverInv.id, description: "Full-Time Monthly Tuition (March)", amountCents: 180000, lineType: "tuition" },
    { invoiceId: oliverInv.id, description: "Late Pickup Fee", amountCents: 2500, lineType: "fee" },
    { invoiceId: oliverInv.id, description: "Supply Fee", amountCents: 5000, lineType: "fee" },
  ]);

  // Attendance (today — some checked in, some not)
  const todayDateStr = today.toISOString().slice(0, 10);
  const checkInTime = new Date(today);
  checkInTime.setHours(8, 15, 0, 0);

  await db.insert(attendanceTable).values([
    {
      studentId: luna.id, date: todayDateStr,
      checkInTime, dropOffPerson: "Isabella Martinez",
    },
    {
      studentId: mia.id, date: todayDateStr,
      checkInTime, dropOffPerson: "Carlos Martinez",
    },
    {
      studentId: mateo.id, date: todayDateStr,
      checkInTime, dropOffPerson: "Wei Chen",
    },
    {
      studentId: sofia.id, date: todayDateStr,
      checkInTime, dropOffPerson: "Priya Patel",
    },
    {
      studentId: daria.id, date: todayDateStr,
      checkInTime, dropOffPerson: "Maria Reyes",
    },
    {
      studentId: finn.id, date: todayDateStr,
      checkInTime, dropOffPerson: "Patrick O'Brien",
    },
  ]);

  // Yesterday's attendance (fully checked out)
  const yesterdayDateStr = yesterday.toISOString().slice(0, 10);
  const yesterdayCheckIn = new Date(yesterday);
  yesterdayCheckIn.setHours(8, 0, 0, 0);
  const yesterdayCheckOut = new Date(yesterday);
  yesterdayCheckOut.setHours(16, 0, 0, 0);
  await db.insert(attendanceTable).values([
    { studentId: luna.id, date: yesterdayDateStr, checkInTime: yesterdayCheckIn, checkOutTime: yesterdayCheckOut, dropOffPerson: "Isabella Martinez", pickupPerson: "Carlos Martinez", pickupAuthorized: true },
    { studentId: mateo.id, date: yesterdayDateStr, checkInTime: yesterdayCheckIn, checkOutTime: yesterdayCheckOut, dropOffPerson: "Wei Chen", pickupPerson: "Amy Chen", pickupAuthorized: true },
  ]);

  // Activity posts
  const post1CreatedAt = new Date(today);
  post1CreatedAt.setHours(9, 30, 0, 0);
  const [post1] = await db.insert(activityPostsTable).values({
    staffId: elenaVoss.id,
    content: "Luna had a wonderful morning today! She was very engaged with the sensory play station and showed great focus during tummy time.",
    photoUrl: "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=800&q=80",
    createdAt: post1CreatedAt,
  }).returning();
  await db.insert(activityPostStudentsTable).values({ activityPostId: post1.id, studentId: luna.id });

  const post2CreatedAt = new Date(today);
  post2CreatedAt.setHours(10, 15, 0, 0);
  const [post2] = await db.insert(activityPostsTable).values({
    staffId: elenaVoss.id,
    content: "Luna tried solid foods for the first time today — sweet potato puree! She was so curious about the new texture. A big milestone! 🌟",
    photoUrl: "https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=800&q=80",
    createdAt: post2CreatedAt,
  }).returning();
  await db.insert(activityPostStudentsTable).values({ activityPostId: post2.id, studentId: luna.id });

  const post3CreatedAt = new Date(today);
  post3CreatedAt.setHours(11, 0, 0, 0);
  const [post3] = await db.insert(activityPostsTable).values({
    staffId: priyaSharma.id,
    content: "Sofia and Oliver had a great collaborative art session today. They worked together on a finger painting project with such beautiful cooperation!",
    photoUrl: "https://images.unsplash.com/photo-1560421683-6856ea585c78?w=800&q=80",
    createdAt: post3CreatedAt,
  }).returning();
  await db.insert(activityPostStudentsTable).values([
    { activityPostId: post3.id, studentId: sofia.id },
    { activityPostId: post3.id, studentId: oliver.id },
  ]);

  const post4CreatedAt = new Date(today);
  post4CreatedAt.setHours(8, 45, 0, 0);
  const [post4] = await db.insert(activityPostsTable).values({
    staffId: carmenRivera.id,
    content: "Daria showed incredible reading progress today, advancing to the next reading level. She read her first full story independently!",
    createdAt: post4CreatedAt,
  }).returning();
  await db.insert(activityPostStudentsTable).values({ activityPostId: post4.id, studentId: daria.id });

  // Activity post for Mia (Isabella's second child)
  const post5CreatedAt = new Date(today);
  post5CreatedAt.setHours(10, 0, 0, 0);
  const [post5] = await db.insert(activityPostsTable).values({
    staffId: priyaSharma.id,
    content: "Mia had such a curious morning! She spent a long time exploring the color mixing activity and was delighted to discover orange from red and yellow.",
    photoUrl: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&q=80",
    createdAt: post5CreatedAt,
  }).returning();
  await db.insert(activityPostStudentsTable).values({ activityPostId: post5.id, studentId: mia.id });

  // Infant logs for Luna (today)
  const logTime1 = new Date(today);
  logTime1.setHours(8, 30, 0, 0);
  await db.insert(infantLogsTable).values({
    studentId: luna.id, staffId: elenaVoss.id,
    logType: "health_check", loggedAt: logTime1,
    healthNote: "Luna arrived in great spirits, no visible concerns. Temperature normal.",
  });

  const logTime2 = new Date(today);
  logTime2.setHours(9, 0, 0, 0);
  await db.insert(infantLogsTable).values({
    studentId: luna.id, staffId: elenaVoss.id,
    logType: "feeding", loggedAt: logTime2,
    feedingType: "breast_milk", feedingAmountMl: 120,
  });

  const logTime3 = new Date(today);
  logTime3.setHours(9, 30, 0, 0);
  await db.insert(infantLogsTable).values({
    studentId: luna.id, staffId: elenaVoss.id,
    logType: "diaper", loggedAt: logTime3,
    diaperType: "wet",
  });

  const napStart = new Date(today);
  napStart.setHours(10, 0, 0, 0);
  const napEnd = new Date(today);
  napEnd.setHours(11, 15, 0, 0);
  await db.insert(infantLogsTable).values({
    studentId: luna.id, staffId: elenaVoss.id,
    logType: "nap", loggedAt: napStart,
    napStart, napEnd, sleepPosition: "back",
  });

  const logTime5 = new Date(today);
  logTime5.setHours(11, 30, 0, 0);
  await db.insert(infantLogsTable).values({
    studentId: luna.id, staffId: elenaVoss.id,
    logType: "feeding", loggedAt: logTime5,
    feedingType: "solids", feedingAmountMl: 60,
  });

  // Infant logs for Mateo
  await db.insert(infantLogsTable).values({
    studentId: mateo.id, staffId: jamesOkafor.id,
    logType: "feeding", loggedAt: logTime2,
    feedingType: "formula", feedingAmountMl: 150,
  });

  await db.insert(infantLogsTable).values({
    studentId: mateo.id, staffId: jamesOkafor.id,
    logType: "diaper", loggedAt: logTime3,
    diaperType: "bm",
  });

  // Documents
  const thirtyDaysFromNow = new Date(today);
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  const sixMonthsFromNow = new Date(today);
  sixMonthsFromNow.setMonth(sixMonthsFromNow.getMonth() + 6);

  await db.insert(documentsTable).values([
    {
      studentId: luna.id, uploadedById: 1, uploadedByType: "staff",
      fileName: "Luna_Immunization_Record.pdf", documentType: "Immunization Record",
      uploadDate: monthsAgo(5),
      expirationDate: sixMonthsFromNow.toISOString().slice(0, 10),
    },
    {
      studentId: luna.id, uploadedById: 1, uploadedByType: "parent",
      fileName: "Luna_Emergency_Contact.pdf", documentType: "Emergency Contact Form",
      uploadDate: monthsAgo(5),
    },
    {
      studentId: mateo.id, uploadedById: 1, uploadedByType: "staff",
      fileName: "Mateo_Immunization_Record.pdf", documentType: "Immunization Record",
      uploadDate: monthsAgo(10),
      expirationDate: thirtyDaysFromNow.toISOString().slice(0, 10), // expiring soon
    },
    {
      studentId: sofia.id, uploadedById: 1, uploadedByType: "staff",
      fileName: "Sofia_Physical_Exam.pdf", documentType: "Physical Examination",
      uploadDate: monthsAgo(8),
      expirationDate: daysAgo(5), // expired
    },
    {
      studentId: daria.id, uploadedById: 1, uploadedByType: "staff",
      fileName: "Daria_Enrollment_Agreement.pdf", documentType: "Enrollment Agreement",
      uploadDate: yearsAgo(1),
    },
  ]);

  // Messages
  const parent1Id = insertedParents[0].id; // Isabella Martinez (Luna's mom)
  const sentAt1 = new Date(today);
  sentAt1.setHours(8, 30, 0, 0);
  await db.insert(messagesTable).values({
    senderId: parent1Id, senderType: "parent",
    recipientId: elenaVoss.id, recipientType: "staff",
    content: "Good morning! Luna seemed a bit fussy this morning. Can you let me know how she's doing?",
    sentAt: sentAt1,
  });

  const sentAt2 = new Date(today);
  sentAt2.setHours(10, 15, 0, 0);
  await db.insert(messagesTable).values({
    senderId: elenaVoss.id, senderType: "staff",
    recipientId: parent1Id, recipientType: "parent",
    content: "Hi Isabella! Luna is doing wonderfully now. She had a great nap and just finished her feeding. She's all smiles!",
    sentAt: sentAt2,
  });

  // Announcements
  const ann1SentAt = new Date(today);
  ann1SentAt.setDate(ann1SentAt.getDate() - 2);
  await db.insert(announcementsTable).values({
    staffId: dianaWalsh.id,
    target: "all_families",
    content: "Reminder: Spring Picture Day is coming up on Friday, April 18th. Please dress your little ones in their best outfits! Individual and class photos will be available for purchase.",
    sentAt: ann1SentAt,
  });

  const ann2SentAt = new Date(today);
  ann2SentAt.setDate(ann2SentAt.getDate() - 1);
  await db.insert(announcementsTable).values({
    staffId: priyaSharma.id,
    target: "classroom",
    classroomId: toddler.id,
    content: "Toddler Room Update: We will be starting our garden project next week! Please send your child with old clothes on Tuesday as we'll be doing some outdoor planting.",
    sentAt: ann2SentAt,
  });
}
