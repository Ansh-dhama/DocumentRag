import React, { useMemo, useState } from 'react';
import { Check, Copy, FileText, MessageSquare, RefreshCw, Trash2, Upload } from 'lucide-react';
import type { DocumentResponseDto } from '../types';
import { formatBytes, getStatusLabel } from '../utils/format';

interface DocumentsViewProps {
  documents: DocumentResponseDto[];
  loadingDocs: boolean;
  isAuthenticated: boolean;
  onRefresh: () => void;
  onOpenUpload: () => void;
  onQueryDoc: (docId: string) => void;
  onRequestDelete: (doc: DocumentResponseDto) => void;
}

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  documents,
  loadingDocs,
  isAuthenticated,
  onRefresh,
  onOpenUpload,
  onQueryDoc,
  onRequestDelete,
}) => {
  const [copiedUuid, setCopiedUuid] = useState<string | null>(null);

  const stats = useMemo(() => {
    let indexed = 0;
    let failed = 0;
    let chunks = 0;
    for (const d of documents) {
      if (d.documentStatus === 'INDEXED') indexed++;
      if (d.documentStatus === 'FAILED') failed++;
      chunks += d.chunkSize || 0;
    }
    return { total: documents.length, indexed, failed, chunks };
  }, [documents]);

  const copyId = async (uuid: string) => {
    try {
      await navigator.clipboard.writeText(uuid);
      setCopiedUuid(uuid);
      setTimeout(() => setCopiedUuid((prev) => (prev === uuid ? null : prev)), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="page-scroll">
      <div className="page-container">
        <div className="page-head">
          <div>
            <h2>Document index</h2>
            <p>Metadata and vector chunk status stored in PostgreSQL pgvector.</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onRefresh}
              disabled={loadingDocs}
            >
              <RefreshCw size={14} className={loadingDocs ? 'spin' : ''} /> Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={onOpenUpload}>
              <Upload size={14} /> Upload
            </button>
          </div>
        </div>

        <div className="stats-strip">
          <div className="stat-card">
            <div className="stat-label">Documents</div>
            <div className="stat-value">{stats.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Indexed</div>
            <div className="stat-value">{stats.indexed}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Failed</div>
            <div className="stat-value">{stats.failed}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total chunks</div>
            <div className="stat-value">{stats.chunks}</div>
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="panel" style={{ textAlign: 'center', padding: 48 }}>
            <FileText size={30} color="var(--ink-faint)" style={{ margin: '0 auto 10px' }} />
            <p style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
              {isAuthenticated ? 'No documents indexed' : 'Sign in to view your documents'}
            </p>
            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>
              {isAuthenticated
                ? 'Upload a document to parse, chunk, and store embeddings.'
                : 'Your uploaded documents are scoped privately to your account.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Status</th>
                  <th>Chunks</th>
                  <th>Size</th>
                  <th>Document ID</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((doc) => {
                  const statusClass = (doc.documentStatus || 'INDEXED').toLowerCase();
                  return (
                    <tr key={doc.uuid}>
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--ink-primary)' }}>
                          {doc.fileName}
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${statusClass}`}>
                          {getStatusLabel(doc.documentStatus)}
                        </span>
                      </td>
                      <td className="mono">{doc.chunkSize ?? 0}</td>
                      <td className="mono">{formatBytes(doc.fileSize)}</td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span className="mono" style={{ color: 'var(--ink-muted)' }}>
                            {doc.uuid.slice(0, 8)}...
                          </span>
                          <button
                            type="button"
                            className="btn-icon"
                            style={{ width: 24, height: 24 }}
                            onClick={() => copyId(doc.uuid)}
                            title="Copy full document UUID"
                            aria-label="Copy document UUID"
                          >
                            {copiedUuid === doc.uuid ? <Check size={12} /> : <Copy size={12} />}
                          </button>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 4 }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '4px 9px', fontSize: 12 }}
                            onClick={() => onQueryDoc(doc.uuid)}
                            disabled={doc.documentStatus !== 'INDEXED'}
                            title={
                              doc.documentStatus !== 'INDEXED'
                                ? 'Only indexed documents can be queried'
                                : 'Ask questions about this document'
                            }
                          >
                            <MessageSquare size={12} /> Chat
                          </button>
                          <button
                            type="button"
                            className="btn-icon danger"
                            onClick={() => onRequestDelete(doc)}
                            title={`Delete ${doc.fileName}`}
                            aria-label={`Delete ${doc.fileName}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
