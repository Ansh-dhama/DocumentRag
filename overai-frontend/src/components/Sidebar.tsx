import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ChatSession, DocumentResponseDto } from '../types';
import { formatBytes, getStatusLabel } from '../utils/format';

interface SidebarProps {
  open: boolean;
  isAuthenticated: boolean;
  documents: DocumentResponseDto[];
  selectedDocId: string | null;
  loadingDocs: boolean;
  chatSessions: ChatSession[];
  activeSessionId: string;
  onCloseSidebar: () => void;
  onCloseMobile: () => void;
  onSelectDoc: (id: string | null) => void;
  onRefreshDocs: () => void;
  onOpenUpload: () => void;
  onRequestDelete: (doc: DocumentResponseDto) => void;
  onSelectSession: (sessionId: string) => void;
  onNewChat: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  isAuthenticated,
  documents,
  selectedDocId,
  loadingDocs,
  chatSessions,
  activeSessionId,
  onCloseSidebar,
  onCloseMobile,
  onSelectDoc,
  onRefreshDocs,
  onOpenUpload,
  onRequestDelete,
  onSelectSession,
  onNewChat,
}) => {
  const [sidebarTab, setSidebarTab] = useState<'docs' | 'chats'>('docs');
  const [filterText, setFilterText] = useState('');

  const filteredDocs = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((d) => d.fileName.toLowerCase().includes(q));
  }, [documents, filterText]);

  const indexedCount = useMemo(
    () => documents.filter((d) => d.documentStatus === 'INDEXED').length,
    [documents]
  );

  if (!open) return null;

  return (
    <>
      <div className="sidebar-backdrop" onClick={onCloseMobile} />
      <aside className="sidebar" aria-label="Document & Chat Sidebar">
        <div className="sidebar-header">
          <div className="sidebar-tabs" role="tablist" aria-label="Sidebar sections">
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === 'docs'}
              className={`sidebar-tab ${sidebarTab === 'docs' ? 'active' : ''}`}
              onClick={() => setSidebarTab('docs')}
            >
              <FileText size={13} />
              <span>Docs</span>
              <span className="sidebar-count">{documents.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sidebarTab === 'chats'}
              className={`sidebar-tab ${sidebarTab === 'chats' ? 'active' : ''}`}
              onClick={() => setSidebarTab('chats')}
            >
              <MessageSquare size={13} />
              <span>Chats</span>
              <span className="sidebar-count">{chatSessions.length}</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <button
              type="button"
              className="btn-icon"
              style={{ width: 28, height: 28 }}
              onClick={onRefreshDocs}
              disabled={loadingDocs}
              title="Refresh documents"
              aria-label="Refresh documents"
            >
              <RefreshCw size={13} className={loadingDocs ? 'spin' : ''} />
            </button>
            <button
              type="button"
              className="btn-icon"
              style={{ width: 28, height: 28 }}
              onClick={onCloseSidebar}
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="sidebar-controls">
          {sidebarTab === 'docs' ? (
            <>
              <button
                type="button"
                className="btn btn-primary sidebar-upload-btn"
                onClick={onOpenUpload}
              >
                <Upload size={14} /> Upload Documents
              </button>

              <button
                type="button"
                className="sidebar-clear-filter"
                disabled={selectedDocId === null}
                onClick={() => {
                  onSelectDoc(null);
                  onCloseMobile();
                }}
                title={
                  selectedDocId
                    ? 'Reset scope to all documents'
                    : 'Currently querying all documents'
                }
              >
                <X size={12} />
                <span>
                  {selectedDocId ? 'Clear document filter' : 'All documents active'}
                </span>
              </button>

              {documents.length > 0 && (
                <div className="input-search-wrap">
                  <Search size={13} className="input-search-icon" />
                  <input
                    type="text"
                    className="input-field with-icon"
                    style={{ paddingTop: 6, paddingBottom: 6, fontSize: 12.5 }}
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Filter documents..."
                    aria-label="Filter documents"
                  />
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              className="btn btn-primary sidebar-upload-btn"
              onClick={() => {
                onNewChat();
                onCloseMobile();
              }}
            >
              <Plus size={14} /> New Chat
            </button>
          )}
        </div>

        {sidebarTab === 'docs' ? (
          <div className="sidebar-list">
            {documents.length > 0 && (
              <button
                type="button"
                className={`doc-item ${selectedDocId === null ? 'selected' : ''}`}
                onClick={() => {
                  onSelectDoc(null);
                  onCloseMobile();
                }}
              >
                <div className="doc-item-icon">
                  <Layers size={15} />
                </div>
                <div className="doc-item-body">
                  <div className="doc-item-name">All documents</div>
                  <div className="doc-item-meta">
                    <span>
                      {indexedCount} indexed file{indexedCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
                <div className="doc-item-actions" style={{ marginTop: 4, color: 'var(--ink-faint)' }}>
                  {selectedDocId === null ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </div>
              </button>
            )}

            {documents.length === 0 ? (
              <div className="sidebar-empty">
                {isAuthenticated
                  ? 'No documents uploaded yet. Upload a PDF, DOCX, TXT, or CSV to index it.'
                  : 'Sign in to load and manage your document index.'}
              </div>
            ) : filteredDocs.length === 0 ? (
              <div className="sidebar-empty">No documents match &ldquo;{filterText}&rdquo;.</div>
            ) : (
              filteredDocs.map((doc) => {
                const isSelected = selectedDocId === doc.uuid;
                const statusKey = (doc.documentStatus || 'INDEXED').toLowerCase();
                const statusLabel = getStatusLabel(doc.documentStatus);
                return (
                  <div
                    key={doc.uuid}
                    className={`doc-item ${isSelected ? 'selected' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onSelectDoc(doc.uuid);
                      onCloseMobile();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectDoc(doc.uuid);
                        onCloseMobile();
                      }
                    }}
                  >
                    <div className="doc-item-icon">
                      <FileText size={15} />
                    </div>
                    <div className="doc-item-body">
                      <div className="doc-item-name" title={doc.fileName}>
                        {doc.fileName}
                      </div>
                      <div className="doc-item-meta">
                        <span className={`doc-status-pill ${statusKey}`}>
                          {statusKey === 'indexed' && <CheckCircle2 size={10} />}
                          {statusKey === 'processing' && <Clock size={10} />}
                          {statusKey === 'failed' && <AlertCircle size={10} />}
                          {statusLabel}
                        </span>
                        <span>{formatBytes(doc.fileSize)}</span>
                      </div>
                    </div>
                    <div className="doc-item-actions">
                      <span
                        style={{
                          color: isSelected ? 'var(--accent)' : 'var(--ink-faint)',
                          display: 'inline-flex',
                          padding: 2,
                        }}
                      >
                        {isSelected ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>
                      <button
                        type="button"
                        className="btn-icon danger"
                        style={{ width: 24, height: 24 }}
                        title={`Delete ${doc.fileName}`}
                        aria-label={`Delete ${doc.fileName}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRequestDelete(doc);
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="sidebar-list">
            {chatSessions.map((session) => {
              const isSelected = session.id === activeSessionId;
              const msgCount = session.messages.length;
              return (
                <button
                  key={session.id}
                  type="button"
                  className={`doc-item ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    onSelectSession(session.id);
                    onCloseMobile();
                  }}
                >
                  <div className="doc-item-icon">
                    <MessageSquare size={14} />
                  </div>
                  <div className="doc-item-body">
                    <div className="doc-item-name" title={session.title}>
                      {session.title}
                    </div>
                    <div className="doc-item-meta">
                      <span>
                        {msgCount} msg{msgCount === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </aside>
    </>
  );
};
