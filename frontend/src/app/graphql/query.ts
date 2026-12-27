import { gql } from 'apollo-angular';

/**
 * Backend GraphQL Queries for Authentication, Menus, and Permissions
 * Bound directly to backend/school_erp/schema.py
 */

export const ME_QUERY = gql`
  query GetCurrentUser {
    me {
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
      organization {
        id
        name
        code
        orgType
        tagline
        logo
        affiliationBoard
        currencyCode
        timezone
        isActive
      }
      role {
        id
        name
        description
        isSystemRole
      }
    }
  }
`;

export const MY_MENUS_QUERY = gql`
  query GetMyMenus {
    myMenus {
      id
      title
      route
      icon
      label
      link
      prentId
      role
      permission
      permissionCode
      moduleGroup
      badgeText
      badgeColor
      isHidden
      orderIndex
      isActive
      expanded
      subItems {
        id
        title
        route
        icon
        label
        link
        prentId
        role
        permission
        permissionCode
        moduleGroup
        badgeText
        badgeColor
        orderIndex
        isActive
        expanded
      }
      children {
        id
        title
        route
        icon
        label
        link
        prentId
        role
        permission
        permissionCode
        moduleGroup
        badgeText
        badgeColor
        orderIndex
      }
    }
  }
`;


export const MY_PERMISSIONS_QUERY = gql`
  query GetMyPermissions {
    myPermissions {
      menuId
      title
      route
      icon
      moduleGroup
      permissionCode
      canView
      canCreate
      canEdit
      canDelete
      canExport
    }
  }
`;

export const GET_MENU_LIST_QUERY = gql`
  query GetMenuList($organizationType: String) {
    getMenuList(organizationType: $organizationType) {
      id
      title
      route
      icon
      applicableTo
      permissionCode
      moduleGroup
      badgeText
      badgeColor
      isHidden
      orderIndex
      isActive
      children {
        id
        title
        route
        icon
        applicableTo
        permissionCode
        moduleGroup
        badgeText
        badgeColor
        orderIndex
      }
    }
  }
`;

export const GET_ORGANIZATION_DATA_QUERY = gql`
  query GetOrganizationData {
    organizationEmployees {
      id
      username
      email
      firstName
      lastName
      fullName
      phoneNumber
      profileImage
      isOrgAdmin
      role {
        id
        name
        description
      }
      organization {
        id
        name
        code
        orgType
      }
    }
    organizationStudents {
      id
      username
      email
      firstName
      lastName
      fullName
      phoneNumber
      profileImage
      role {
        id
        name
        description
      }
      organization {
        id
        name
        code
        orgType
      }
    }
  }
`;

export const GET_ALL_ORGANIZATIONS_QUERY = gql`
  query GetAllOrganizations {
    allOrganizations {
      id
      name
      code
      orgType
      tagline
      affiliationBoard
      studentCount
      employeeCount
      menuCount
      city {
        name
      }
      state {
        name
      }
      isActive
    }
  }
`;

export const GET_ORGANIZATION_DETAILS_QUERY = gql`
  query GetOrganizationDetails($id: ID!) {
    organization(id: $id) {
      id
      name
      code
      orgType
      tagline
      establishedYear
      affiliationBoard
      registrationNumber
      affiliationNumber
      principalOrDirectorName
      principalOrDirectorEmail
      logo
      website
      phone
      alternatePhone
      email
      addressLine1
      addressLine2
      cityName
      stateName
      countryName
      postalCode
      address
      taxOrGstNumber
      panNumber
      currencyCode
      timezone
      isActive
      studentCount
      employeeCount
      menuCount
    }
  }
`;

export const GET_CURRENT_ORGANIZATION_QUERY = gql`
  query GetCurrentOrganization {
    currentOrganization {
      id
      name
      code
      orgType
      tagline
      establishedYear
      affiliationBoard
      registrationNumber
      affiliationNumber
      principalOrDirectorName
      principalOrDirectorEmail
      logo
      website
      phone
      alternatePhone
      email
      addressLine1
      addressLine2
      cityName
      stateName
      countryName
      address
      taxOrGstNumber
      panNumber
      currencyCode
      timezone
      isActive
      studentCount
      employeeCount
      menuCount
    }
  }
`;

export const GET_ORGANIZATION_GROUPS_QUERY = gql`

  query GetOrganizationGroups($organizationId: ID) {
    organizationGroups(organizationId: $organizationId) {
      id
      name
      description
      groupCode
      isActive
      isSystemRole
      membersCount
      permissionsCount
      permissionsList
    }
  }
`;

export const GET_GROUP_BY_ID_QUERY = gql`
  query GetGroupById($id: ID!) {
    groupById(id: $id) {
      id
      name
      description
      groupCode
      isActive
      isSystemRole
      membersCount
      permissionsCount
      permissionsList
      organization {
        id
        name
        code
      }
      menuPermissions {
        id
        canView
        canCreate
        canEdit
        canDelete
        canExport
        menu {
          id
          title
          route
          moduleGroup
        }
      }
    }
  }
`;

export const GET_ORGANIZATION_AVAILABLE_MENUS_QUERY = gql`
  query GetOrganizationAvailableMenus($organizationId: ID) {
    organizationAvailableMenus(organizationId: $organizationId) {
      id
      title
      route
      icon
      moduleGroup
      parentId
      orderIndex
      isActive
    }
  }
`;

export const GET_AVAILABLE_PERMISSIONS_QUERY = gql`
  query GetAvailablePermissions {
    availablePermissions {
      category
      permissions {
        id
        name
        codename
      }
    }
  }
`;

export const GET_FORM_FIELD_CONFIGS_QUERY = gql`
  query GetFormFieldConfigs($formType: String!, $organizationId: ID) {
    formFieldConfigs(formType: $formType, organizationId: $organizationId) {
      id
      formType
      fieldKey
      fieldLabel
      fieldType
      isCustom
      isRequired
      isVisible
      placeholder
      helpText
      options
      optionsString
      defaultValue
      orderIndex
      isActive
    }
  }
`;

export const GET_TEACHERS_QUERY = gql`
  query GetTeachers($organizationId: ID, $search: String, $department: String) {
    teachers(organizationId: $organizationId, search: $search, department: $department) {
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
      portalUsername
      hasPortalAccount
      customFieldsJson
      createdAt
      organization {
        id
        name
      }
    }
  }
`;

export const GET_TEACHER_BY_ID_QUERY = gql`
  query GetTeacherById($id: ID!) {
    teacherById(id: $id) {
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
      portalUsername
      hasPortalAccount
      customFieldsJson
      createdAt
      organization {
        id
        name
      }
    }
  }
`;

export const GET_STUDENTS_QUERY = gql`
  query GetStudents($organizationId: ID, $search: String, $gradeLevel: String) {
    students(organizationId: $organizationId, search: $search, gradeLevel: $gradeLevel) {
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
      portalUsername
      hasPortalAccount
      customFieldsJson
      createdAt
      organization {
        id
        name
      }
    }
  }
`;

export const GET_STUDENT_BY_ID_QUERY = gql`
  query GetStudentById($id: ID!) {
    studentById(id: $id) {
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
      portalUsername
      hasPortalAccount
      customFieldsJson
      createdAt
      organization {
        id
        name
      }
    }
  }
`;

export const GET_ACADEMIC_SESSIONS_QUERY = gql`
  query GetAcademicSessions($organizationId: ID, $status: String, $isArchived: Boolean) {
    academicSessions(organizationId: $organizationId, status: $status, isArchived: $isArchived) {
      id
      name
      code
      startDate
      endDate
      status
      isCurrent
      isArchived
      description
      createdAt
      updatedAt
      organization {
        id
        name
      }
    }
  }
`;

export const GET_CAMPUSES_QUERY = gql`
  query GetCampuses($organizationId: ID, $isActive: Boolean, $isArchived: Boolean) {
    campuses(organizationId: $organizationId, isActive: $isActive, isArchived: $isArchived) {
      id
      code
      name
      description
      displayOrder
      isMain
      address
      phone
      email
      isActive
      isArchived
      createdAt
      updatedAt
      organization {
        id
        name
      }
    }
  }
`;

export const GET_CLASS_LEVELS_QUERY = gql`
  query GetClassLevels($organizationId: ID, $classGroup: String, $isActive: Boolean, $isArchived: Boolean) {
    classLevels(organizationId: $organizationId, classGroup: $classGroup, isActive: $isActive, isArchived: $isArchived) {
      id
      name
      shortName
      code
      classGroup
      displayOrder
      orderIndex
      status
      isActive
      isArchived
      sectionsCount
      createdAt
      updatedAt
      organization {
        id
        name
      }
    }
  }
`;

export const GET_SECTIONS_QUERY = gql`
  query GetSections($organizationId: ID, $classLevelId: ID, $isActive: Boolean, $isArchived: Boolean) {
    sections(organizationId: $organizationId, classLevelId: $classLevelId, isActive: $isActive, isArchived: $isArchived) {
      id
      name
      displayOrder
      status
      capacity
      isActive
      isArchived
      classLevel {
        id
        name
      }
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_CLASS_SECTION_MAPPINGS_SETUP_QUERY = gql`
  query GetClassSectionMappingsSetup(
    $organizationId: ID
    $campusId: ID
    $academicSessionId: ID
    $shiftId: ID
  ) {
    academicSessions(organizationId: $organizationId) {
      id
      name
      isCurrent
    }
    campuses(organizationId: $organizationId) {
      id
      name
      code
    }
    shifts(organizationId: $organizationId) {
      id
      name
      code
    }
    classLevels(organizationId: $organizationId) {
      id
      name
      code
      displayOrder
    }
    sections(organizationId: $organizationId) {
      id
      name
      displayOrder
    }
    classSectionMappings(
      organizationId: $organizationId
      campusId: $campusId
      academicSessionId: $academicSessionId
      shiftId: $shiftId
    ) {
      id
      campus {
        id
        name
      }
      academicSession {
        id
        name
      }
      shift {
        id
        name
      }
      classLevel {
        id
        name
      }
      section {
        id
        name
      }
      isActive
    }
  }
`;

export const GET_NUMBER_SERIES_QUERY = gql`
  query GetNumberSeries($organizationId: ID, $isArchived: Boolean) {
    numberSeries(organizationId: $organizationId, isArchived: $isArchived) {
      id
      name
      code
      prefix
      suffix
      paddingDigits
      resetRule
      campusCodePreview
      sessionPreview
      includeCampus
      includeSession
      includeFinancialYear
      currentSequence
      isArchived
      displayOrder
      livePreview
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_WORKING_DAY_CONFIGS_QUERY = gql`
  query GetWorkingDayConfigs($organizationId: ID, $academicSessionId: ID, $includeArchived: Boolean) {
    workingDayConfigs(organizationId: $organizationId, academicSessionId: $academicSessionId, includeArchived: $includeArchived) {
      id
      saturdayRule
      mondayWorking
      mondayHalfDay
      mondayHalfDayTime
      tuesdayWorking
      tuesdayHalfDay
      tuesdayHalfDayTime
      wednesdayWorking
      wednesdayHalfDay
      wednesdayHalfDayTime
      thursdayWorking
      thursdayHalfDay
      thursdayHalfDayTime
      fridayWorking
      fridayHalfDay
      fridayHalfDayTime
      saturdayWorking
      saturdayHalfDay
      saturdayHalfDayTime
      sundayWorking
      sundayHalfDay
      sundayHalfDayTime
      status
      isArchived
      workingDaysSummary
      totalWorkingDaysCount
      academicSession {
        id
        name
        code
      }
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_HOLIDAYS_QUERY = gql`
  query GetHolidays(
    $organizationId: ID
    $academicSessionId: ID
    $campusId: ID
    $scope: String
    $status: String
    $includeArchived: Boolean
    $search: String
  ) {
    holidays(
      organizationId: $organizationId
      academicSessionId: $academicSessionId
      campusId: $campusId
      scope: $scope
      status: $status
      includeArchived: $includeArchived
      search: $search
    ) {
      id
      name
      date
      dayOfWeek
      formattedDate
      scope
      isRecurring
      isOptional
      status
      isArchived
      description
      academicSession {
        id
        name
        code
        isCurrent
      }
      campus {
        id
        name
        code
      }
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_HOLIDAY_QUERY = gql`
  query GetHoliday($id: ID!) {
    holiday(id: $id) {
      id
      name
      date
      dayOfWeek
      formattedDate
      scope
      isRecurring
      isOptional
      status
      isArchived
      description
      academicSession {
        id
        name
        code
      }
      campus {
        id
        name
        code
      }
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_CALENDAR_EVENTS_QUERY = gql`
  query GetCalendarEvents(
    $organizationId: ID
    $academicSessionId: ID
    $campusId: ID
    $eventType: String
    $audience: String
    $status: String
    $classLevelId: ID
    $sectionId: ID
    $startDate: String
    $endDate: String
    $publishedOnly: Boolean
    $includeArchived: Boolean
    $search: String
  ) {
    calendarEvents(
      organizationId: $organizationId
      academicSessionId: $academicSessionId
      campusId: $campusId
      eventType: $eventType
      audience: $audience
      status: $status
      classLevelId: $classLevelId
      sectionId: $sectionId
      startDate: $startDate
      endDate: $endDate
      publishedOnly: $publishedOnly
      includeArchived: $includeArchived
      search: $search
    ) {
      id
      title
      description
      eventType
      startDate
      endDate
      isAllDay
      startTime
      endTime
      audience
      status
      location
      isArchived
      formattedStartDate
      formattedEndDate
      startTimeStr
      endTimeStr
      dayOfWeek
      academicSession {
        id
        name
        code
        isCurrent
      }
      campus {
        id
        name
        code
      }
      classLevel {
        id
        name
        code
      }
      section {
        id
        name
      }
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_CALENDAR_EVENT_QUERY = gql`
  query GetCalendarEvent($id: ID!) {
    calendarEvent(id: $id) {
      id
      title
      description
      eventType
      startDate
      endDate
      isAllDay
      startTime
      endTime
      audience
      status
      location
      isArchived
      formattedStartDate
      formattedEndDate
      startTimeStr
      endTimeStr
      dayOfWeek
      academicSession {
        id
        name
        code
      }
      campus {
        id
        name
        code
      }
      classLevel {
        id
        name
        code
      }
      section {
        id
        name
      }
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_SHIFTS_QUERY = gql`
  query GetShifts($organizationId: ID, $search: String, $status: String, $includeArchived: Boolean) {
    shifts(
      organizationId: $organizationId
      search: $search
      status: $status
      includeArchived: $includeArchived
    ) {
      id
      name
      code
      shiftType
      startTime
      endTime
      lateThreshold
      startTimeStr
      endTimeStr
      lateThresholdStr
      hoursDisplay
      status
      displayOrder
      isActive
      isArchived
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_SHIFT_BY_ID_QUERY = gql`
  query GetShiftById($id: ID!) {
    shift(id: $id) {
      id
      name
      code
      shiftType
      startTime
      endTime
      lateThreshold
      startTimeStr
      endTimeStr
      lateThresholdStr
      hoursDisplay
      status
      displayOrder
      isActive
      isArchived
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_ROOMS_QUERY = gql`
  query GetRooms($organizationId: ID, $campusId: ID, $search: String, $status: String, $includeArchived: Boolean) {
    rooms(organizationId: $organizationId, campusId: $campusId, search: $search, status: $status, includeArchived: $includeArchived) {
      id
      number
      name
      roomType
      capacity
      status
      isActive
      isArchived
      campus {
        id
        name
        code
      }
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_ROOM_BY_ID_QUERY = gql`
  query GetRoomById($id: ID!) {
    room(id: $id) {
      id
      number
      name
      roomType
      capacity
      status
      isActive
      isArchived
      campus {
        id
        name
        code
      }
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_HOUSES_QUERY = gql`
  query GetHouses($organizationId: ID, $search: String, $status: String, $includeArchived: Boolean) {
    houses(organizationId: $organizationId, search: $search, status: $status, includeArchived: $includeArchived) {
      id
      name
      color
      mentor
      status
      isActive
      isArchived
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_HOUSE_BY_ID_QUERY = gql`
  query GetHouseById($id: ID!) {
    house(id: $id) {
      id
      name
      color
      mentor
      status
      isActive
      isArchived
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_SUBJECT_CATEGORIES_QUERY = gql`
  query GetSubjectCategories($organizationId: ID) {
    subjectCategories(organizationId: $organizationId) {
      id
      name
      code
      description
      displayOrder
      isActive
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_SUBJECTS_QUERY = gql`
  query GetSubjects($organizationId: ID, $category: String, $search: String, $status: String, $includeArchived: Boolean) {
    subjects(organizationId: $organizationId, category: $category, search: $search, status: $status, includeArchived: $includeArchived) {
      id
      code
      name
      shortName
      category
      status
      description
      displayOrder
      isActive
      isArchived
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_SUBJECT_BY_ID_QUERY = gql`
  query GetSubjectById($id: ID!) {
    subject(id: $id) {
      id
      code
      name
      shortName
      category
      status
      description
      displayOrder
      isActive
      isArchived
      organization {
        id
        name
      }
      createdAt
      updatedAt
    }
  }
`;

// ─── Subject Mapping Queries ──────────────────────────────────────────────
export const GET_SUBJECT_MAPPINGS_QUERY = gql`
  query GetSubjectMappings(
    $organizationId: ID
    $academicSessionId: ID
    $campusId: ID
    $classLevelId: ID
    $sectionId: ID
    $shiftId: ID
  ) {
    subjectMappings(
      organizationId: $organizationId
      academicSessionId: $academicSessionId
      campusId: $campusId
      classLevelId: $classLevelId
      sectionId: $sectionId
      shiftId: $shiftId
    ) {
      id
      weeklyPeriods
      category
      includeInExam
      assessmentType
      isExtra
      isActive
      academicSession {
        id
        name
        code
      }
      campus {
        id
        name
        code
      }
      shift {
        id
        name
      }
      classLevel {
        id
        name
        code
      }
      section {
        id
        name
      }
      subject {
        id
        code
        name
        category
      }
      teacher {
        id
        firstName
        lastName
        employeeId
      }
      createdAt
      updatedAt
    }
  }
`;

// ─── Curriculum Templates Queries ─────────────────────────────────────────
export const GET_CURRICULUM_TEMPLATES_QUERY = gql`
  query GetCurriculumTemplates(
    $organizationId: ID
    $board: String
    $className: String
    $search: String
    $isActive: Boolean
  ) {
    curriculumTemplates(
      organizationId: $organizationId
      board: $board
      className: $className
      search: $search
      isActive: $isActive
    ) {
      id
      code
      name
      board
      className
      version
      description
      status
      isActive
      isArchived
      subjectsCount
      classLevel {
        id
        name
      }
      subjects {
        id
        subjectCode
        subjectName
        teacherRule
        weeklyPeriods
        category
        includeInExam
        assessmentType
        order
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_CURRICULUM_TEMPLATE_BY_ID_QUERY = gql`
  query GetCurriculumTemplateById($id: ID!) {
    curriculumTemplate(id: $id) {
      id
      code
      name
      board
      className
      version
      description
      status
      isActive
      isArchived
      subjectsCount
      subjects {
        id
        subjectCode
        subjectName
        teacherRule
        weeklyPeriods
        category
        includeInExam
        assessmentType
        order
      }
    }
  }
`;

// ─── Academic Streams Queries ─────────────────────────────────────────────
export const GET_ACADEMIC_STREAMS_QUERY = gql`
  query GetAcademicStreams($organizationId: ID, $isActive: Boolean) {
    academicStreams(organizationId: $organizationId, isActive: $isActive) {
      id
      code
      name
      description
      displayOrder
      isActive
      isArchived
      createdAt
      updatedAt
    }
  }
`;

// ─── Academic Promotion Queries ───────────────────────────────────────────
export const GET_PROMOTION_LOGS_QUERY = gql`
  query GetPromotionLogs($organizationId: ID) {
    promotionLogs(organizationId: $organizationId) {
      id
      sourceClass
      targetClass
      status
      summary
      recordsPromoted
      fromSession {
        id
        name
      }
      toSession {
        id
        name
      }
      createdAt
    }
  }
`;

export const GET_STAFF_ATTENDANCE_QUERY = gql`
  query GetStaffAttendance($date: String!, $organizationId: ID, $shiftId: ID) {
    staffAttendances(date: $date, organizationId: $organizationId, shiftId: $shiftId) {
      id
      date
      status
      inTime
      outTime
      remarks
      teacher {
        id
        employeeId
        firstName
        lastName
        fullName
        designation
        department
      }
      shift {
        id
        name
      }
    }
  }
`;

export const GET_STUDENT_ATTENDANCE_QUERY = gql`
  query GetStudentAttendance($date: String!, $classLevelId: ID!, $sectionId: ID!, $organizationId: ID) {
    studentAttendances(date: $date, classLevelId: $classLevelId, sectionId: $sectionId, organizationId: $organizationId) {
      id
      date
      status
      remarks
      student {
        id
        admissionNumber
        rollNumber
        firstName
        lastName
      }
    }
  }
`;

export const GET_LEAVE_REQUESTS_QUERY = gql`
  query GetLeaveRequests($organizationId: ID, $status: String, $teacherId: ID) {
    leaveRequests(organizationId: $organizationId, status: $status, teacherId: $teacherId) {
      id
      leaveType
      fromDate
      toDate
      daysCount
      reason
      status
      rejectionReason
      teacher {
        id
        employeeId
        firstName
        lastName
        fullName
        designation
        department
      }
      createdAt
    }
  }
`;

export const GET_ALL_DOCUMENT_REQUESTS_QUERY = gql`
  query GetAllDocumentRequests($organizationId: ID, $docType: String, $status: String) {
    allDocumentRequests(organizationId: $organizationId, docType: $docType, status: $status) {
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
      student {
        id
        admissionNumber
        rollNumber
        firstName
        lastName
        fullName
        gradeLevel
        section
        gender
        dateOfBirth
        dateOfAdmission
        bloodGroup
        guardianName
        guardianPhone
        address
        status
      }
    }
  }
`;

export const GET_STUDENT_EXAMS_FOR_ADMIN_QUERY = gql`
  query GetStudentExamsForAdmin($studentId: ID) {
    studentExamResults(studentId: $studentId) {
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

export const GET_STUDENT_FEES_FOR_ADMIN_QUERY = gql`
  query GetStudentFeesForAdmin($studentId: ID) {
    studentFeeInvoices(studentId: $studentId) {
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
