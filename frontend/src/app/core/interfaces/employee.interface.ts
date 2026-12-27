export interface Department {
  id: string | number;
  name: string;
  code?: string;
}

export interface Designation {
  id: string | number;
  title: string;
  code?: string;
}

export const STANDARD_DEPARTMENTS: Department[] = [
  { id: '1', name: 'Academics', code: 'ACAD' },
  { id: '2', name: 'Administration', code: 'ADMIN' },
  { id: '3', name: 'Science & Technology', code: 'SCI' },
  { id: '4', name: 'Sports & Physical Education', code: 'SPORTS' },
  { id: '5', name: 'Arts & Culture', code: 'ARTS' },
  { id: '6', name: 'Languages', code: 'LANG' },
  { id: '7', name: 'Mathematics', code: 'MATH' },
  { id: '8', name: 'Finance & Accounts', code: 'FIN' },
  { id: '9', name: 'Operations & Logistics', code: 'OPS' },
  { id: '10', name: 'Transport', code: 'TRANS' },
  { id: '11', name: 'Hostel & Residential', code: 'HOSTEL' },
];

export const STANDARD_DESIGNATIONS: Designation[] = [
  { id: '1', title: 'Principal', code: 'PRIN' },
  { id: '2', title: 'Vice Principal', code: 'VP' },
  { id: '3', title: 'Head of Department (HOD)', code: 'HOD' },
  { id: '4', title: 'Senior Teacher', code: 'SR_TCH' },
  { id: '5', title: 'PGT (Post Graduate Teacher)', code: 'PGT' },
  { id: '6', title: 'TGT (Trained Graduate Teacher)', code: 'TGT' },
  { id: '7', title: 'PRT (Primary Teacher)', code: 'PRT' },
  { id: '8', title: 'Pre-Primary Teacher', code: 'PPT' },
  { id: '9', title: 'Special Educator', code: 'SP_EDU' },
  { id: '10', title: 'Lab Assistant', code: 'LAB_ASST' },
  { id: '11', title: 'Librarian', code: 'LIB' },
  { id: '12', title: 'Accountant', code: 'ACCT' },
  { id: '13', title: 'Administrative Officer', code: 'AO' },
  { id: '14', title: 'Transport In-charge', code: 'TIC' },
  { id: '15', title: 'Sports Coach', code: 'COACH' },
];

export interface Employee {
  id?: string | number;
  // Step 1: Employment Identity
  employeeNumber?: string;
  staffCode?: string;
  salutation?: string;
  firstName: string;
  middleName?: string;
  lastName?: string;
  fullName?: string;

  // Step 2: Employment Details
  joiningDate?: string;
  confirmationDate?: string;
  probationEndDate?: string;
  status: 'active' | 'on_leave' | 'resigned' | 'terminated' | 'retired' | string;
  workShiftId?: string | number | null;
  transportRouteId?: string | number | null;
  vehicleId?: string | null;
  hostelId?: string | number | null;
  gateAssignmentId?: string | null;

  // Step 3: Personal Information
  gender?: string;
  dob?: string;
  bloodGroup?: string;
  religion?: string;
  nationality?: string;
  maritalStatus?: string;
  motherTongue?: string;

  // Step 4: Contact Information
  mobile?: string;
  alternateMobile?: string;
  whatsapp?: string;
  email?: string;
  personalEmail?: string;
  officeExtension?: string;

  // Step 5: Address
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;

  // Step 6: Reporting Structure & Academic
  employeeCategory?: 'teaching' | 'non_teaching' | 'admin' | 'support' | string;
  employeeType?: 'full_time' | 'part_time' | 'contract' | 'visiting' | 'intern' | string;
  employmentTypeId?: string | number | null;
  departmentId?: string | number | null;
  department?: string;
  designationId?: string | number | null;
  designation?: string;
  reportingManagerId?: string | number | null;
  roleId?: string | number | null;
  portalUsername?: string;
  sendInvite?: boolean;

  // Academic Assignment tags (for teaching category)
  subjectIds?: (string | number)[];
  classIds?: (string | number)[];
  sectionIds?: (string | number)[];
  classTeacherSectionIds?: (string | number)[];
  timetableAssignmentId?: string;

  // Step 7: Documents
  photoUrl?: string | null;

  // Step 8: Bank Details
  bankName?: string;
  ifscCode?: string;
  accountNumber?: string;
  accountHolderName?: string;

  // Step 9: Emergency Contact
  emergencyName?: string;
  emergencyRelation?: string;
  emergencyMobile?: string;

  // Step 10: Government Compliance
  aadhaar?: string;
  pan?: string;
  passport?: string;
  drivingLicence?: string;
  drivingLicenceExpiry?: string;
  uanNumber?: string;
  esicNumber?: string;

  createdAt?: string;
  updatedAt?: string;
}

export interface EmployeeFilterOptions {
  department?: string;
  designation?: string;
  status?: string;
  category?: string;
  employmentType?: string;
}
