import * as zod from "zod";

export const HealthCheckResponse = zod.object({
  status: zod.string(),
});

export const ResetSeedResponse = zod.object({
  message: zod.string(),
});

export const ListClassroomsResponseItem = zod.object({
  id: zod.number(),
  name: zod.string(),
  minAgeMonths: zod.number(),
  maxAgeMonths: zod.number(),
  capacity: zod.number(),
  checkedInCount: zod.number(),
  isInfantRoom: zod.boolean(),
});
export const ListClassroomsResponse = zod.array(ListClassroomsResponseItem);

export const ListStudentsQueryParams = zod.object({
  classroom_id: zod.coerce.number().optional(),
  status: zod.enum(["checked_in", "checked_out"]).optional(),
});

export const ListStudentsResponseItem = zod.object({
  id: zod.number(),
  firstName: zod.string(),
  lastName: zod.string(),
  dateOfBirth: zod.string(),
  enrollmentDate: zod.string(),
  classroomId: zod.number(),
  classroomName: zod.string(),
  isCheckedIn: zod.boolean(),
  checkInTime: zod.string().nullish(),
  ageMonths: zod.number(),
});
export const ListStudentsResponse = zod.array(ListStudentsResponseItem);

export const CreateStudentBody = zod.object({
  firstName: zod.string(),
  lastName: zod.string(),
  dateOfBirth: zod.string(),
  classroomId: zod.number(),
  enrollmentDate: zod.string(),
});

export const GetStudentParams = zod.object({
  id: zod.coerce.number(),
});

export const GetStudentResponse = zod.object({
  id: zod.number(),
  firstName: zod.string(),
  lastName: zod.string(),
  dateOfBirth: zod.string(),
  enrollmentDate: zod.string(),
  classroomId: zod.number(),
  classroomName: zod.string(),
  isCheckedIn: zod.boolean(),
  ageMonths: zod.number(),
  parents: zod.array(
    zod.object({
      id: zod.number(),
      firstName: zod.string(),
      lastName: zod.string(),
      email: zod.string(),
      phone: zod.string(),
      relationship: zod.string().nullish(),
      notificationPush: zod.boolean(),
      notificationSms: zod.boolean(),
      notificationEmail: zod.boolean(),
    }),
  ),
  authorizedPickups: zod.array(
    zod.object({
      id: zod.number(),
      name: zod.string(),
      relationship: zod.string(),
    }),
  ),
  billingPlan: zod
    .object({
      id: zod.number(),
      name: zod.string(),
      rateCents: zod.number(),
      cycle: zod.enum([
        "weekly",
        "biweekly",
        "monthly",
        "every6months",
        "annually",
      ]),
    })
    .nullish(),
});

export const GetStudentActivityParams = zod.object({
  id: zod.coerce.number(),
});

export const GetStudentActivityResponseItem = zod.object({
  id: zod.number(),
  staffId: zod.number(),
  staffName: zod.string(),
  content: zod.string(),
  photoUrl: zod.string().nullish(),
  createdAt: zod.string(),
  studentIds: zod.array(zod.number()),
});
export const GetStudentActivityResponse = zod.array(
  GetStudentActivityResponseItem,
);

export const GetStudentInfantLogsParams = zod.object({
  id: zod.coerce.number(),
});

export const GetStudentInfantLogsResponseItem = zod.object({
  id: zod.number(),
  studentId: zod.number(),
  staffId: zod.number(),
  staffName: zod.string(),
  logType: zod.enum(["feeding", "diaper", "nap", "health_check"]),
  loggedAt: zod.string(),
  feedingType: zod
    .union([
      zod.literal("breast_milk"),
      zod.literal("formula"),
      zod.literal("solids"),
      zod.literal(null),
    ])
    .nullish(),
  feedingAmountMl: zod.number().nullish(),
  diaperType: zod
    .union([
      zod.literal("wet"),
      zod.literal("bm"),
      zod.literal("both"),
      zod.literal(null),
    ])
    .nullish(),
  napStart: zod.string().nullish(),
  napEnd: zod.string().nullish(),
  sleepPosition: zod
    .union([
      zod.literal("back"),
      zod.literal("side"),
      zod.literal("stomach"),
      zod.literal(null),
    ])
    .nullish(),
  healthNote: zod.string().nullish(),
});
export const GetStudentInfantLogsResponse = zod.array(
  GetStudentInfantLogsResponseItem,
);

export const GetStudentInvoicesParams = zod.object({
  id: zod.coerce.number(),
});

export const GetStudentInvoicesResponseItem = zod.object({
  id: zod.number(),
  studentId: zod.number(),
  studentName: zod.string(),
  billingPlanId: zod.number().nullish(),
  issuedDate: zod.string(),
  dueDate: zod.string(),
  status: zod.enum(["draft", "due", "paid", "overdue"]),
  totalCents: zod.number(),
  paymentReference: zod.string().nullish(),
});
export const GetStudentInvoicesResponse = zod.array(
  GetStudentInvoicesResponseItem,
);

export const GetStudentDocumentsParams = zod.object({
  id: zod.coerce.number(),
});

export const GetStudentDocumentsResponseItem = zod.object({
  id: zod.number(),
  studentId: zod.number(),
  uploadedById: zod.number(),
  uploadedByType: zod.enum(["staff", "parent"]),
  fileName: zod.string(),
  fileUrl: zod.string().nullish(),
  documentType: zod.string(),
  uploadDate: zod.string(),
  expirationDate: zod.string().nullish(),
  status: zod.enum(["valid", "expiring_soon", "expired"]),
});
export const GetStudentDocumentsResponse = zod.array(
  GetStudentDocumentsResponseItem,
);

export const UploadStudentDocumentParams = zod.object({
  id: zod.coerce.number(),
});

export const UploadStudentDocumentBody = zod.object({
  uploadedById: zod.number(),
  uploadedByType: zod.enum(["staff", "parent"]),
  fileName: zod.string(),
  fileUrl: zod.string().nullish(),
  documentType: zod.string(),
  expirationDate: zod.string().nullish(),
});

export const AddStudentParentParams = zod.object({
  id: zod.coerce.number(),
});

export const AddStudentParentBody = zod.object({
  firstName: zod.string(),
  lastName: zod.string(),
  email: zod.string(),
  phone: zod.string(),
  relationship: zod.string(),
});

export const CheckInStudentBody = zod.object({
  studentId: zod.number(),
  dropOffPerson: zod.string(),
});

export const CheckInStudentResponse = zod.object({
  id: zod.number(),
  studentId: zod.number(),
  studentName: zod.string(),
  date: zod.string(),
  checkInTime: zod.string().nullish(),
  checkOutTime: zod.string().nullish(),
  dropOffPerson: zod.string().nullish(),
  pickupPerson: zod.string().nullish(),
  pickupAuthorized: zod.boolean().nullish(),
  absenceReason: zod.string().nullish(),
});

export const CheckOutStudentBody = zod.object({
  studentId: zod.number(),
  pickupPerson: zod.string(),
  pickupAuthorized: zod.boolean(),
});

export const CheckOutStudentResponse = zod.object({
  id: zod.number(),
  studentId: zod.number(),
  studentName: zod.string(),
  date: zod.string(),
  checkInTime: zod.string().nullish(),
  checkOutTime: zod.string().nullish(),
  dropOffPerson: zod.string().nullish(),
  pickupPerson: zod.string().nullish(),
  pickupAuthorized: zod.boolean().nullish(),
  absenceReason: zod.string().nullish(),
});

export const LogAbsenceBody = zod.object({
  studentId: zod.number(),
  reason: zod.enum(["sick", "vacation", "appointment", "other"]),
});

export const LogAbsenceResponse = zod.object({
  message: zod.string(),
});

export const GetTodayAttendanceResponseItem = zod.object({
  id: zod.number(),
  studentId: zod.number(),
  studentName: zod.string(),
  date: zod.string(),
  checkInTime: zod.string().nullish(),
  checkOutTime: zod.string().nullish(),
  dropOffPerson: zod.string().nullish(),
  pickupPerson: zod.string().nullish(),
  pickupAuthorized: zod.boolean().nullish(),
  absenceReason: zod.string().nullish(),
});
export const GetTodayAttendanceResponse = zod.array(
  GetTodayAttendanceResponseItem,
);

export const ListStaffResponseItem = zod.object({
  id: zod.number(),
  firstName: zod.string(),
  lastName: zod.string(),
  email: zod.string(),
  phone: zod.string(),
  role: zod.enum([
    "teacher",
    "elevated_teacher",
    "administrator",
    "super_admin",
  ]),
  classroomId: zod.number().nullish(),
  classroomName: zod.string().nullish(),
  startDate: zod.string(),
  isClockedIn: zod.boolean(),
  clockInTime: zod.string().nullish(),
});
export const ListStaffResponse = zod.array(ListStaffResponseItem);

export const CreateStaffBody = zod.object({
  firstName: zod.string(),
  lastName: zod.string(),
  email: zod.string(),
  phone: zod.string(),
  role: zod.enum([
    "teacher",
    "elevated_teacher",
    "administrator",
    "super_admin",
  ]),
  classroomId: zod.number().nullish(),
  startDate: zod.string(),
});

export const GetStaffClockRecordsParams = zod.object({
  id: zod.coerce.number(),
});

export const getStaffClockRecordsQueryWeeksDefault = 4;

export const GetStaffClockRecordsQueryParams = zod.object({
  weeks: zod.coerce.number().default(getStaffClockRecordsQueryWeeksDefault),
});

export const GetStaffClockRecordsResponseItem = zod.object({
  id: zod.number(),
  staffId: zod.number(),
  clockIn: zod.string(),
  clockOut: zod.string().nullish(),
  totalHours: zod.number().nullish(),
  editedBy: zod.number().nullish(),
  editedAt: zod.string().nullish(),
});
export const GetStaffClockRecordsResponse = zod.array(
  GetStaffClockRecordsResponseItem,
);

export const ClockInParams = zod.object({
  id: zod.coerce.number(),
});

export const ClockInResponse = zod.object({
  id: zod.number(),
  staffId: zod.number(),
  clockIn: zod.string(),
  clockOut: zod.string().nullish(),
  totalHours: zod.number().nullish(),
  editedBy: zod.number().nullish(),
  editedAt: zod.string().nullish(),
});

export const ClockOutParams = zod.object({
  id: zod.coerce.number(),
});

export const ClockOutResponse = zod.object({
  id: zod.number(),
  staffId: zod.number(),
  clockIn: zod.string(),
  clockOut: zod.string().nullish(),
  totalHours: zod.number().nullish(),
  editedBy: zod.number().nullish(),
  editedAt: zod.string().nullish(),
});

export const GetStaffHoursParams = zod.object({
  id: zod.coerce.number(),
});

export const GetStaffHoursResponse = zod.object({
  currentWeekHours: zod.number(),
  dailyBreakdown: zod.array(
    zod.object({
      date: zod.string(),
      hours: zod.number(),
    }),
  ),
  previousWeeks: zod.array(
    zod.object({
      weekStart: zod.string(),
      totalHours: zod.number(),
    }),
  ),
});

export const UpdateClockRecordParams = zod.object({
  id: zod.coerce.number(),
});

export const UpdateClockRecordBody = zod.object({
  clockIn: zod.string(),
  clockOut: zod.string().nullish(),
  editedById: zod.number(),
});

export const UpdateClockRecordResponse = zod.object({
  id: zod.number(),
  staffId: zod.number(),
  clockIn: zod.string(),
  clockOut: zod.string().nullish(),
  totalHours: zod.number().nullish(),
  editedBy: zod.number().nullish(),
  editedAt: zod.string().nullish(),
});

export const CreateActivityPostBody = zod.object({
  staffId: zod.number(),
  content: zod.string(),
  photoUrl: zod.string().nullish(),
  studentIds: zod.array(zod.number()),
});

export const CreateInfantLogBody = zod.object({
  studentId: zod.number(),
  staffId: zod.number(),
  logType: zod.enum(["feeding", "diaper", "nap", "health_check"]),
  feedingType: zod.string().nullish(),
  feedingAmountMl: zod.number().nullish(),
  diaperType: zod.string().nullish(),
  napStart: zod.string().nullish(),
  napEnd: zod.string().nullish(),
  sleepPosition: zod.string().nullish(),
  healthNote: zod.string().nullish(),
});

export const ListBillingPlansResponseItem = zod.object({
  id: zod.number(),
  name: zod.string(),
  rateCents: zod.number(),
  cycle: zod.enum([
    "weekly",
    "biweekly",
    "monthly",
    "every6months",
    "annually",
  ]),
});
export const ListBillingPlansResponse = zod.array(ListBillingPlansResponseItem);

export const CreateBillingPlanBody = zod.object({
  name: zod.string(),
  rateCents: zod.number(),
  cycle: zod.enum([
    "weekly",
    "biweekly",
    "monthly",
    "every6months",
    "annually",
  ]),
});

export const ListFeePlansResponseItem = zod.object({
  id: zod.number(),
  name: zod.string(),
  amountCents: zod.number(),
  feeType: zod.enum(["one_time", "recurring"]),
  recurrenceCycle: zod.string().nullish(),
});
export const ListFeePlansResponse = zod.array(ListFeePlansResponseItem);

export const CreateFeePlanBody = zod.object({
  name: zod.string(),
  amountCents: zod.number(),
  feeType: zod.enum(["one_time", "recurring"]),
  recurrenceCycle: zod.string().nullish(),
});

export const ListInvoicesQueryParams = zod.object({
  status: zod.enum(["all", "draft", "due", "paid", "overdue"]).optional(),
  student_id: zod.coerce.number().optional(),
});

export const ListInvoicesResponseItem = zod.object({
  id: zod.number(),
  studentId: zod.number(),
  studentName: zod.string(),
  billingPlanId: zod.number().nullish(),
  issuedDate: zod.string(),
  dueDate: zod.string(),
  status: zod.enum(["draft", "due", "paid", "overdue"]),
  totalCents: zod.number(),
  paymentReference: zod.string().nullish(),
});
export const ListInvoicesResponse = zod.array(ListInvoicesResponseItem);

export const CreateInvoiceBody = zod.object({
  studentId: zod.number(),
  billingPlanId: zod.number(),
  dueDate: zod.string(),
});

export const UpdateInvoiceParams = zod.object({
  id: zod.coerce.number(),
});

export const UpdateInvoiceBody = zod.object({
  status: zod.enum(["draft", "due", "paid", "overdue"]),
});

export const UpdateInvoiceResponse = zod.object({
  id: zod.number(),
  studentId: zod.number(),
  studentName: zod.string(),
  billingPlanId: zod.number().nullish(),
  issuedDate: zod.string(),
  dueDate: zod.string(),
  status: zod.enum(["draft", "due", "paid", "overdue"]),
  totalCents: zod.number(),
  paymentReference: zod.string().nullish(),
});

export const GetInvoiceLineItemsParams = zod.object({
  id: zod.coerce.number(),
});

export const GetInvoiceLineItemsResponseItem = zod.object({
  id: zod.number(),
  invoiceId: zod.number(),
  description: zod.string(),
  amountCents: zod.number(),
  lineType: zod.enum(["tuition", "fee", "adjustment"]),
});
export const GetInvoiceLineItemsResponse = zod.array(
  GetInvoiceLineItemsResponseItem,
);

export const GetMessagesParams = zod.object({
  userId: zod.coerce.number(),
});

export const GetMessagesQueryParams = zod.object({
  userType: zod.enum(["staff", "parent"]),
});

export const GetMessagesResponseItem = zod.object({
  recipientId: zod.number(),
  recipientType: zod.enum(["staff", "parent"]),
  recipientName: zod.string(),
  lastMessage: zod.string(),
  lastMessageAt: zod.string(),
  unreadCount: zod.number(),
  studentName: zod.string().nullish(),
});
export const GetMessagesResponse = zod.array(GetMessagesResponseItem);

export const SendMessageBody = zod.object({
  senderId: zod.number(),
  senderType: zod.enum(["staff", "parent"]),
  recipientId: zod.number(),
  recipientType: zod.enum(["staff", "parent"]),
  content: zod.string(),
});

export const GetMessageThreadParams = zod.object({
  userId: zod.coerce.number(),
  recipientId: zod.coerce.number(),
});

export const GetMessageThreadQueryParams = zod.object({
  userType: zod.enum(["staff", "parent"]),
});

export const GetMessageThreadResponseItem = zod.object({
  id: zod.number(),
  senderId: zod.number(),
  senderType: zod.enum(["staff", "parent"]),
  senderName: zod.string(),
  recipientId: zod.number(),
  recipientType: zod.enum(["staff", "parent"]),
  content: zod.string(),
  sentAt: zod.string(),
  readAt: zod.string().nullish(),
});
export const GetMessageThreadResponse = zod.array(GetMessageThreadResponseItem);

export const SendAnnouncementBody = zod.object({
  staffId: zod.number(),
  target: zod.enum(["all_families", "classroom", "all_staff"]),
  classroomId: zod.number().nullish(),
  content: zod.string(),
});

export const ListAnnouncementsQueryParams = zod.object({
  target: zod.coerce.string().optional(),
});

export const ListAnnouncementsResponseItem = zod.object({
  id: zod.number(),
  staffId: zod.number(),
  staffName: zod.string(),
  target: zod.enum(["all_families", "classroom", "all_staff"]),
  classroomId: zod.number().nullish(),
  content: zod.string(),
  sentAt: zod.string(),
});
export const ListAnnouncementsResponse = zod.array(
  ListAnnouncementsResponseItem,
);

export const GetDashboardResponse = zod.object({
  totalCheckedIn: zod.number(),
  staffClockedIn: zod.number(),
  pendingDocumentExpirations: zod.number(),
  unpaidInvoicesCount: zod.number(),
  unpaidInvoicesTotalCents: zod.number(),
  classroomOccupancy: zod.array(
    zod.object({
      classroomId: zod.number(),
      classroomName: zod.string(),
      checkedIn: zod.number(),
      capacity: zod.number(),
    }),
  ),
  recentActivity: zod.array(
    zod.object({
      id: zod.number(),
      staffId: zod.number(),
      staffName: zod.string(),
      content: zod.string(),
      photoUrl: zod.string().nullish(),
      createdAt: zod.string(),
      studentIds: zod.array(zod.number()),
    }),
  ),
});

export const GetAuditLogResponseItem = zod.object({
  id: zod.number(),
  staffId: zod.number(),
  staffName: zod.string(),
  action: zod.string(),
  entityType: zod.string(),
  entityId: zod.number(),
  oldValue: zod.string().nullish(),
  newValue: zod.string().nullish(),
  createdAt: zod.string(),
});
export const GetAuditLogResponse = zod.array(GetAuditLogResponseItem);

export const GetSchoolSettingsResponse = zod.object({
  id: zod.number(),
  name: zod.string(),
  address: zod.string(),
  timezone: zod.string(),
  photoRetentionHours: zod.number(),
  latePickupGraceMinutes: zod.number(),
  paymentReference: zod.string().nullish(),
});

export const UpdateSchoolSettingsBody = zod.object({
  name: zod.string().optional(),
  address: zod.string().optional(),
  timezone: zod.string().optional(),
  photoRetentionHours: zod.number().optional(),
  latePickupGraceMinutes: zod.number().optional(),
  closingHour: zod.number().min(0).max(23).optional(),
  paymentReference: zod.string().nullish(),
});

export const UpdateSchoolSettingsResponse = zod.object({
  id: zod.number(),
  name: zod.string(),
  address: zod.string(),
  timezone: zod.string(),
  photoRetentionHours: zod.number(),
  latePickupGraceMinutes: zod.number(),
  paymentReference: zod.string().nullish(),
});

export const ListParentsResponseItem = zod.object({
  id: zod.number(),
  firstName: zod.string(),
  lastName: zod.string(),
  email: zod.string(),
  phone: zod.string(),
  relationship: zod.string().nullish(),
  notificationPush: zod.boolean(),
  notificationSms: zod.boolean(),
  notificationEmail: zod.boolean(),
});
export const ListParentsResponse = zod.array(ListParentsResponseItem);
