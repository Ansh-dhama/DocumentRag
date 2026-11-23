import apiClient from './client';
import type { ApiResponse, DocumentResponseDto } from '../types';

export const getAllDocuments = (): Promise<ApiResponse<DocumentResponseDto[]>> => {
  return apiClient.get('/document');
};

export const uploadDocument = (file: File): Promise<ApiResponse<DocumentResponseDto>> => {
  const formData = new FormData();
  formData.append('file', file);
  // Do NOT explicitly set 'Content-Type': 'multipart/form-data'.
  // Leaving it undefined lets Axios/browser set 'multipart/form-data; boundary=----WebKitFormBoundary...' properly.
  return apiClient.post('/document/upload', formData, {
    headers: { 'Content-Type': undefined },
  });
};

export const uploadMultipleDocuments = (files: File[]): Promise<ApiResponse<DocumentResponseDto[]>> => {
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));
  return apiClient.post('/document/upload-multiple', formData, {
    headers: { 'Content-Type': undefined },
  });
};

export const deleteDocument = (id: string): Promise<ApiResponse<void>> => {
  return apiClient.delete(`/document/${id}`);
};
