import { gql } from 'apollo-angular';

export const LOGIN_TEACHER_MUTATION = gql`
  mutation LoginTeacher($usernameOrEmail: String!, $password: String!, $organizationCode: String) {
    login(usernameOrEmail: $usernameOrEmail, password: $password, organizationCode: $organizationCode, portal: "TEACHER") {
      success
      message
      token
      user {
        id
        username
        email
        firstName
        lastName
        fullName
        isOrgAdmin
        isSuperuser
        role {
          id
          name
        }
      }
      organization {
        id
        name
        code
        orgType
        affiliationBoard
        currencyCode
        email
        phone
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

export const MY_TEACHER_MENUS_QUERY = gql`
  query GetMyTeacherMenus {
    myMenus(portal: "TEACHER") {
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

export const TEACHER_DASHBOARD_QUERY = gql`
  query GetTeacherDashboard {
    teacherPortalDashboard {
      assignedClassesCount
      totalStudentsCount
      todayPeriodsCount
      activeHomeworkCount
      pendingGradingCount
      pendingStudentLeavesCount
      todayStaffStatus
      myAttendanceRate
      teacher {
        id
        employeeId
        firstName
        lastName
        fullName
        email
        phoneNumber
        designation
        department
        qualification
        status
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
        gradeLevel
        section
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

export const MY_TEACHER_PROFILE_QUERY = gql`
  query GetMyTeacherProfile {
    myTeacherProfile {
      id
      employeeId
      firstName
      lastName
      fullName
      email
      phoneNumber
      designation
      department
      qualification
      gender
      dateOfBirth
      dateOfJoining
      bloodGroup
      emergencyContact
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

export const UPDATE_MY_TEACHER_CONTACT_MUTATION = gql`
  mutation UpdateMyTeacherContact($phoneNumber: String, $emergencyContact: String, $address: String) {
    updateMyTeacherContact(phoneNumber: $phoneNumber, emergencyContact: $emergencyContact, address: $address) {
      id
      phoneNumber
      emergencyContact
      address
    }
  }
`;

export const CLOCK_IN_OUT_TEACHER_MUTATION = gql`
  mutation ClockInOutTeacher($action: String!, $remarks: String) {
    clockInOutTeacher(action: $action, remarks: $remarks) {
      id
      date
      status
      inTime
      outTime
      remarks
    }
  }
`;

export const TEACHER_CLASS_COHORTS_QUERY = gql`
  query GetTeacherClassCohorts {
    teacherClassCohorts {
      gradeLevel
      section
      studentCount
      subjectsSummary
    }
  }
`;

export const TEACHER_CLASS_STUDENTS_QUERY = gql`
  query GetTeacherClassStudents($gradeLevel: String, $section: String) {
    teacherClassStudents(gradeLevel: $gradeLevel, section: $section) {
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
      guardianName
      guardianPhone
      status
    }
  }
`;

export const TEACHER_TIMETABLE_QUERY = gql`
  query GetTeacherTimetable($dayOfWeek: String) {
    teacherTimetable(dayOfWeek: $dayOfWeek) {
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

export const TEACHER_HOMEWORK_LIST_QUERY = gql`
  query GetTeacherHomeworkList($gradeLevel: String) {
    teacherHomeworkList(gradeLevel: $gradeLevel) {
      id
      subjectName
      title
      description
      gradeLevel
      section
      teacherName
      assignedDate
      dueDate
      maxMarks
      attachmentUrl
      status
      totalStudents
      submittedCount
      gradedCount
    }
  }
`;

export const TEACHER_HOMEWORK_SUBMISSIONS_QUERY = gql`
  query GetTeacherHomeworkSubmissions($assignmentId: ID!) {
    teacherHomeworkSubmissions(assignmentId: $assignmentId) {
      submissionId
      assignmentId
      studentId
      studentName
      admissionNumber
      rollNumber
      submittedText
      attachmentUrl
      status
      marksObtained
      teacherFeedback
      submittedAt
    }
  }
`;

export const CREATE_TEACHER_HOMEWORK_MUTATION = gql`
  mutation CreateTeacherHomework(
    $subjectName: String!
    $title: String!
    $description: String!
    $gradeLevel: String!
    $section: String!
    $dueDate: String
    $maxMarks: Int!
  ) {
    createTeacherHomework(
      subjectName: $subjectName
      title: $title
      description: $description
      gradeLevel: $gradeLevel
      section: $section
      dueDate: $dueDate
      maxMarks: $maxMarks
    ) {
      id
      subjectName
      title
      gradeLevel
      section
      dueDate
      maxMarks
    }
  }
`;

export const GRADE_HOMEWORK_SUBMISSION_MUTATION = gql`
  mutation GradeHomeworkSubmission(
    $assignmentId: ID!
    $studentId: ID!
    $marksObtained: Float!
    $teacherFeedback: String!
  ) {
    gradeHomeworkSubmission(
      assignmentId: $assignmentId
      studentId: $studentId
      marksObtained: $marksObtained
      teacherFeedback: $teacherFeedback
    ) {
      submissionId
      assignmentId
      studentId
      status
      marksObtained
      teacherFeedback
    }
  }
`;

export const TEACHER_CLASS_ATTENDANCE_QUERY = gql`
  query GetTeacherClassAttendance($gradeLevel: String!, $section: String!, $dateStr: String) {
    teacherClassAttendance(gradeLevel: $gradeLevel, section: $section, dateStr: $dateStr) {
      studentId
      admissionNumber
      rollNumber
      studentName
      gradeLevel
      section
      date
      status
      remarks
    }
  }
`;

export const SAVE_CLASS_ATTENDANCE_MUTATION = gql`
  mutation SaveClassStudentAttendance(
    $gradeLevel: String!
    $section: String!
    $dateStr: String!
    $entriesJson: String!
  ) {
    saveClassStudentAttendance(
      gradeLevel: $gradeLevel
      section: $section
      dateStr: $dateStr
      entriesJson: $entriesJson
    ) {
      studentId
      status
      remarks
    }
  }
`;

export const TEACHER_STUDENT_LEAVES_QUERY = gql`
  query GetTeacherStudentLeaves($status: String) {
    teacherStudentLeaveRequests(status: $status) {
      id
      leaveType
      fromDate
      toDate
      daysCount
      reason
      status
      reviewerRemarks
      createdAt
      student {
        id
        admissionNumber
        rollNumber
        fullName
        gradeLevel
        section
      }
    }
  }
`;

export const REVIEW_STUDENT_LEAVE_MUTATION = gql`
  mutation ReviewStudentLeave($leaveId: ID!, $status: String!, $reviewerRemarks: String!) {
    reviewStudentLeave(leaveId: $leaveId, status: $status, reviewerRemarks: $reviewerRemarks) {
      id
      status
      reviewerRemarks
    }
  }
`;

export const MY_TEACHER_STAFF_ATTENDANCE_QUERY = gql`
  query GetMyTeacherStaffAttendance {
    myTeacherStaffAttendance {
      id
      date
      status
      inTime
      outTime
      remarks
    }
  }
`;

export const MY_TEACHER_LEAVE_REQUESTS_QUERY = gql`
  query GetMyTeacherLeaveRequests {
    myTeacherLeaveRequests {
      id
      leaveType
      fromDate
      toDate
      daysCount
      reason
      status
      rejectionReason
      createdAt
    }
  }
`;

export const APPLY_TEACHER_LEAVE_MUTATION = gql`
  mutation ApplyTeacherLeave($leaveType: String!, $fromDate: String!, $toDate: String!, $daysCount: Float, $reason: String!) {
    applyTeacherLeave(leaveType: $leaveType, fromDate: $fromDate, toDate: $toDate, daysCount: $daysCount, reason: $reason) {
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

export const TEACHER_EXAM_RESULTS_QUERY = gql`
  query GetTeacherExamResults($examName: String, $subjectName: String, $gradeLevel: String) {
    teacherExamResults(examName: $examName, subjectName: $subjectName, gradeLevel: $gradeLevel) {
      id
      studentId
      studentName
      admissionNumber
      rollNumber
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

export const SAVE_STUDENT_EXAM_MARK_MUTATION = gql`
  mutation SaveStudentExamMark(
    $studentId: ID!
    $examName: String!
    $subjectCode: String!
    $subjectName: String!
    $examDate: String!
    $maxMarks: Float!
    $marksObtained: Float!
    $grade: String!
    $remarks: String!
    $roomNumber: String!
    $isPublished: Boolean!
  ) {
    saveStudentExamMark(
      studentId: $studentId
      examName: $examName
      subjectCode: $subjectCode
      subjectName: $subjectName
      examDate: $examDate
      maxMarks: $maxMarks
      marksObtained: $marksObtained
      grade: $grade
      remarks: $remarks
      roomNumber: $roomNumber
      isPublished: $isPublished
    ) {
      id
      studentId
      marksObtained
      grade
      isPublished
    }
  }
`;

export const TEACHER_NOTICES_CALENDAR_QUERY = gql`
  query GetTeacherNoticesAndCalendar($organizationId: ID) {
    campusNotices {
      id
      title
      content
      category
      targetAudience
      publishedBy
      isPinned
      publishedAt
    }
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
  }
`;

export const CREATE_TEACHER_NOTICE_MUTATION = gql`
  mutation CreateTeacherNotice(
    $title: String!
    $content: String!
    $category: String!
    $targetAudience: String!
    $isPinned: Boolean!
  ) {
    createTeacherNotice(
      title: $title
      content: $content
      category: $category
      targetAudience: $targetAudience
      isPinned: $isPinned
    ) {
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


export const TEACHER_STUDY_MATERIALS_QUERY = gql`
  query GetTeacherStudyMaterials($subjectName: String) {
    teacherStudyMaterials(subjectName: $subjectName) {
      id
      gradeLevel
      section
      subjectName
      title
      description
      materialType
      resourceUrl
      uploadedBy
      isPublished
      createdAt
    }
  }
`;

export const CREATE_STUDY_MATERIAL_MUTATION = gql`
  mutation CreateStudyMaterial(
    $subjectName: String!
    $title: String!
    $description: String!
    $materialType: String!
    $gradeLevel: String!
    $section: String!
    $resourceUrl: String!
  ) {
    createStudyMaterial(
      subjectName: $subjectName
      title: $title
      description: $description
      materialType: $materialType
      gradeLevel: $gradeLevel
      section: $section
      resourceUrl: $resourceUrl
    ) {
      id
      title
      subjectName
      materialType
    }
  }
`;

export const DELETE_STUDY_MATERIAL_MUTATION = gql`
  mutation DeleteStudyMaterial($materialId: ID!) {
    deleteStudyMaterial(materialId: $materialId)
  }
`;

export const TEACHER_LESSON_PLANS_QUERY = gql`
  query GetTeacherLessonPlans($subjectName: String) {
    teacherLessonPlans(subjectName: $subjectName) {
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

export const SAVE_LESSON_PLAN_MUTATION = gql`
  mutation SaveLessonPlan(
    $subjectName: String!
    $unitNumber: Int!
    $unitTitle: String!
    $topicsSummary: String!
    $gradeLevel: String!
    $section: String!
    $targetDate: String
    $completionPct: Int!
    $status: String!
    $planId: ID
  ) {
    saveLessonPlan(
      subjectName: $subjectName
      unitNumber: $unitNumber
      unitTitle: $unitTitle
      topicsSummary: $topicsSummary
      gradeLevel: $gradeLevel
      section: $section
      targetDate: $targetDate
      completionPct: $completionPct
      status: $status
      planId: $planId
    ) {
      id
      unitNumber
      unitTitle
      completionPct
      status
    }
  }
`;

export const TEACHER_MESSAGES_QUERY = gql`
  query GetTeacherMessages($status: String) {
    teacherMessages(status: $status) {
      id
      senderName
      senderRole
      recipientName
      subject
      messageBody
      replyBody
      repliedBy
      status
      createdAt
      student {
        id
        fullName
        gradeLevel
        section
      }
    }
  }
`;

export const REPLY_PORTAL_MESSAGE_MUTATION = gql`
  mutation ReplyPortalMessage($messageId: ID!, $replyBody: String!) {
    replyPortalMessage(messageId: $messageId, replyBody: $replyBody) {
      id
      replyBody
      repliedBy
      status
    }
  }
`;

export const TEACHER_DOCUMENT_REQUESTS_QUERY = gql`
  query GetTeacherDocumentRequests {
    teacherDocumentRequests {
      id
      docType
      purpose
      status
      issueCode
      remarks
      createdAt
      student {
        id
        fullName
        admissionNumber
        gradeLevel
        section
      }
    }
  }
`;

export const REVIEW_DOCUMENT_REQUEST_MUTATION = gql`
  mutation ReviewDocumentRequest($requestId: ID!, $status: String!, $remarks: String!) {
    reviewDocumentRequest(requestId: $requestId, status: $status, remarks: $remarks) {
      id
      status
      issueCode
      remarks
    }
  }
`;

export const MY_TEACHER_PAYSLIPS_QUERY = gql`
  query GetMyTeacherPayslips {
    myTeacherPayslips {
      id
      payslipNumber
      monthLabel
      payDate
      basicSalary
      hraAllowance
      specialAllowance
      pfDeduction
      tdsDeduction
      netPay
      paymentStatus
    }
  }
`;
