import { Organization } from './organization.interface';
import { Campus } from './campus.interface';

export type RoomTypeEnum =
  | 'Classroom'
  | 'Laboratory'
  | 'Auditorium'
  | 'Library'
  | 'Staff Room'
  | 'Sports Facility'
  | 'Conference Hall'
  | 'Other';

export type RoomStatusEnum = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface Room {
  id: string;
  number: string;
  name: string;
  roomType: RoomTypeEnum | string;
  capacity: number;
  status: RoomStatusEnum | string;
  isActive: boolean;
  isArchived: boolean;
  campus?: Campus | null;
  organization?: Organization | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoomInput {
  id?: string | null;
  number: string;
  name: string;
  roomType?: string;
  capacity?: number;
  status?: string;
  campusId?: string | null;
  organizationId?: string | number | null;
}

