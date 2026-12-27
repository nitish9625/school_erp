export interface FormFieldConfig {
  id: string;
  formType: 'TEACHER' | 'STUDENT';
  fieldKey: string;
  fieldLabel: string;
  fieldType: 'text' | 'number' | 'email' | 'phone' | 'date' | 'select' | 'textarea' | 'checkbox' | 'image';
  isCustom: boolean;
  isRequired: boolean;
  isVisible: boolean;
  placeholder?: string | null;
  helpText?: string | null;
  options: string[];
  optionsString?: string;
  defaultValue?: string | null;
  orderIndex: number;
  isActive: boolean;
}

export interface FormFieldConfigInput {
  id?: string | null;
  formType: string;
  fieldKey: string;
  fieldLabel: string;
  fieldType: string;
  isCustom?: boolean;
  isRequired?: boolean;
  isVisible?: boolean;
  placeholder?: string | null;
  helpText?: string | null;
  options?: string[] | null;
  defaultValue?: string | null;
  orderIndex?: number;
  organizationId?: string | number | null;
}

export interface Teacher {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email?: string | null;
  phoneNumber?: string | null;
  designation?: string | null;
  department?: string | null;
  qualification?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  dateOfJoining?: string | null;
  bloodGroup?: string | null;
  emergencyContact?: string | null;
  address?: string | null;
  status: string;
  customFieldsJson: string;
  customFieldsData?: Record<string, any>;
  portalUsername?: string | null;
  hasPortalAccount?: boolean;
  organization?: any;
  createdAt?: string;
}

export interface TeacherInput {
  employeeId: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phoneNumber?: string | null;
  designation?: string | null;
  department?: string | null;
  qualification?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  dateOfJoining?: string | null;
  bloodGroup?: string | null;
  emergencyContact?: string | null;
  address?: string | null;
  status?: string;
  customFieldsJson?: string | null;
  organizationId?: string | number | null;
  portalPassword?: string | null;
}

export interface Student {
  id: string;
  admissionNumber: string;
  rollNumber?: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  email?: string | null;
  phoneNumber?: string | null;
  gradeLevel?: string | null;
  section?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  dateOfAdmission?: string | null;
  bloodGroup?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  guardianRelation?: string | null;
  address?: string | null;
  status: string;
  customFieldsJson: string;
  customFieldsData?: Record<string, any>;
  portalUsername?: string | null;
  hasPortalAccount?: boolean;
  organization?: any;
  createdAt?: string;
}

export interface StudentInput {
  admissionNumber: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phoneNumber?: string | null;
  rollNumber?: string | null;
  gradeLevel?: string | null;
  section?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  dateOfAdmission?: string | null;
  bloodGroup?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  guardianRelation?: string | null;
  address?: string | null;
  status?: string;
  customFieldsJson?: string | null;
  organizationId?: string | number | null;
  portalPassword?: string | null;
}
