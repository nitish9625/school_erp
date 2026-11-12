export type OrganizationType = 'SCHOOL' | 'INSTITUTE' | 'COMPANY';

export interface Organization {
  id: string | number;
  name: string;
  code: string;
  orgType: OrganizationType;
  tagline?: string | null;
  establishedYear?: number | null;
  affiliationBoard?: string | null;
  registrationNumber?: string | null;
  affiliationNumber?: string | null;
  principalOrDirectorName?: string | null;
  principalOrDirectorEmail?: string | null;
  logo?: string | null;
  website?: string | null;
  phone?: string | null;
  alternatePhone?: string | null;
  email?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  cityName?: string | null;
  stateName?: string | null;
  countryName?: string | null;
  postalCode?: string | null;
  address?: string | null;
  taxOrGstNumber?: string | null;
  panNumber?: string | null;
  currencyCode?: string;
  timezone?: string;
  isActive: boolean;
  studentCount?: number;
  employeeCount?: number;
  menuCount?: number;
}


