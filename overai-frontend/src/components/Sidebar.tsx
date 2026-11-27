import React, { useMemo, useState } from 'react';
import { FileText, Layers, RefreshCw, Search, Trash2, Upload } from 'lucide-react';
import type { DocumentResponseDto } from '../types';
import { formatBytes, getStatusLabel } from '../utils/format';

interface SidebarProps {
  open: boolean;
  isAuthenticated: boolean;
  documents: DocumentResponseDto[];
  selectedDocId: string | null;
  loadingDocs: boolean;
  onCloseMobile: () => void;
  onSelectDoc: (id: string | null) => void;
  onRefreshDocs: () => void;
  onOpenUpload: () => void;
  onRequestDelete: (doc: DocumentResponseDto) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  isAuthenticated,
  documents,
  selectedDocId,
  loadingDocs,
  onCloseMobile,
  onSelectDoc,
  onRefreshDocs,
  onOpenUpload,
  onRequestDelete,
}) => {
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
      <aside className="sidebar" aria-label="Document Library">
        <div className="sidebar-header">
          <div className="sidebar-title">
            <FileText size={15} color="var(--ink-secondary)" />
            <span>Documents</span>
            <span className="sidebar-count">{documents.length}</span>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onRefreshDocs}
            disabled={loadingDocs}
            title="Refresh documents"
            aria-label="Refresh documents"
          >
            <RefreshCw size={14} className={loadingDocs ? 'spin' : ''} />
          </button>
        </div>

        <div className="sidebar-controls">
          <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={onOpenUpload}>
            <Upload size={14} /> Upload files
          </button>

          {documents.length > 0 && (
            <div className="input-search-wrap">
              <Search size={13} className="input-search-icon" />
              <input
                type="text"
                className="input-field with-icon"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter documents..."
                aria-label="Filter documents"
              />
            </div>
          )}
        </div>

        <div className="sidebar-list">
          <button
            type="button"
            className={`doc-item ${selectedDocId === null ? 'selected' : ''}`}
            onClick={() => {
              onSelectDoc(null);
              onCloseMobile();
            }}
          >
            <Layers
              size={15}
              color={selectedDocId === null ? 'var(--accent)' : 'var(--ink-muted)'}
              style={{ marginTop: 2, flexShrink: 0 }}
            />
            <div className="doc-item-body">
              <div className="doc-item-name">All documents</div>
              <div className="doc-item-meta">
                {indexedCount} indexed file{indexedCount === 1 ? '' : 's'}
              </div>
            </div>
          </button>

          {documents.length === 0 ? (
            <div className="sidebar-empty">
              {isAuthenticated
                ? 'No documents uploaded yet. Upload a PDF, DOCX, TXT, or CSV to index it.'
                : 'Sign in to load and manage your document index.'}
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="sidebar-empty">No documents match "{filterText}".</div>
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
                  <FileText
                    size={15}
                    color={isSelected ? 'var(--accent)' : 'var(--ink-muted)'}
                    style={{ marginTop: 2, flexShrink: 0 }}
                  />
                  <div className="doc-item-body">
                    <div className="doc-item-name" title={doc.fileName}>
                      {doc.fileName}
                    </div>
                    <div className="doc-item-meta">
                      <span className={`status-dot ${statusKey}`} />
                      <span>
                        {doc.documentStatus === 'INDEXED'
                          ? `${doc.chunkSize} chunks · ${formatBytes(doc.fileSize)}`
                          : `${statusLabel} · ${formatBytes(doc.fileSize)}`}
                      </span>
                    </div>
                  </div>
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
              );
            })
          )}
        </div>
      </aside>
    </>
  );
};
