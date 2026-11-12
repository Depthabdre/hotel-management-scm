export type Role = 'OWNER' | 'MANAGER' | 'FRONT_DESK' | 'HOUSE_KEEPING' | 'ACCOUNTANT' | 'ADMIN';

export interface User {
  id: number;
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phone?: string;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  telegramUsername?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type CreateUserPayload = {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phone?: string;
  role: Role;
  telegramUsername?: string | null;
};

export type UpdateUserPayload = Partial<CreateUserPayload> & {
  active?: boolean;
};

export interface ListUsersParams {
  search?: string;
  page?: number;
  limit?: number;
  role?: Role;
  active?: boolean;
  includeInactive?: boolean;
}

export interface UserListResponse {
  status: 'success';
  message: string;
  data: User[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
}

export interface UserResponse {
  status: 'success';
  message: string;
  data: User;
}
