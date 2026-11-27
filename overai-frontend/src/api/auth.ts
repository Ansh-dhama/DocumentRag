import apiClient from './client';
import type { ApiResponse, LoginRequestDto, LoginResponseDto, UserRequestDto } from '../types';

export const login = async (data: LoginRequestDto): Promise<ApiResponse<LoginResponseDto>> => {
  return apiClient.post('/auth/login', data);
};

export const googleLogin = async (idToken: string): Promise<ApiResponse<LoginResponseDto>> => {
  return apiClient.post('/auth/google', { idToken });
};

export const register = async (data: UserRequestDto): Promise<void> => {
  return apiClient.post('/auth/register', data);
};
