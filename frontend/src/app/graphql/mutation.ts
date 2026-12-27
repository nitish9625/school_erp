import { gql } from 'apollo-angular';

/**
 * Backend GraphQL Mutations for Authentication
 * Bound directly to backend/school_erp/schema.py
 */

export const LOGIN_MUTATION = gql`
  mutation Login(
    $usernameOrEmail: String!
    $password: String!
    $organizationCode: String
  ) {
    login(
      usernameOrEmail: $usernameOrEmail
      password: $password
      organizationCode: $organizationCode
    ) {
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
        }
        role {
          id
          name
          description
          isSystemRole
        }
      }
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
      }
      menus {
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
          applicableTo
          permissionCode
          moduleGroup
          badgeText
          badgeColor
          orderIndex
        }
      }
      permissions {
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
  }
`;

export const UPDATE_ORGANIZATION_PROFILE_MUTATION = gql`
  mutation UpdateOrganizationProfile(
    $organizationId: ID!
    $input: UpdateOrganizationInput!
  ) {
    updateOrganizationProfile(
      organizationId: $organizationId
      input: $input
    ) {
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

export const CREATE_ORGANIZATION_GROUP_MUTATION = gql`
  mutation CreateOrganizationGroup(
    $name: String!
    $description: String
    $organizationId: ID
  ) {
    createOrganizationGroup(
      name: $name
      description: $description
      organizationId: $organizationId
    ) {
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

export const UPDATE_GROUP_PERMISSIONS_MUTATION = gql`
  mutation UpdateGroupPermissions(
    $roleId: ID!
    $permissionCodenames: [String!]!
  ) {
    updateGroupPermissions(
      roleId: $roleId
      permissionCodenames: $permissionCodenames
    ) {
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

export const UPDATE_ORGANIZATION_GROUP_MUTATION = gql`
  mutation UpdateOrganizationGroup(
    $roleId: ID!
    $name: String!
    $description: String
  ) {
    updateOrganizationGroup(
      roleId: $roleId
      name: $name
      description: $description
    ) {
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

export const BATCH_UPDATE_ROLE_PERMISSIONS_MUTATION = gql`
  mutation BatchUpdateRolePermissions(
    $roleId: ID!
    $permissions: [RolePermissionInput!]!
  ) {
    batchUpdateRolePermissions(
      roleId: $roleId
      permissions: $permissions
    ) {
      id
      canView
      canCreate
      canEdit
      canDelete
      canExport
      menu {
        id
        title
      }
    }
  }
`;

export const DELETE_ORGANIZATION_GROUP_MUTATION = gql`
  mutation DeleteOrganizationGroup($roleId: ID!) {
    deleteOrganizationGroup(roleId: $roleId)
  }
`;

export const SAVE_FORM_FIELD_CONFIG_MUTATION = gql`
  mutation SaveFormFieldConfig($input: FormFieldConfigInput!) {
    saveFormFieldConfig(input: $input) {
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

export const TOGGLE_FIELD_REQUIRED_MUTATION = gql`
  mutation ToggleFieldRequired($fieldId: ID!, $isRequired: Boolean!) {
    toggleFieldRequired(fieldId: $fieldId, isRequired: $isRequired) {
      id
      fieldKey
      fieldLabel
      isRequired
      isVisible
    }
  }
`;

export const TOGGLE_FIELD_VISIBILITY_MUTATION = gql`
  mutation ToggleFieldVisibility($fieldId: ID!, $isVisible: Boolean!) {
    toggleFieldVisibility(fieldId: $fieldId, isVisible: $isVisible) {
      id
      fieldKey
      fieldLabel
      isRequired
      isVisible
    }
  }
`;

export const DELETE_CUSTOM_FIELD_MUTATION = gql`
  mutation DeleteCustomField($fieldId: ID!) {
    deleteCustomField(fieldId: $fieldId)
  }
`;

export const RESET_FORM_FIELDS_MUTATION = gql`
  mutation ResetFormFields($formType: String!, $organizationId: ID) {
    resetFormFields(formType: $formType, organizationId: $organizationId) {
      id
      fieldKey
      fieldLabel
      fieldType
      isCustom
      isRequired
      isVisible
      orderIndex
    }
  }
`;

export const CREATE_TEACHER_MUTATION = gql`
  mutation CreateTeacher($input: TeacherInput!) {
    createTeacher(input: $input) {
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
    }
  }
`;

export const PROVISION_TEACHER_PORTAL_ACCOUNT_MUTATION = gql`
  mutation ProvisionTeacherPortalAccount($teacherId: ID!, $password: String) {
    provisionTeacherPortalAccount(teacherId: $teacherId, password: $password) {
      id
      employeeId
      fullName
      email
      portalUsername
      hasPortalAccount
    }
  }
`;

export const UPDATE_TEACHER_MUTATION = gql`
  mutation UpdateTeacher($id: ID!, $input: TeacherInput!) {
    updateTeacher(id: $id, input: $input) {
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
    }
  }
`;

export const DELETE_TEACHER_MUTATION = gql`
  mutation DeleteTeacher($id: ID!) {
    deleteTeacher(id: $id)
  }
`;

export const CREATE_STUDENT_MUTATION = gql`
  mutation CreateStudent($input: StudentInput!) {
    createStudent(input: $input) {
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
    }
  }
`;

export const PROVISION_STUDENT_PORTAL_ACCOUNT_MUTATION = gql`
  mutation ProvisionStudentPortalAccount($studentId: ID!, $password: String) {
    provisionStudentPortalAccount(studentId: $studentId, password: $password) {
      id
      admissionNumber
      fullName
      email
      portalUsername
      hasPortalAccount
    }
  }
`;

export const UPDATE_STUDENT_MUTATION = gql`
  mutation UpdateStudent($id: ID!, $input: StudentInput!) {
    updateStudent(id: $id, input: $input) {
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
  }
`;

export const DELETE_STUDENT_MUTATION = gql`
  mutation DeleteStudent($id: ID!) {
    deleteStudent(id: $id)
  }
`;

export const CREATE_ACADEMIC_SESSION_MUTATION = gql`
  mutation CreateAcademicSession($input: AcademicSessionInput!) {
    createAcademicSession(input: $input) {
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

export const UPDATE_ACADEMIC_SESSION_MUTATION = gql`
  mutation UpdateAcademicSession($id: ID!, $input: AcademicSessionInput!) {
    updateAcademicSession(id: $id, input: $input) {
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

export const DELETE_ACADEMIC_SESSION_MUTATION = gql`
  mutation DeleteAcademicSession($id: ID!) {
    deleteAcademicSession(id: $id)
  }
`;

export const SET_CURRENT_ACADEMIC_SESSION_MUTATION = gql`
  mutation SetCurrentAcademicSession($id: ID!) {
    setCurrentAcademicSession(id: $id) {
      id
      name
      code
      startDate
      endDate
      status
      isCurrent
      isArchived
    }
  }
`;

export const TOGGLE_ARCHIVE_ACADEMIC_SESSION_MUTATION = gql`
  mutation ToggleArchiveAcademicSession($id: ID!) {
    toggleArchiveAcademicSession(id: $id) {
      id
      name
      code
      status
      isArchived
    }
  }
`;

export const CREATE_CAMPUS_MUTATION = gql`
  mutation CreateCampus($input: CampusInput!) {
    createCampus(input: $input) {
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

export const UPDATE_CAMPUS_MUTATION = gql`
  mutation UpdateCampus($id: ID!, $input: CampusInput!) {
    updateCampus(id: $id, input: $input) {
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

export const DELETE_CAMPUS_MUTATION = gql`
  mutation DeleteCampus($id: ID!) {
    deleteCampus(id: $id)
  }
`;

export const TOGGLE_ARCHIVE_CAMPUS_MUTATION = gql`
  mutation ToggleArchiveCampus($id: ID!) {
    toggleArchiveCampus(id: $id) {
      id
      code
      name
      isActive
      isArchived
    }
  }
`;

export const CREATE_CLASS_LEVEL_MUTATION = gql`
  mutation CreateClassLevel($input: ClassLevelInput!) {
    createClassLevel(input: $input) {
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

export const UPDATE_CLASS_LEVEL_MUTATION = gql`
  mutation UpdateClassLevel($id: ID!, $input: ClassLevelInput!) {
    updateClassLevel(id: $id, input: $input) {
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

export const DELETE_CLASS_LEVEL_MUTATION = gql`
  mutation DeleteClassLevel($id: ID!) {
    deleteClassLevel(id: $id)
  }
`;

export const TOGGLE_ARCHIVE_CLASS_LEVEL_MUTATION = gql`
  mutation ToggleArchiveClassLevel($id: ID!) {
    toggleArchiveClassLevel(id: $id) {
      id
      name
      status
      isActive
      isArchived
    }
  }
`;

export const CREATE_SECTION_MUTATION = gql`
  mutation CreateSection($input: SectionInput!) {
    createSection(input: $input) {
      id
      name
      displayOrder
      status
      capacity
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

export const UPDATE_SECTION_MUTATION = gql`
  mutation UpdateSection($id: ID!, $input: SectionInput!) {
    updateSection(id: $id, input: $input) {
      id
      name
      displayOrder
      status
      capacity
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

export const DELETE_SECTION_MUTATION = gql`
  mutation DeleteSection($id: ID!) {
    deleteSection(id: $id)
  }
`;

export const TOGGLE_ARCHIVE_SECTION_MUTATION = gql`
  mutation ToggleArchiveSection($id: ID!) {
    toggleArchiveSection(id: $id) {
      id
      name
      status
      isActive
      isArchived
    }
  }
`;

export const SAVE_CLASS_SECTION_MAPPINGS_MUTATION = gql`
  mutation SaveClassSectionMappings($input: SaveClassSectionMappingsInput!) {
    saveClassSectionMappings(input: $input) {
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

export const REMOVE_CLASS_SECTION_MAPPING_MUTATION = gql`
  mutation RemoveClassSectionMapping(
    $classLevelId: ID!
    $organizationId: ID
    $campusId: ID
    $academicSessionId: ID
    $shiftId: ID
  ) {
    removeClassSectionMapping(
      classLevelId: $classLevelId
      organizationId: $organizationId
      campusId: $campusId
      academicSessionId: $academicSessionId
      shiftId: $shiftId
    )
  }
`;

export const UPDATE_NUMBER_SERIES_MUTATION = gql`
  mutation UpdateNumberSeries($id: ID!, $input: NumberSeriesInput!) {
    updateNumberSeries(id: $id, input: $input) {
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
    }
  }
`;

export const TOGGLE_ARCHIVE_NUMBER_SERIES_MUTATION = gql`
  mutation ToggleArchiveNumberSeries($id: ID!) {
    toggleArchiveNumberSeries(id: $id) {
      id
      name
      isArchived
    }
  }
`;

export const RESET_NUMBER_SERIES_SEQUENCE_MUTATION = gql`
  mutation ResetNumberSeriesSequence($id: ID!) {
    resetNumberSeriesSequence(id: $id) {
      id
      name
      currentSequence
      livePreview
    }
  }
`;

export const CREATE_NUMBER_SERIES_MUTATION = gql`
  mutation CreateNumberSeries($input: NumberSeriesInput!) {
    createNumberSeries(input: $input) {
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
    }
  }
`;

export const SAVE_WORKING_DAYS_CONFIG_MUTATION = gql`
  mutation SaveWorkingDaysConfig($input: WorkingDaysConfigInput!) {
    saveWorkingDaysConfig(input: $input) {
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

export const TOGGLE_ARCHIVE_WORKING_DAYS_CONFIG_MUTATION = gql`
  mutation ToggleArchiveWorkingDaysConfig($id: ID!) {
    toggleArchiveWorkingDaysConfig(id: $id) {
      id
      isArchived
      status
    }
  }
`;

export const DELETE_WORKING_DAYS_CONFIG_MUTATION = gql`
  mutation DeleteWorkingDaysConfig($id: ID!) {
    deleteWorkingDaysConfig(id: $id)
  }
`;

export const SAVE_HOLIDAY_MUTATION = gql`
  mutation SaveHoliday($input: HolidayInput!) {
    saveHoliday(input: $input) {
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

export const TOGGLE_ARCHIVE_HOLIDAY_MUTATION = gql`
  mutation ToggleArchiveHoliday($id: ID!) {
    toggleArchiveHoliday(id: $id) {
      id
      isArchived
      status
    }
  }
`;

export const DELETE_HOLIDAY_MUTATION = gql`
  mutation DeleteHoliday($id: ID!) {
    deleteHoliday(id: $id)
  }
`;

export const SAVE_CALENDAR_EVENT_MUTATION = gql`
  mutation SaveCalendarEvent($input: CalendarEventInput!) {
    saveCalendarEvent(input: $input) {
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

export const DELETE_CALENDAR_EVENT_MUTATION = gql`
  mutation DeleteCalendarEvent($id: ID!) {
    deleteCalendarEvent(id: $id)
  }
`;

export const TOGGLE_PUBLISH_CALENDAR_EVENT_MUTATION = gql`
  mutation TogglePublishCalendarEvent($id: ID!) {
    togglePublishCalendarEvent(id: $id) {
      id
      status
      isArchived
    }
  }
`;

export const TOGGLE_ARCHIVE_CALENDAR_EVENT_MUTATION = gql`
  mutation ToggleArchiveCalendarEvent($id: ID!) {
    toggleArchiveCalendarEvent(id: $id) {
      id
      isArchived
      status
    }
  }
`;

export const SAVE_SHIFT_MUTATION = gql`
  mutation SaveShift($input: ShiftInput!) {
    saveShift(input: $input) {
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

export const DELETE_SHIFT_MUTATION = gql`
  mutation DeleteShift($id: ID!) {
    deleteShift(id: $id)
  }
`;

export const TOGGLE_SHIFT_STATUS_MUTATION = gql`
  mutation ToggleShiftStatus($id: ID!) {
    toggleShiftStatus(id: $id) {
      id
      status
      isActive
      isArchived
    }
  }
`;

export const TOGGLE_SHIFT_ARCHIVE_MUTATION = gql`
  mutation ToggleShiftArchive($id: ID!) {
    toggleShiftArchive(id: $id) {
      id
      status
      isActive
      isArchived
    }
  }
`;

// ─── Room Mutations ────────────────────────────────────────────────────────
export const SAVE_ROOM_MUTATION = gql`
  mutation SaveRoom($input: RoomInput!) {
    saveRoom(input: $input) {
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

export const DELETE_ROOM_MUTATION = gql`
  mutation DeleteRoom($id: ID!) {
    deleteRoom(id: $id)
  }
`;

export const TOGGLE_ROOM_STATUS_MUTATION = gql`
  mutation ToggleRoomStatus($id: ID!) {
    toggleRoomStatus(id: $id) {
      id
      status
      isActive
    }
  }
`;

// ─── House Mutations ───────────────────────────────────────────────────────
export const SAVE_HOUSE_MUTATION = gql`
  mutation SaveHouse($input: HouseInput!) {
    saveHouse(input: $input) {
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

export const DELETE_HOUSE_MUTATION = gql`
  mutation DeleteHouse($id: ID!) {
    deleteHouse(id: $id)
  }
`;

export const TOGGLE_HOUSE_STATUS_MUTATION = gql`
  mutation ToggleHouseStatus($id: ID!) {
    toggleHouseStatus(id: $id) {
      id
      status
      isActive
      isArchived
    }
  }
`;

export const TOGGLE_HOUSE_ARCHIVE_MUTATION = gql`
  mutation ToggleHouseArchive($id: ID!) {
    toggleHouseArchive(id: $id) {
      id
      status
      isActive
      isArchived
    }
  }
`;

// ─── Subject Category Mutations ───────────────────────────────────────────
export const SAVE_SUBJECT_CATEGORY_MUTATION = gql`
  mutation SaveSubjectCategory($input: SubjectCategoryInput!) {
    saveSubjectCategory(input: $input) {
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

export const DELETE_SUBJECT_CATEGORY_MUTATION = gql`
  mutation DeleteSubjectCategory($id: ID!) {
    deleteSubjectCategory(id: $id)
  }
`;

// ─── Subject Mutations ─────────────────────────────────────────────────────
export const SAVE_SUBJECT_MUTATION = gql`
  mutation SaveSubject($input: SubjectInput!) {
    saveSubject(input: $input) {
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

export const DELETE_SUBJECT_MUTATION = gql`
  mutation DeleteSubject($id: ID!) {
    deleteSubject(id: $id)
  }
`;

export const TOGGLE_SUBJECT_STATUS_MUTATION = gql`
  mutation ToggleSubjectStatus($id: ID!) {
    toggleSubjectStatus(id: $id) {
      id
      status
      isActive
      isArchived
    }
  }
`;

export const TOGGLE_SUBJECT_ARCHIVE_MUTATION = gql`
  mutation ToggleSubjectArchive($id: ID!) {
    toggleSubjectArchive(id: $id) {
      id
      status
      isActive
      isArchived
    }
  }
`;

// ─── Subject Mapping Mutations ─────────────────────────────────────────────
export const SAVE_SUBJECT_MAPPING_MUTATION = gql`
  mutation SaveSubjectMapping($input: SubjectMappingInput!) {
    saveSubjectMapping(input: $input) {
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
      }
      classLevel {
        id
        name
      }
      section {
        id
        name
      }
      subject {
        id
        code
        name
      }
      teacher {
        id
        firstName
        lastName
      }
    }
  }
`;

export const BULK_SAVE_SUBJECT_MAPPINGS_MUTATION = gql`
  mutation BulkSaveSubjectMappings($mappings: [SubjectMappingInput!]!) {
    bulkSaveSubjectMappings(mappings: $mappings) {
      id
      weeklyPeriods
      category
      includeInExam
      assessmentType
      isExtra
      isActive
    }
  }
`;

export const DELETE_SUBJECT_MAPPING_MUTATION = gql`
  mutation DeleteSubjectMapping($id: ID!) {
    deleteSubjectMapping(id: $id)
  }
`;

// ─── Curriculum Template Mutations ────────────────────────────────────────
export const SAVE_CURRICULUM_TEMPLATE_MUTATION = gql`
  mutation SaveCurriculumTemplate($input: CurriculumTemplateInput!) {
    saveCurriculumTemplate(input: $input) {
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
        weeklyPeriods
        category
        includeInExam
        assessmentType
      }
    }
  }
`;

export const DELETE_CURRICULUM_TEMPLATE_MUTATION = gql`
  mutation DeleteCurriculumTemplate($id: ID!) {
    deleteCurriculumTemplate(id: $id)
  }
`;

export const APPLY_CURRICULUM_TEMPLATE_MUTATION = gql`
  mutation ApplyCurriculumTemplate(
    $templateId: ID!
    $academicSessionId: ID!
    $campusId: ID!
    $classLevelId: ID!
    $sectionIds: [ID!]
  ) {
    applyCurriculumTemplate(
      templateId: $templateId
      academicSessionId: $academicSessionId
      campusId: $campusId
      classLevelId: $classLevelId
      sectionIds: $sectionIds
    ) {
      id
      weeklyPeriods
      category
      includeInExam
    }
  }
`;

// ─── Academic Stream Mutations ────────────────────────────────────────────
export const SAVE_ACADEMIC_STREAM_MUTATION = gql`
  mutation SaveAcademicStream($input: AcademicStreamInput!) {
    saveAcademicStream(input: $input) {
      id
      code
      name
      description
      displayOrder
      isActive
      isArchived
    }
  }
`;

export const DELETE_ACADEMIC_STREAM_MUTATION = gql`
  mutation DeleteAcademicStream($id: ID!) {
    deleteAcademicStream(id: $id)
  }
`;

// ─── Academic Promotion Mutations ─────────────────────────────────────────
export const RUN_ACADEMIC_PROMOTION_MUTATION = gql`
  mutation RunAcademicPromotion($input: RunPromotionInput!) {
    runAcademicPromotion(input: $input) {
      success
      message
      recordsPromoted
      log {
        id
        status
        summary
        recordsPromoted
      }
    }
  }
`;




export const SAVE_STAFF_ATTENDANCE_MUTATION = gql`
  mutation SaveStaffAttendance($input: StaffAttendanceInput!) {
    saveStaffAttendance(input: $input) {
      id
      date
      status
      inTime
      outTime
      remarks
    }
  }
`;

export const BULK_SAVE_STAFF_ATTENDANCE_MUTATION = gql`
  mutation BulkSaveStaffAttendance($records: [StaffAttendanceInput!]!) {
    bulkSaveStaffAttendance(records: $records) {
      id
      date
      status
    }
  }
`;

export const SAVE_STUDENT_ATTENDANCE_MUTATION = gql`
  mutation SaveStudentAttendance($input: StudentAttendanceInput!) {
    saveStudentAttendance(input: $input) {
      id
      date
      status
      remarks
    }
  }
`;

export const BULK_SAVE_STUDENT_ATTENDANCE_MUTATION = gql`
  mutation BulkSaveStudentAttendance($records: [StudentAttendanceInput!]!) {
    bulkSaveStudentAttendance(records: $records) {
      id
      date
      status
    }
  }
`;

export const SAVE_LEAVE_REQUEST_MUTATION = gql`
  mutation SaveLeaveRequest($input: LeaveRequestInput!) {
    saveLeaveRequest(input: $input) {
      id
      leaveType
      fromDate
      toDate
      status
    }
  }
`;

export const UPDATE_LEAVE_STATUS_MUTATION = gql`
  mutation UpdateLeaveStatus($id: ID!, $status: String!, $rejectionReason: String) {
    updateLeaveStatus(id: $id, status: $status, rejectionReason: $rejectionReason) {
      id
      status
      rejectionReason
    }
  }
`;

export const ISSUE_STUDENT_DOCUMENT_MUTATION = gql`
  mutation IssueStudentDocument(
    $studentId: ID!
    $docType: String!
    $purpose: String
    $examSeries: String
    $remarks: String
  ) {
    issueStudentDocument(
      studentId: $studentId
      docType: $docType
      purpose: $purpose
      examSeries: $examSeries
      remarks: $remarks
    ) {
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

export const BULK_ISSUE_STUDENT_DOCUMENTS_MUTATION = gql`
  mutation BulkIssueStudentDocuments(
    $docType: String!
    $organizationId: ID
    $gradeLevel: String
    $purpose: String
    $examSeries: String
  ) {
    bulkIssueStudentDocuments(
      docType: $docType
      organizationId: $organizationId
      gradeLevel: $gradeLevel
      purpose: $purpose
      examSeries: $examSeries
    ) {
      id
      docType
      issueCode
      status
    }
  }
`;

export const UPDATE_DOCUMENT_REQUEST_STATUS_MUTATION = gql`
  mutation UpdateDocumentRequestStatus($requestId: ID!, $status: String!, $remarks: String) {
    updateDocumentRequestStatus(requestId: $requestId, status: $status, remarks: $remarks) {
      id
      status
      issueCode
      remarks
      issuedBy
      issuedAt
    }
  }
`;
