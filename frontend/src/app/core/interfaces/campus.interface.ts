export interface Campus {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  displayOrder?: number;
  isMain?: boolean;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive: boolean;
  status?: string;
  isArchived: boolean;
  createdAt?: string;
  updatedAt?: string;
  organization?: {
    id: string;
    name: string;
  } | null;
}

export interface CampusInput {
  code: string;
  name: string;
  description?: string | null;
  displayOrder?: number;
  isMain?: boolean;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive?: boolean;
  isArchived?: boolean;
  organizationId?: string | number | null;
}
