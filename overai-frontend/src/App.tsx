import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Bot, 
  Send, 
  Upload, 
  Search, 
  Layers, 
  MessageSquare, 
  FileText, 
  Trash2, 
  RefreshCw, 
  PanelLeftClose, 
  PanelLeftOpen, 
  Sparkles,
  FileCheck, 
  ThumbsUp, 
  ThumbsDown, 
  Share2, 
  X, 
  FileUp, 
  AlertCircle,
  LogIn,
  LogOut,
  User
} from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { 
  getAllDocuments, 
  uploadDocument, 
  uploadMultipleDocuments, 
  deleteDocument 
} from './api/documents';
import { askQuestion, searchDocuments } from './api/rag';
import type { 
  DocumentResponseDto, 
  ChatMessage, 
  SearchResultDto 
} from './types';

export default function App() {
  // Navigation tabs: 'chat' | 'search' | 'chunks'
  const [activeTab, setActiveTab] = useState<'chat' | 'search' | 'chunks'>('chat');
  const [currentUser, setCurrentUser] = useState<{ username: string; email: string } | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Documents state
  const [documents, setDocuments] = useState<DocumentResponseDto[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // Upload modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Search tab state
  const [searchQuery, setSearchQuery] = useState('');
  const [topK, setTopK] = useState(5);
  const [similarity, setSimilarity] = useState(0.5);
  const [searchResults, setSearchResults] = useState<SearchResultDto | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentUser(null);
    showToast('Logged out successfully');
  };

  // Fetch Documents
  const fetchDocs = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const res = await getAllDocuments();
      setDocuments(res.data || []);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to connect to backend', 'error');
    } finally {
      setLoadingDocs(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAsking]);

  // Handle Document Delete
  const handleDeleteDoc = async (e: React.MouseEvent, doc: DocumentResponseDto) => {
    e.stopPropagation();
    if (!window.confirm(`Delete "${doc.fileName}"? This will also remove all its indexed vectors.`)) return;

    try {
      await deleteDocument(doc.uuid);
      showToast(`"${doc.fileName}" deleted successfully`);
      if (selectedDocId === doc.uuid) {
        setSelectedDocId(null);
      }
      fetchDocs();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete document', 'error');
    }
  };

  // Upload Handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(prev => [...prev, ...Array.from(e.target.files!)]);
      
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files) {
      setSelectedFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
    }
  };

  const executeUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);
    try {
      if (selectedFiles.length === 1) {
        await uploadDocument(selectedFiles[0]);
      } else {
        await uploadMultipleDocuments(selectedFiles);
      }
      showToast(`${selectedFiles.length} document(s) uploaded and indexed!`);
      setSelectedFiles([]);
      setUploadModalOpen(false);
      fetchDocs();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  // Chat Submission
  const handleSendChat = async (overridePrompt?: string) => {
    const query = overridePrompt || chatInput.trim();
    if (!query || isAsking) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: query,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    if (!overridePrompt) setChatInput('');
    setIsAsking(true);

    try {
      const res = await askQuestion({
        question: query,
        documentId: selectedDocId || undefined,
        conversationId,
        topK: 5
      });

      if (res.data.conversationId) {
        setConversationId(res.data.conversationId);
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: res.data.answer,
        citations: res.data.citation,
        responseTime: res.data.responseTime,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error generating response', 'error');
    } finally {
      setIsAsking(false);
    }
  };

  // Semantic Search
  const handleSearch = async () => {
    if (!searchQuery.trim() || isSearching) return;
    setIsSearching(true);
    try {
      const res = await searchDocuments({
        query: searchQuery.trim(),
        documentId: selectedDocId || undefined,
        topK,
        similaritySearch: similarity
      });
      setSearchResults(res.data);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Search failed', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  const selectedDocumentName = selectedDocId 
    ? documents.find(d => d.uuid === selectedDocId)?.fileName 
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', background: '#FFFFFF' }}>
      
      {/* Top Navbar */}
      <header style={{
        height: 56,
        borderBottom: '1px solid #E2E8F0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        background: '#FFFFFF',
        zIndex: 20
      }}>
        {/* Left: Brand & Sidebar toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button 
            className="btn-icon" 
            onClick={() => setSidebarOpen(prev => !prev)}
            title={sidebarOpen ? "Collapse documents" : "Expand documents"}
          >
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF'
            }}>
              <Bot size={18} />
            </div>
            <span style={{ fontWeight: 700, fontSize: 16, color: '#0F172A', letterSpacing: '-0.3px' }}>
              overAi
            </span>
            <span style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '2px 6px',
              borderRadius: 4,
              background: '#EEF2FF',
              color: '#4F46E5',
              textTransform: 'uppercase'
            }}>
              DocMind
            </span>
          </div>
        </div>

        {/* Center: Navigation pills */}
        <div style={{
          display: 'flex',
          background: '#F1F5F9',
          padding: 3,
          borderRadius: 8,
          gap: 2
        }}>
          <button 
            onClick={() => setActiveTab('chat')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 500,
              border: 'none',
              cursor: 'pointer',
              background: activeTab === 'chat' ? '#6366F1' : 'transparent',
              color: activeTab === 'chat' ? '#FFFFFF' : '#64748B',
              transition: 'all 0.15s ease'
            }}
          >
            <MessageSquare size={14} /> Chat
          </button>
          <button 
            onClick={() => setActiveTab('search')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 500,
              border: 'none',
              cursor: 'pointer',
              background: activeTab === 'search' ? '#6366F1' : 'transparent',
              color: activeTab === 'search' ? '#FFFFFF' : '#64748B',
              transition: 'all 0.15s ease'
            }}
          >
            <Search size={14} /> Search
          </button>
          <button 
            onClick={() => setActiveTab('chunks')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 500,
              border: 'none',
              cursor: 'pointer',
              background: activeTab === 'chunks' ? '#6366F1' : 'transparent',
              color: activeTab === 'chunks' ? '#FFFFFF' : '#64748B',
              transition: 'all 0.15s ease'
            }}
          >
            <Layers size={14} /> Chunks
          </button>
        </div>

        {/* Right: User status & Upload action */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: '#F1F5F9',
                padding: '4px 10px',
                borderRadius: 8,
                fontSize: 12,
                color: '#334155'
              }}>
                <User size={13} color="#6366F1" />
                <span style={{ fontWeight: 600 }}>{currentUser.username}</span>
              </div>
              <button
                className="btn-icon danger"
                onClick={handleLogout}
                title="Sign Out"
                style={{ padding: '6px' }}
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthModalOpen(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid #CBD5E1',
                background: '#FFFFFF',
                color: '#334155',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              <LogIn size={14} /> Sign In
            </button>
          )}

          <button 
            className="btn btn-primary"
            onClick={() => setUploadModalOpen(true)}
            style={{ padding: '6px 14px', fontSize: 13 }}
          >
            <Upload size={14} /> Upload
          </button>
        </div>
      </header>

      {/* Main Body Layout */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        
        {/* Left Sidebar: Documents */}
        {sidebarOpen && (
          <aside style={{
            width: 280,
            borderRight: '1px solid #E2E8F0',
            background: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0
          }}>
            {/* Sidebar header */}
            <div style={{
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid #F1F5F9'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={16} color="#6366F1" />
                <span style={{ fontWeight: 600, fontSize: 13, color: '#0F172A' }}>Documents</span>
                <span style={{
                  background: '#F1F5F9',
                  color: '#64748B',
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '1px 6px',
                  borderRadius: 999
                }}>
                  {documents.length}
                </span>
              </div>
              <button 
                className="btn-icon" 
                onClick={fetchDocs}
                title="Refresh documents"
                disabled={loadingDocs}
              >
                <RefreshCw size={14} className={loadingDocs ? 'pulsing' : ''} />
              </button>
            </div>

            {/* Upload Document Primary Button */}
            <div style={{ padding: '12px 16px' }}>
              <button 
                className="btn btn-primary" 
                style={{ width: '100%', borderRadius: 8, padding: '9px 12px' }}
                onClick={() => setUploadModalOpen(true)}
              >
                <Upload size={15} /> Upload Documents
              </button>
            </div>

            {/* Document list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 16px' }}>
              {/* Option to select "All Documents" */}
              <div
                onClick={() => setSelectedDocId(null)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  marginBottom: 4,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  background: selectedDocId === null ? '#EEF2FF' : 'transparent',
                  border: selectedDocId === null ? '1px solid #C7D2FE' : '1px solid transparent',
                  transition: 'all 0.15s ease'
                }}
              >
                <Layers size={16} color={selectedDocId === null ? '#4F46E5' : '#94A3B8'} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: selectedDocId === null ? '#4F46E5' : '#334155',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    All Documents
                  </p>
                  <p style={{ fontSize: 11, color: '#94A3B8' }}>Query entire knowledge base</p>
                </div>
              </div>

              {documents.length === 0 ? (
                <div style={{
                  textAlign: 'center',
                  padding: '48px 16px',
                  color: '#94A3B8'
                }}>
                  <FileText size={36} color="#CBD5E1" style={{ margin: '0 auto 10px' }} />
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>No documents yet</p>
                  <p style={{ fontSize: 12, marginTop: 4 }}>Upload documents to get started</p>
                </div>
              ) : (
                documents.map(doc => {
                  const isSelected = selectedDocId === doc.uuid;
                  return (
                    <div
                      key={doc.uuid}
                      onClick={() => setSelectedDocId(doc.uuid)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 8,
                        marginBottom: 4,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        background: isSelected ? '#EEF2FF' : '#FFFFFF',
                        border: isSelected ? '1px solid #C7D2FE' : '1px solid #F1F5F9',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={e => {
                        if (!isSelected) e.currentTarget.style.background = '#F8FAFC';
                      }}
                      onMouseLeave={e => {
                        if (!isSelected) e.currentTarget.style.background = '#FFFFFF';
                      }}
                    >
                      <FileText size={16} color={isSelected ? '#4F46E5' : '#64748B'} style={{ flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{
                          fontSize: 13,
                          fontWeight: 500,
                          color: isSelected ? '#4F46E5' : '#1E293B',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {doc.fileName}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                          <span style={{ fontSize: 11, color: '#64748B' }}>
                            {doc.chunkSize ? `${doc.chunkSize} chunks` : 'Processing'}
                          </span>
                        </div>
                      </div>
                      <button 
                        className="btn-icon danger" 
                        onClick={(e) => handleDeleteDoc(e, doc)}
                        title="Delete document"
                        style={{ padding: 4 }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* Center Canvas / Content Area */}
        <main style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          background: '#F8FAFC',
          overflow: 'hidden',
          position: 'relative'
        }}>
          
          {/* Active Scope Subheader */}
          <div style={{
            height: 38,
            borderBottom: '1px solid #E2E8F0',
            background: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            padding: '0 24px',
            gap: 8,
            fontSize: 12,
            color: '#64748B'
          }}>
            <Sparkles size={14} color="#6366F1" />
            <span>
              {selectedDocumentName ? (
                <>Context: <strong style={{ color: '#0F172A' }}>{selectedDocumentName}</strong></>
              ) : (
                <>Chat with <strong>all documents</strong></>
              )}
            </span>
          </div>

          {/* TAB 1: CHAT VIEW */}
          {activeTab === 'chat' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              
              {/* Message scroll list */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
                
                {messages.length === 0 ? (
                  /* Welcome Screen & Prompt Templates (Matching the Image) */
                  <div style={{
                    maxWidth: 720,
                    margin: '30px auto 0',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center'
                  }}>
                    {/* Bot Icon */}
                    <div style={{
                      width: 54,
                      height: 54,
                      borderRadius: 16,
                      background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      boxShadow: '0 8px 20px -4px rgba(99, 102, 241, 0.35)',
                      marginBottom: 16
                    }}>
                      <Bot size={28} />
                    </div>

                    <h2 style={{ fontSize: 22, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                      DocMind AI Assistant
                    </h2>
                    <p style={{ fontSize: 13, color: '#64748B', maxWidth: 440, lineHeight: 1.5, marginBottom: 32 }}>
                      Select a document or ask questions across all your uploaded documents
                    </p>

                    {/* 3 Categories of Action Cards */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
                      
                      {/* 1. Summarization */}
                      <div style={{
                        background: '#FFFFFF',
                        border: '1px solid var(--accent-purple-border)',
                        borderRadius: 12,
                        padding: '14px 18px',
                        textAlign: 'left',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                          <span style={{ fontSize: 15 }}>📋</span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: '#5B21B6' }}>Summarization</span>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {['Executive Summary', 'Key Findings', 'Action Items'].map(prompt => (
                            <button
                              key={prompt}
                              onClick={() => handleSendChat(`Provide an ${prompt.toLowerCase()} of the document.`)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: 8,
                                background: 'var(--accent-purple-light)',
                                border: '1px solid var(--accent-purple-border)',
                                color: '#6D28D9',
                                fontSize: 12,
                                fontWeight: 500,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = '#EDE9FE'}
                              onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-purple-light)'}
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 2. Legal & Compliance */}
                      <div style={{
                        background: '#FFFFFF',
                        border: '1px solid var(--accent-blue-border)',
                        borderRadius: 12,
                        padding: '14px 18px',
                        textAlign: 'left',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                          <span style={{ fontSize: 15 }}>⚖️</span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: '#0369A1' }}>Legal & Compliance</span>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {['Key Clauses', 'Obligations', 'Risk Analysis'].map(prompt => (
                            <button
                              key={prompt}
                              onClick={() => handleSendChat(`Extract and explain the ${prompt.toLowerCase()} from the document.`)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: 8,
                                background: 'var(--accent-blue-light)',
                                border: '1px solid var(--accent-blue-border)',
                                color: '#0284C7',
                                fontSize: 12,
                                fontWeight: 500,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = '#E0F2FE'}
                              onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-blue-light)'}
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* 3. Analysis */}
                      <div style={{
                        background: '#FFFFFF',
                        border: '1px solid var(--accent-emerald-border)',
                        borderRadius: 12,
                        padding: '14px 18px',
                        textAlign: 'left',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                          <span style={{ fontSize: 15 }}>🔍</span>
                          <span style={{ fontSize: 13, fontWeight: 700, color: '#047857' }}>Analysis</span>
                        </div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {['Data Points', 'Definitions', 'Timeline'].map(prompt => (
                            <button
                              key={prompt}
                              onClick={() => handleSendChat(`Analyze and list all ${prompt.toLowerCase()} mentioned in the document.`)}
                              style={{
                                padding: '6px 14px',
                                borderRadius: 8,
                                background: 'var(--accent-emerald-light)',
                                border: '1px solid var(--accent-emerald-border)',
                                color: '#059669',
                                fontSize: 12,
                                fontWeight: 500,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = '#D1FAE5'}
                              onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-emerald-light)'}
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      </div>

                    </div>
                  </div>
                ) : (
                  /* Message list */
                  <div style={{ maxWidth: 780, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
                    {messages.map(msg => (
                      <div 
                        key={msg.id}
                        style={{
                          display: 'flex',
                          flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                          gap: 12,
                          alignItems: 'flex-start'
                        }}
                      >
                        {/* Avatar */}
                        <div style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: msg.role === 'user' ? '#3B82F6' : '#6366F1',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          fontSize: 12,
                          fontWeight: 700
                        }}>
                          {msg.role === 'user' ? 'You' : <Bot size={17} />}
                        </div>

                        {/* Content Card */}
                        <div style={{ maxWidth: '82%' }}>
                          <div style={{
                            background: msg.role === 'user' ? '#6366F1' : '#FFFFFF',
                            color: msg.role === 'user' ? '#FFFFFF' : '#0F172A',
                            padding: '12px 16px',
                            borderRadius: 12,
                            border: msg.role === 'user' ? 'none' : '1px solid #E2E8F0',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                            fontSize: 14,
                            lineHeight: 1.6,
                            whiteSpace: 'pre-wrap'
                          }}>
                            {msg.content}
                          </div>

                          {/* Assistant Citations & Metadata */}
                          {msg.role === 'assistant' && (
                            <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {msg.responseTime && (
                                <span style={{ fontSize: 11, color: '#94A3B8', paddingLeft: 4 }}>
                                  Generated in {msg.responseTime}ms
                                </span>
                              )}

                              {msg.citations && msg.citations.length > 0 && (
                                <div style={{
                                  background: '#FFFFFF',
                                  border: '1px solid #E2E8F0',
                                  borderRadius: 8,
                                  padding: '8px 12px',
                                  marginTop: 4
                                }}>
                                  <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', marginBottom: 6 }}>
                                    SOURCES ({msg.citations.length})
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    {msg.citations.map((c, idx) => (
                                      <div key={idx} style={{
                                        fontSize: 12,
                                        background: '#F8FAFC',
                                        padding: '6px 10px',
                                        borderRadius: 6,
                                        border: '1px solid #F1F5F9'
                                      }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#334155', fontWeight: 600 }}>
                                          <span>{c.fileName}</span>
                                          <span style={{ color: '#6366F1' }}>{Math.round(c.similarityScore * 100)}% match</span>
                                        </div>
                                        <p style={{ color: '#64748B', marginTop: 2, fontStyle: 'italic' }}>
                                          "{c.snippet}"
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}

                    {isAsking && (
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <div style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: '#6366F1',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <Bot size={17} />
                        </div>
                        <div style={{
                          background: '#FFFFFF',
                          padding: '12px 18px',
                          borderRadius: 12,
                          border: '1px solid #E2E8F0',
                          color: '#64748B',
                          fontSize: 13,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6
                        }}>
                          <Sparkles size={14} className="pulsing" color="#6366F1" /> Thinking and retrieving context...
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Bottom Floating Prompt Bar (Exact Design from Screenshot) */}
              <div style={{
                padding: '12px 32px 16px',
                background: 'linear-gradient(to top, #FFFFFF 70%, rgba(255,255,255,0))',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center'
              }}>
                <div style={{
                  width: '100%',
                  maxWidth: 780,
                  background: '#FFFFFF',
                  borderRadius: 12,
                  border: '1px solid #CBD5E1',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
                  padding: '10px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  transition: 'border-color 0.15s ease'
                }}>
                  <textarea
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendChat();
                      }
                    }}
                    placeholder="Ask a question about your documents..."
                    rows={1}
                    style={{
                      border: 'none',
                      resize: 'none',
                      outline: 'none',
                      fontSize: 14,
                      color: '#0F172A',
                      width: '100%',
                      fontFamily: 'inherit',
                      maxHeight: 120,
                      background: 'transparent'
                    }}
                  />

                  {/* Actions Footer inside prompt input */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn-icon" title="Good response"><ThumbsUp size={15} /></button>
                      <button className="btn-icon" title="Bad response"><ThumbsDown size={15} /></button>
                      <button className="btn-icon" title="Share"><Share2 size={15} /></button>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 11, color: '#94A3B8' }}>
                        Press Enter to send · Shift+Enter for new line
                      </span>
                      <button 
                        onClick={() => handleSendChat()}
                        disabled={!chatInput.trim() || isAsking}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: chatInput.trim() ? '#6366F1' : '#E2E8F0',
                          color: '#FFFFFF',
                          border: 'none',
                          cursor: chatInput.trim() ? 'pointer' : 'not-allowed',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'background 0.15s ease'
                        }}
                      >
                        <Send size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: SEMANTIC SEARCH VIEW */}
          {activeTab === 'search' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
              <div style={{ maxWidth: 840, margin: '0 auto' }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                  Semantic Search
                </h2>
                <p style={{ fontSize: 13, color: '#64748B', marginBottom: 20 }}>
                  Search for semantically related passages using vector cosine similarity
                </p>

                {/* Search Bar & Options */}
                <div style={{
                  background: '#FFFFFF',
                  borderRadius: 12,
                  border: '1px solid #E2E8F0',
                  padding: 20,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                  marginBottom: 24
                }}>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                    <input
                      type="text"
                      placeholder="Type a query to search vector embeddings..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleSearch()}
                      style={{
                        flex: 1,
                        padding: '10px 14px',
                        borderRadius: 8,
                        border: '1px solid #CBD5E1',
                        fontSize: 14,
                        outline: 'none'
                      }}
                    />
                    <button 
                      className="btn btn-primary"
                      onClick={handleSearch}
                      disabled={!searchQuery.trim() || isSearching}
                      style={{ padding: '0 20px' }}
                    >
                      <Search size={15} /> Search
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                        Top K Results: {topK}
                      </label>
                      <input 
                        type="range" 
                        min={1} 
                        max={20} 
                        value={topK} 
                        onChange={e => setTopK(Number(e.target.value))} 
                        style={{ width: '100%', accentColor: '#6366F1' }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                        Similarity Threshold: {similarity}
                      </label>
                      <input 
                        type="range" 
                        min={0} 
                        max={1} 
                        step={0.05} 
                        value={similarity} 
                        onChange={e => setSimilarity(Number(e.target.value))} 
                        style={{ width: '100%', accentColor: '#6366F1' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Results */}
                {isSearching && (
                  <div style={{ textAlign: 'center', padding: 48, color: '#64748B' }}>
                    <RefreshCw size={24} className="pulsing" style={{ margin: '0 auto 12px' }} />
                    <p>Executing similarity search across embeddings...</p>
                  </div>
                )}

                {!isSearching && searchResults && (
                  <div>
                    <p style={{ fontSize: 13, color: '#64748B', marginBottom: 12 }}>
                      Found <strong style={{ color: '#0F172A' }}>{searchResults.totalMatches}</strong> matching chunks for "<em>{searchResults.query}</em>":
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {searchResults.matches.map((item, idx) => (
                        <div key={idx} style={{
                          background: '#FFFFFF',
                          borderRadius: 10,
                          border: '1px solid #E2E8F0',
                          padding: 16,
                          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ fontWeight: 600, fontSize: 13, color: '#0F172A' }}>
                              {item.fileName} · Chunk #{item.chunkIndex}
                            </span>
                            <span style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: '#6366F1',
                              background: '#EEF2FF',
                              padding: '2px 8px',
                              borderRadius: 4
                            }}>
                              Score: {(item.similarityScore).toFixed(3)}
                            </span>
                          </div>
                          <p style={{ fontSize: 13, color: '#334155', lineHeight: 1.6 }}>
                            {item.snippet}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: CHUNKS / DOCUMENT METADATA VIEW */}
          {activeTab === 'chunks' && (
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
              <div style={{ maxWidth: 840, margin: '0 auto' }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, color: '#0F172A', marginBottom: 6 }}>
                  Document Chunks & Index Status
                </h2>
                <p style={{ fontSize: 13, color: '#64748B', marginBottom: 20 }}>
                  Inspect documents stored in PostgreSQL pgvector
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {documents.map(d => (
                    <div key={d.uuid} style={{
                      background: '#FFFFFF',
                      borderRadius: 10,
                      border: '1px solid #E2E8F0',
                      padding: 18,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between'
                    }}>
                      <div>
                        <p style={{ fontWeight: 600, fontSize: 14, color: '#0F172A' }}>{d.fileName}</p>
                        <p style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
                          ID: <code style={{ background: '#F1F5F9', padding: '1px 4px', borderRadius: 4 }}>{d.uuid}</code>
                        </p>
                        <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 12, color: '#475569' }}>
                          <span>Size: <strong>{(d.fileSize / 1024).toFixed(1)} KB</strong></span>
                          <span>Total Chunks: <strong>{d.chunkSize || 0}</strong></span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span className={`badge badge-${(d.documentStatus || 'indexed').toLowerCase()}`}>
                          {d.documentStatus || 'INDEXED'}
                        </span>
                        <button 
                          className="btn-icon danger" 
                          onClick={(e) => handleDeleteDoc(e, d)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Upload Modal (White Theme) */}
      {uploadModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 999
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 14,
            width: 520,
            maxWidth: '90vw',
            padding: 24,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0F172A' }}>Upload Documents</h3>
              <button className="btn-icon" onClick={() => setUploadModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            {/* Drag & Drop Box (Uses native label for guaranteed click trigger) */}
            <input
              id="file-upload-input"
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />
            <label
              htmlFor="file-upload-input"
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              style={{
                display: 'block',
                border: `2px dashed ${dragOver ? '#6366F1' : '#CBD5E1'}`,
                background: dragOver ? '#EEF2FF' : '#F8FAFC',
                borderRadius: 10,
                padding: '32px 16px',
                textAlign: 'center',
                cursor: 'pointer',
                marginBottom: 16,
                transition: 'all 0.15s ease'
              }}
            >
              <FileUp size={32} color={dragOver ? '#6366F1' : '#94A3B8'} style={{ margin: '0 auto 8px' }} />
              <p style={{ fontWeight: 600, fontSize: 13, color: '#1E293B' }}>Click or drag files here</p>
              <p style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>PDF, DOCX, TXT, CSV, Any file</p>
            </label>

            {/* Selected files preview */}
            {selectedFiles.length > 0 && (
              <div style={{ maxHeight: 140, overflowY: 'auto', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {selectedFiles.map((file, i) => (
                  <div key={i} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#F1F5F9',
                    padding: '6px 10px',
                    borderRadius: 6,
                    fontSize: 12
                  }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                    <button 
                      className="btn-icon" 
                      onClick={() => setSelectedFiles(prev => prev.filter((_, idx) => idx !== i))}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button 
                className="btn btn-ghost"
                onClick={() => {
                  setSelectedFiles([]);
                  setUploadModalOpen(false);
                }}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={executeUpload}
                disabled={selectedFiles.length === 0 || uploading}
              >
                {uploading ? 'Processing & Indexing...' : `Upload ${selectedFiles.length} File(s)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <FileCheck size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}


      {/* Authentication Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          showToast('Welcome, ' + user.username + '!');
          fetchDocs();
        }}
      />
    </div>
  );
}
