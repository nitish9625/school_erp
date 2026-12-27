import { gql } from 'apollo-angular';

export const LOGIN_STUDENT_MUTATION = gql`
  mutation LoginStudent($usernameOrEmail: String!, $password: String!, $organizationCode: String) {
    login(usernameOrEmail: $usernameOrEmail, password: $password, organizationCode: $organizationCode, portal: "STUDENT") {
      success
      message
      token
      user {
        id
        username
        email
        firstName
        lastName
        isOrgAdmin
        isStaff
        isSuperuser
        phoneNumber
        profileImage
        role {
          id
          name
          description
        }
      }
      organization {
        id
        name
        code
        orgType
        tagline
        affiliationBoard
        currencyCode
      }
      menus {
        id
        title
        route
        icon
        permissionCode
        moduleGroup
        badgeText
        orderIndex
        subItems {
          id
          title
          route
          icon
          permissionCode
          moduleGroup
          badgeText
          orderIndex
        }
      }
      permissions {
        menuId
        title
        route
        permissionCode
        canView
        canCreate
        canEdit
        canDelete
        canExport
      }
    }
  }
`;

export const MY_STUDENT_MENUS_QUERY = gql`
  query GetStudentMenus {
    myMenus(portal: "STUDENT") {
      id
      title
      route
      icon
      permissionCode
      moduleGroup
      badgeText
      orderIndex
      subItems {
        id
        title
        route
        icon
        permissionCode
        moduleGroup
        badgeText
        orderIndex
      }
    }
    myPermissions {
      menuId
      permissionCode
      canView
      canCreate
      canEdit
      canDelete
      canExport
    }
  }
`;

export const MY_PERMISSIONS_QUERY = gql`
  query GetMyPermissions {
    myPermissions {
      menuId
      permissionCode
      canView
      canCreate
      canEdit
      canDelete
      canExport
    }
  }
`;

export const STUDENT_DASHBOARD_QUERY = gql`
  query GetStudentDashboard {
    studentPortalDashboard {
      attendancePercentage
      presentDays
      totalAttendanceDays
      pendingHomeworkCount
      submittedHomeworkCount
      pendingFeeAmount
      paidFeeAmount
      averagePercentage
      overallGrade
      upcomingExamCount
      pendingLeaveCount
      unreadNoticesCount
      student {
        id
        admissionNumber
        rollNumber
        firstName
        lastName
        fullName
        email
        phoneNumber
        gradeLevel
        section
        gender
        dateOfBirth
        dateOfAdmission
        bloodGroup
        guardianName
        guardianPhone
        guardianRelation
        address
        status
        customFieldsJson
      }
      organization {
        id
        name
        code
        affiliationBoard
        currencyCode
      }
      todaySchedule {
        id
        periodNumber
        startTime
        endTime
        subjectName
        subjectCode
        teacherName
        roomNumber
        isBreak
      }
      pinnedNotices {
        id
        title
        content
        category
        publishedBy
        isPinned
        publishedAt
      }
    }
  }
`;

export const MY_STUDENT_PROFILE_QUERY = gql`
  query GetMyStudentProfile {
    myStudentProfile {
      id
      admissionNumber
      rollNumber
      firstName
      lastName
      fullName
      email
      phoneNumber
      gradeLevel
      section
      gender
      dateOfBirth
      dateOfAdmission
      bloodGroup
      guardianName
      guardianPhone
      guardianRelation
      address
      status
      customFieldsJson
      organization {
        id
        name
        code
        affiliationBoard
        phone
        email
        address
      }
    }
  }
`;

export const UPDATE_MY_STUDENT_CONTACT_MUTATION = gql`
  mutation UpdateMyStudentContact($phoneNumber: String, $guardianPhone: String, $address: String) {
    updateMyStudentContact(phoneNumber: $phoneNumber, guardianPhone: $guardianPhone, address: $address) {
      id
      phoneNumber
      guardianPhone
      address
    }
  }
`;

export const STUDENT_TIMETABLE_QUERY = gql`
  query GetStudentTimetable($dayOfWeek: String) {
    studentTimetable(dayOfWeek: $dayOfWeek) {
      id
      gradeLevel
      section
      dayOfWeek
      periodNumber
      startTime
      endTime
      subjectName
      subjectCode
      teacherName
      roomNumber
      isBreak
    }
  }
`;

export const STUDENT_HOMEWORKS_QUERY = gql`
  query GetStudentHomeworks {
    studentHomeworks {
      id
      subjectName
      title
      description
      teacherName
      assignedDate
      dueDate
      maxMarks
      attachmentUrl
      status
      submissionStatus
      submittedText
      submittedAttachmentUrl
      marksObtained
      teacherFeedback
    }
  }
`;

export const SUBMIT_HOMEWORK_MUTATION = gql`
  mutation SubmitStudentHomework($assignmentId: ID!, $submittedText: String!, $attachmentUrl: String) {
    submitStudentHomework(assignmentId: $assignmentId, submittedText: $submittedText, attachmentUrl: $attachmentUrl) {
      id
      submissionStatus
      submittedText
      submittedAttachmentUrl
    }
  }
`;

export const MY_ATTENDANCE_QUERY = gql`
  query GetMyStudentAttendance {
    myStudentAttendance {
      id
      date
      status
      remarks
      classLevel {
        name
      }
      section {
        name
      }
    }
  }
`;

export const STUDENT_LEAVE_REQUESTS_QUERY = gql`
  query GetStudentLeaveRequests {
    studentLeaveRequests {
      id
      leaveType
      fromDate
      toDate
      daysCount
      reason
      status
      reviewerRemarks
      createdAt
    }
  }
`;

export const APPLY_STUDENT_LEAVE_MUTATION = gql`
  mutation ApplyStudentLeave($leaveType: String!, $fromDate: String!, $toDate: String!, $daysCount: Float, $reason: String) {
    applyStudentLeave(leaveType: $leaveType, fromDate: $fromDate, toDate: $toDate, daysCount: $daysCount, reason: $reason) {
      id
      leaveType
      fromDate
      toDate
      daysCount
      reason
      status
    }
  }
`;

export const STUDENT_EXAMS_QUERY = gql`
  query GetStudentExamResults($examName: String) {
    studentExamResults(examName: $examName) {
      id
      examName
      subjectCode
      subjectName
      examDate
      maxMarks
      marksObtained
      grade
      remarks
      roomNumber
      isPublished
    }
  }
`;

export const STUDENT_FEE_INVOICES_QUERY = gql`
  query GetStudentFeeInvoices {
    studentFeeInvoices {
      id
      invoiceNumber
      title
      feeCategory
      amount
      paidAmount
      dueDate
      status
      paymentMode
      receiptNumber
      paidAt
    }
  }
`;

export const PAY_FEE_INVOICE_MUTATION = gql`
  mutation PayStudentFeeInvoice($invoiceId: ID!, $paymentMode: String) {
    payStudentFeeInvoice(invoiceId: $invoiceId, paymentMode: $paymentMode) {
      id
      status
      paidAmount
      paymentMode
      receiptNumber
      paidAt
    }
  }
`;

export const STUDENT_SERVICES_QUERY = gql`
  query GetStudentServices {
    studentServiceProfile {
      id
      transportRoute
      busNumber
      driverName
      driverPhone
      pickupStop
      pickupTime
      isHosteler
      hostelName
      hostelRoomNumber
      wardenName
      libraryCardNumber
      issuedBooks {
        title
        author
        isbn
        issueDate
        dueDate
        status
      }
    }
  }
`;

export const CAMPUS_NOTICES_QUERY = gql`
  query GetCampusNotices($category: String) {
    campusNotices(category: $category) {
      id
      title
      content
      category
      targetAudience
      publishedBy
      isPinned
      publishedAt
    }
  }
`;

export const STUDENT_CALENDAR_AND_HOLIDAYS_QUERY = gql`
  query GetStudentCalendarAndHolidays($organizationId: ID) {
    calendarEvents(organizationId: $organizationId) {
      id
      title
      eventType
      startDate
      endDate
      isAllDay
      audience
      location
      description
      status
    }
    holidays(organizationId: $organizationId) {
      id
      name
      date
      dayOfWeek
      scope
      description
      isOptional
    }
    subjects(organizationId: $organizationId) {
      id
      code
      name
      shortName
      description
      category
    }
  }
`;


export const STUDENT_STUDY_MATERIALS_QUERY = gql`
  query GetStudentStudyMaterials($subjectName: String) {
    studentStudyMaterials(subjectName: $subjectName) {
      id
      gradeLevel
      section
      subjectName
      title
      description
      materialType
      resourceUrl
      uploadedBy
      createdAt
    }
  }
`;

export const STUDENT_LESSON_PLANS_QUERY = gql`
  query GetStudentLessonPlans {
    studentLessonPlans {
      id
      gradeLevel
      section
      subjectName
      unitNumber
      unitTitle
      topicsSummary
      targetDate
      completionPct
      status
      teacherName
    }
  }
`;

export const MY_STUDENT_MESSAGES_QUERY = gql`
  query GetMyStudentMessages {
    myStudentMessages {
      id
      senderName
      recipientName
      subject
      messageBody
      replyBody
      repliedBy
      repliedAt
      status
      createdAt
    }
  }
`;

export const SEND_STUDENT_MESSAGE_MUTATION = gql`
  mutation SendStudentMessage($subject: String!, $messageBody: String!, $recipientName: String!) {
    sendStudentMessage(subject: $subject, messageBody: $messageBody, recipientName: $recipientName) {
      id
      subject
      messageBody
      status
      createdAt
    }
  }
`;

export const MY_DOCUMENT_REQUESTS_QUERY = gql`
  query GetMyDocumentRequests {
    myDocumentRequests {
      id
      docType
      purpose
      examSeries
      status
      issueCode
      remarks
      issuedBy
      issuedAt
      createdAt
    }
  }
`;

export const REQUEST_STUDENT_DOCUMENT_MUTATION = gql`
  mutation RequestStudentDocument($docType: String!, $purpose: String!, $examSeries: String) {
    requestStudentDocument(docType: $docType, purpose: $purpose, examSeries: $examSeries) {
      id
      docType
      purpose
      examSeries
      status
      issueCode
      createdAt
    }
  }
`;
