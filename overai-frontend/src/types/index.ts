export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface LoginRequestDto {
  username: string;
  password: string;
}

export interface LoginResponseDto {
  token: string;
  username: string;
  email: string;
}

export interface UserRequestDto {
  username: string;
  password: string;
  email: string;
}

export type DocumentStatus = 'UPLOADING' | 'PROCESSING' | 'INDEXED' | 'FAILED';

export interface DocumentResponseDto {
  uuid: string;
  fileName: string;
  fileSize: number;
  documentStatus: DocumentStatus;
  chunkSize: number;
  message: string;
  userId?: number | null;
}

export interface CitationDto {
  documentId: string | null;
  fileName: string;
  chunkIndex: number | null;
  pageNumber: number | null;
  snippet: string;
  similarityScore: number | null;
  metaData: Record<string, unknown>;
}

export interface SearchRequestDto {
  query: string;
  documentId?: string;
  topK?: number;
  similaritySearch?: number;
}

export interface SearchResultDto {
  query: string;
  totalMatches: number;
  matches: CitationDto[];
}

export interface ChatRequestDto {
  question: string;
  documentId?: string;
  topK?: number;
  minSimilarity?: number;
  conversationId?: string;
}

export interface ChatResponseDto {
  answer: string;
  conversationId: string;
  citation: CitationDto[];
  responseTime: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: CitationDto[];
  responseTime?: number;
  timestamp: Date;
  error?: boolean;
  retryPrompt?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  conversationId?: string;
  selectedDocId: string | null;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface StoredUser {
  username: string;
  email: string;
}
