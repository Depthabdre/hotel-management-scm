// frontend/src/types/guests.ts

export type IdType = 'FAYDA' | 'PASSPORT';

export interface Guest {
  id: number;
  idType: IdType | null;
  idCode: string | null;
  idUrl: string | null;
  fullName: string;
  nationality: string | null;
  email: string | null;
  phone: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGuestPayload {
  fullName: string;
  phone: string;
  email?: string | null;
  nationality?: string | null;
  idType?: IdType | null;
  idCode?: string | null; // Note: In business logic, if idType is present, idCode must be required
}

export type UpdateGuestPayload = Partial<CreateGuestPayload>;

export interface GuestListResponse {
  status: 'success';
  message: string;
  data: Guest[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface SingleGuestResponse {
  status: 'success';
  message: string;
  data: Guest;
}

export interface IdPhotoData {
  id: number;
  idType: string | null;
  idCode: string | null;
  idUrl: string;
}

export interface IdPhotoResponse {
  status: 'success';
  message: string;
  data: IdPhotoData;
}