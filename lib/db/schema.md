# Database Schema

```mermaid
erDiagram
    tenants {
        int id PK
        text name
        text slug
        text plan
        timestamp createdAt
    }

    schools {
        int id PK
        int tenantId FK
        text name
        text address
        text timezone
        int photoRetentionHours
        int latePickupGraceMinutes
        int closingHour
        text paymentReference
        timestamp createdAt
    }

    classrooms {
        int id PK
        int tenantId FK
        int schoolId FK
        text name
        int minAgeMonths
        int maxAgeMonths
        int capacity
    }

    staff {
        int id PK
        int tenantId FK
        int schoolId FK
        int classroomId FK
        text firstName
        text lastName
        text email
        text phone
        text role
        date startDate
        timestamp createdAt
    }

    clock_records {
        int id PK
        int tenantId FK
        int staffId FK
        timestamp clockIn
        timestamp clockOut
        int editedBy FK
        timestamp editedAt
        timestamp originalClockIn
        timestamp originalClockOut
    }

    students {
        int id PK
        int tenantId FK
        int schoolId FK
        int classroomId FK
        text firstName
        text lastName
        date dateOfBirth
        date enrollmentDate
        bool subsidyFlag
    }

    parents {
        int id PK
        int tenantId FK
        text firstName
        text lastName
        text email
        text phone
        bool notificationPush
        bool notificationSms
        bool notificationEmail
        timestamp createdAt
    }

    student_parents {
        int id PK
        int tenantId FK
        int studentId FK
        int parentId FK
        text relationship
    }

    authorized_pickups {
        int id PK
        int tenantId FK
        int studentId FK
        text name
        text relationship
        text idFileName
    }

    attendance {
        int id PK
        int tenantId FK
        int studentId FK
        date date
        timestamp checkInTime
        timestamp checkOutTime
        text dropOffPerson
        text pickupPerson
        bool pickupAuthorized
        text absenceReason
    }

    activity_posts {
        int id PK
        int tenantId FK
        int staffId FK
        text content
        text photoUrl
        timestamp photoExpiresAt
        timestamp createdAt
    }

    activity_post_students {
        int id PK
        int tenantId FK
        int activityPostId FK
        int studentId FK
    }

    infant_logs {
        int id PK
        int tenantId FK
        int studentId FK
        int staffId FK
        text logType
        timestamp loggedAt
        text feedingType
        int feedingAmountMl
        text diaperType
        timestamp napStart
        timestamp napEnd
        text sleepPosition
        text healthNote
    }

    billing_plans {
        int id PK
        int tenantId FK
        int schoolId FK
        text name
        int rateCents
        text cycle
    }

    fee_plans {
        int id PK
        int tenantId FK
        int schoolId FK
        text name
        int amountCents
        text feeType
        text recurrenceCycle
    }

    student_billing_plans {
        int id PK
        int tenantId FK
        int studentId FK
        int billingPlanId FK
        date assignedDate
        date endDate
        text snapshotName
        int snapshotRateCents
        text snapshotCycle
    }

    invoices {
        int id PK
        int tenantId FK
        int studentId FK
        int billingPlanId FK
        date issuedDate
        date dueDate
        text status
        int totalCents
        text paymentReference
        timestamp createdAt
    }

    invoice_line_items {
        int id PK
        int tenantId FK
        int invoiceId FK
        text description
        int amountCents
        text lineType
    }

    documents {
        int id PK
        int tenantId FK
        int studentId FK
        int uploadedById
        text uploadedByType
        text fileName
        text fileUrl
        text documentType
        date uploadDate
        date expirationDate
        timestamp createdAt
    }

    audit_log {
        int id PK
        int tenantId FK
        int staffId FK
        text action
        text entityType
        int entityId
        text oldValue
        text newValue
        timestamp createdAt
    }

    messages {
        int id PK
        int tenantId FK
        int senderId
        text senderType
        int recipientId
        text recipientType
        text content
        timestamp sentAt
        timestamp readAt
    }

    announcements {
        int id PK
        int tenantId FK
        int staffId FK
        text target
        int classroomId FK
        text content
        timestamp sentAt
    }

    conversations {
        int id PK
        int tenantId FK
        int studentId FK
        text staffGroup
        timestamp createdAt
        timestamp lastMessageAt
    }

    conversation_participants {
        int conversationId FK
        int participantId
        text participantType
        timestamp lastReadAt
        int tenantId FK
    }

    conversation_messages {
        int id PK
        int tenantId FK
        int conversationId FK
        int senderId
        text senderType
        text content
        timestamp sentAt
    }

    tenants ||--o{ schools : "has"
    tenants ||--o{ classrooms : "has"
    tenants ||--o{ staff : "has"
    tenants ||--o{ students : "has"
    tenants ||--o{ parents : "has"

    schools ||--o{ classrooms : "contains"
    schools ||--o{ staff : "employs"
    schools ||--o{ students : "enrolls"
    schools ||--o{ billing_plans : "defines"
    schools ||--o{ fee_plans : "defines"

    classrooms ||--o{ students : "houses"
    classrooms o|--o{ staff : "assigned to"
    classrooms o|--o{ announcements : "targeted by"

    staff ||--o{ clock_records : "has"
    staff ||--o{ activity_posts : "creates"
    staff ||--o{ infant_logs : "logs"
    staff ||--o{ announcements : "sends"
    staff ||--o{ audit_log : "performs"
    clock_records }o--o| staff : "edited by"

    students ||--o{ attendance : "has"
    students ||--o{ infant_logs : "has"
    students ||--o{ authorized_pickups : "has"
    students ||--o{ documents : "has"
    students ||--o{ student_billing_plans : "assigned"
    students ||--o{ invoices : "billed"
    students ||--o{ activity_post_students : "tagged in"
    students o|--o{ conversations : "subject of"

    parents ||--o{ student_parents : "linked via"
    students ||--o{ student_parents : "linked via"

    activity_posts ||--o{ activity_post_students : "tags"

    billing_plans ||--o{ student_billing_plans : "template for"
    billing_plans o|--o{ invoices : "referenced by"

    invoices ||--|{ invoice_line_items : "has"

    conversations ||--|{ conversation_participants : "has"
    conversations ||--|{ conversation_messages : "contains"
```

> **Note:** `documents.uploadedById`, `messages.senderId`/`recipientId`, and `conversation_participants.participantId` are polymorphic references (staff or parent depending on the accompanying `*Type` column) and are not shown as relationship lines above.
