import { api } from './axios.instance';
import { UserListResponse, UserResponse, CreateUserPayload, UpdateUserPayload, ListUsersParams } from '@/types/user';

const BASE_URL = '/api/v1/users';

export const usersApi = {
  getByRole: async (role: string): Promise<UserListResponse> => {
    const { data } = await api.get<UserListResponse>(BASE_URL, { params: { role } });
    return data;
  },

  listUsers: async (params: ListUsersParams = {}): Promise<UserListResponse> => {
    const { data } = await api.get<UserListResponse>(BASE_URL, { params });
    return data;
  },

  createUser: async (payload: CreateUserPayload): Promise<UserResponse> => {
    const { data } = await api.post<UserResponse>(BASE_URL, payload);
    return data;
  },

  updateUser: async (id: number, payload: UpdateUserPayload): Promise<UserResponse> => {
    const { data } = await api.patch<UserResponse>(`${BASE_URL}/${id}`, payload);
    return data;
  },
};
