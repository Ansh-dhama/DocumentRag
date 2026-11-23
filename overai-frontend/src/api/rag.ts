import apiClient from './client';
import type { ApiResponse, SearchRequestDto, SearchResultDto, ChatRequestDto, ChatResponseDto } from '../types';

export const searchDocuments = (req: SearchRequestDto): Promise<ApiResponse<SearchResultDto>> => {
  return apiClient.post('/rag/search', req);
};

export const askQuestion = (req: ChatRequestDto): Promise<ApiResponse<ChatResponseDto>> => {
  return apiClient.post('/rag/chat', req);
};
