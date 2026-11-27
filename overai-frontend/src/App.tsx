import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  LogIn,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Upload,
  User,
} from 'lucide-react';
import { deleteDocument, getAllDocuments, uploadDocument, uploadMultipleDocuments } from './api/documents';
import { askQuestion, searchDocuments } from './api/rag';
import { AuthModal } from './components/AuthModal';
import { ChatView } from './components/ChatView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DocumentsView } from './components/DocumentsView';
import { SearchView } from './components/SearchView';
import { Sidebar } from './components/Sidebar';
import { UploadModal } from './components/UploadModal';
import type { ChatMessage, DocumentResponseDto, SearchResultDto, StoredUser } from './types';
import { isJwtExpired } from './utils/format';

type ActiveTab = 'chat' | 'search' | 'documents';

function readStoredUser(): StoredUser | null {
  try {
    const token = localStorage.getItem('token');
    const saved = localStorage.getItem('user');
    if (!token || !saved || isJwtExpired(token)) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      return null;
    }
    const parsed = JSON.parse(saved) as Partial<StoredUser>;
    return parsed && typeof parsed.username === 'string'
      ? { username: parsed.username, email: parsed.email || '' }
      : null;
  } catch {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [currentUser, setCurrentUser] = useState<StoredUser | null>(readStoredUser);
  const [authModalOpen, setAuthModalOpen] = useState(() => !readStoredUser());
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 860 : true
  );

  // Documents
  const [documents, setDocuments] = useState<DocumentResponseDto[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // Upload & Delete modals
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [docPendingDelete, setDocPendingDelete] = useState<DocumentResponseDto | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [chatTopK, setChatTopK] = useState(5);
  const [chatMinSimilarity, setChatMinSimilarity] = useState(0);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTopK, setSearchTopK] = useState(5);
  const [searchSimilarity, setSearchSimilarity] = useState(0);
  const [searchResults, setSearchResults] = useState<SearchResultDto | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ msg, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentUser(null);
    setDocuments([]);
    setSelectedDocId(null);
    setMessages([]);
    setConversationId(undefined);
    setSearchResults(null);
    setSearchError(null);
    showToast('Signed out.');
  }, [showToast]);

  useEffect(() => {
    const onUnauthorized = () => {
      setCurrentUser(null);
      setDocuments([]);
      setSelectedDocId(null);
      setAuthModalOpen(true);
    };
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, []);

  const fetchDocs = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setDocuments([]);
      return;
    }
    setLoadingDocs(true);
    try {
      const res = await getAllDocuments();
      const nextDocs = res.data || [];
      setDocuments(nextDocs);
      setSelectedDocId((prev) =>
        prev && !nextDocs.some((d) => d.uuid === prev) ? null : prev
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load documents.', 'error');
    } finally {
      setLoadingDocs(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (currentUser && localStorage.getItem('token')) {
      void fetchDocs();
    }
  }, [currentUser, fetchDocs]);

  const requireAuth = useCallback((): boolean => {
    const token = localStorage.getItem('token');
    if (!token || !currentUser || isJwtExpired(token)) {
      if (token && isJwtExpired(token)) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setCurrentUser(null);
      }
      showToast('Please sign in first.', 'error');
      setAuthModalOpen(true);
      return false;
    }
    return true;
  }, [currentUser, showToast]);

  const selectedDoc = useMemo(
    () => (selectedDocId ? documents.find((d) => d.uuid === selectedDocId) ?? null : null),
    [documents, selectedDocId]
  );

  const indexedDocCount = useMemo(
    () => documents.filter((d) => d.documentStatus === 'INDEXED').length,
    [documents]
  );

  const handleUploadFiles = async (files: File[]) => {
    if (!requireAuth()) return;
    setUploading(true);
    try {
      if (files.length === 1) {
        const res = await uploadDocument(files[0]);
        if (res?.data) {
          setDocuments((prev) => [res.data, ...prev.filter((d) => d.uuid !== res.data.uuid)]);
        }
      } else {
        const res = await uploadMultipleDocuments(files);
        if (Array.isArray(res?.data)) {
          setDocuments((prev) => {
            const uploadedIds = new Set(res.data.map((d) => d.uuid));
            return [...res.data, ...prev.filter((d) => !uploadedIds.has(d.uuid))];
          });
        }
      }
      showToast(`${files.length} document${files.length > 1 ? 's' : ''} indexed.`);
      setUploadModalOpen(false);
    } finally {
      setUploading(false);
      await fetchDocs();
    }
  };

  const confirmDeleteDoc = async () => {
    if (!docPendingDelete || !requireAuth()) return;
    setDeleting(true);
    const target = docPendingDelete;
    try {
      await deleteDocument(target.uuid);
      if (selectedDocId === target.uuid) {
        setSelectedDocId(null);
      }
      setDocPendingDelete(null);
      showToast(`Deleted "${target.fileName}".`);
      await fetchDocs();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete document.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const runChatQuery = async (query: string, appendUserMessage: boolean, replaceErrorId?: string) => {
    if (!requireAuth()) return;
    if (!query || isAsking) return;

    if (appendUserMessage) {
      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: query,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMsg]);
    } else if (replaceErrorId) {
      setMessages((prev) => prev.filter((m) => m.id !== replaceErrorId));
    }

    setIsAsking(true);
    try {
      const res = await askQuestion({
        question: query,
        documentId: selectedDocId || undefined,
        conversationId,
        topK: chatTopK,
        minSimilarity: chatMinSimilarity,
      });

      if (res?.data?.conversationId) {
        setConversationId(res.data.conversationId);
      }

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: res?.data?.answer || 'No response received.',
        citations: res?.data?.citation || [],
        responseTime: res?.data?.responseTime,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate answer.';
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: msg,
          timestamp: new Date(),
          error: true,
          retryPrompt: query,
        },
      ]);
      showToast(msg, 'error');
    } finally {
      setIsAsking(false);
    }
  };

  const handleSendChat = (overridePrompt?: string) => {
    const query = (overridePrompt ?? chatInput).trim();
    if (!query || isAsking) return;
    if (!overridePrompt) setChatInput('');
    void runChatQuery(query, true);
  };

  const handleRetryChat = (errorMessageId: string, prompt: string) => {
    void runChatQuery(prompt, false, errorMessageId);
  };

  const handleNewChat = () => {
    setMessages([]);
    setConversationId(undefined);
  };

  const handleSearch = async () => {
    if (!requireAuth()) return;
    const trimmed = searchQuery.trim();
    if (!trimmed || isSearching) return;
    setIsSearching(true);
    setSearchError(null);
    try {
      const res = await searchDocuments({
        query: trimmed,
        documentId: selectedDocId || undefined,
        topK: searchTopK,
        similaritySearch: searchSimilarity,
      });
      setSearchResults(res.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Search failed.';
      setSearchError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSearching(false);
    }
  };

  const handleAskFromSearch = (docId: string | null, snippet: string) => {
    if (docId) setSelectedDocId(docId);
    const preview = snippet.slice(0, 120).replace(/\s+/g, ' ').trim();
    setChatInput(`Explain this passage in context: "${preview}${snippet.length > 120 ? '...' : ''}"`);
    setActiveTab('chat');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn-icon"
            onClick={() => setSidebarOpen((prev) => !prev)}
            title={sidebarOpen ? 'Hide documents sidebar' : 'Show documents sidebar'}
            aria-label={sidebarOpen ? 'Hide documents sidebar' : 'Show documents sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
          </button>

          <div className="brand">
            <div className="brand-mark">YD</div>
            <span className="brand-name">YourDoc</span>
            <span className="brand-sub">Document RAG</span>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary views">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            <MessageSquare size={14} />
            <span>Chat</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'search' ? 'active' : ''}`}
            onClick={() => setActiveTab('search')}
          >
            <Search size={14} />
            <span>Search</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'documents' ? 'active' : ''}`}
            onClick={() => setActiveTab('documents')}
          >
            <Layers size={14} />
            <span>Documents</span>
          </button>
        </nav>

        <div className="topbar-right">
          {currentUser ? (
            <>
              <div className="user-pill" title={currentUser.email || currentUser.username}>
                <User size={13} color="var(--accent)" />
                <span>{currentUser.username}</span>
              </div>
              <button
                type="button"
                className="btn-icon danger"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setAuthModalOpen(true)}
            >
              <LogIn size={14} />
              <span className="btn-label-hide-sm">Sign in</span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (requireAuth()) setUploadModalOpen(true);
            }}
          >
            <Upload size={14} />
            <span className="btn-label-hide-sm">Upload</span>
          </button>
        </div>
      </header>

      <div className="workspace-body">
        <Sidebar
          open={sidebarOpen}
          isAuthenticated={Boolean(currentUser)}
          documents={documents}
          selectedDocId={selectedDocId}
          loadingDocs={loadingDocs}
          onCloseMobile={() => {
            if (window.innerWidth <= 860) setSidebarOpen(false);
          }}
          onSelectDoc={setSelectedDocId}
          onRefreshDocs={() => {
            if (requireAuth()) void fetchDocs();
          }}
          onOpenUpload={() => {
            if (requireAuth()) setUploadModalOpen(true);
          }}
          onRequestDelete={(doc) => {
            if (requireAuth()) setDocPendingDelete(doc);
          }}
        />

        <main className="main-pane">
          {!currentUser && (
            <div className="auth-banner">
              <span>You are not signed in. Authenticate to upload documents and run queries.</span>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => setAuthModalOpen(true)}
              >
                Sign in
              </button>
            </div>
          )}

          <div className="scope-bar">
            <div className="scope-bar-left">
              <span>Scope:</span>
              <span className="scope-chip" title={selectedDoc?.fileName || 'All documents'}>
                {selectedDoc ? selectedDoc.fileName : 'All documents'}
              </span>
              {selectedDoc && selectedDoc.documentStatus !== 'INDEXED' && (
                <span className="badge badge-failed">
                  {selectedDoc.documentStatus} — not queryable
                </span>
              )}
              {selectedDoc && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ padding: '2px 7px', fontSize: 11.5 }}
                  onClick={() => setSelectedDocId(null)}
                >
                  Clear filter
                </button>
              )}
            </div>

            {activeTab === 'chat' && (messages.length > 0 || conversationId) && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={handleNewChat}
                disabled={isAsking}
              >
                <Plus size={13} /> New chat
              </button>
            )}
          </div>

          {activeTab === 'chat' && (
            <ChatView
              messages={messages}
              chatInput={chatInput}
              isAsking={isAsking}
              topK={chatTopK}
              minSimilarity={chatMinSimilarity}
              selectedDoc={selectedDoc}
              indexedDocCount={indexedDocCount}
              isAuthenticated={Boolean(currentUser)}
              onChatInputChange={setChatInput}
              onTopKChange={setChatTopK}
              onMinSimilarityChange={setChatMinSimilarity}
              onSend={handleSendChat}
              onRetry={handleRetryChat}
              onOpenUpload={() => {
                if (requireAuth()) setUploadModalOpen(true);
              }}
            />
          )}

          {activeTab === 'search' && (
            <SearchView
              documents={documents}
              selectedDocId={selectedDocId}
              searchQuery={searchQuery}
              topK={searchTopK}
              similarity={searchSimilarity}
              isSearching={isSearching}
              searchError={searchError}
              searchResults={searchResults}
              onSelectDoc={setSelectedDocId}
              onQueryChange={setSearchQuery}
              onTopKChange={setSearchTopK}
              onSimilarityChange={setSearchSimilarity}
              onSearch={() => void handleSearch()}
              onAskInChat={handleAskFromSearch}
            />
          )}

          {activeTab === 'documents' && (
            <DocumentsView
              documents={documents}
              loadingDocs={loadingDocs}
              isAuthenticated={Boolean(currentUser)}
              onRefresh={() => {
                if (requireAuth()) void fetchDocs();
              }}
              onOpenUpload={() => {
                if (requireAuth()) setUploadModalOpen(true);
              }}
              onQueryDoc={(docId) => {
                setSelectedDocId(docId);
                setActiveTab('chat');
              }}
              onRequestDelete={(doc) => {
                if (requireAuth()) setDocPendingDelete(doc);
              }}
            />
          )}
        </main>
      </div>

      <UploadModal
        isOpen={uploadModalOpen}
        uploading={uploading}
        onClose={() => setUploadModalOpen(false)}
        onUpload={handleUploadFiles}
      />

      <ConfirmDialog
        isOpen={Boolean(docPendingDelete)}
        title="Delete document"
        description={
          docPendingDelete
            ? `Delete "${docPendingDelete.fileName}" and remove its ${docPendingDelete.chunkSize ?? 0} indexed vector chunk(s)? This cannot be undone.`
            : ''
        }
        loading={deleting}
        onConfirm={() => void confirmDeleteDoc()}
        onCancel={() => setDocPendingDelete(null)}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          showToast(`Signed in as ${user.username}.`);
        }}
      />

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
