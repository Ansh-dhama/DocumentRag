import { useEffect, useRef, useState, useCallback } from 'react';
import { FileText, Upload, Trash2, X, Plus, AlertCircle, FileUp } from 'lucide-react';
import { getAllDocuments, uploadDocument, uploadMultipleDocuments, deleteDocument } from '../api/documents';
import type { DocumentResponseDto, DocumentStatus } from '../types';

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusBadge({ status }: { status: DocumentStatus }) {
  const map: Record<DocumentStatus, { label: string; cls: string }> = {
    INDEXED:    { label: 'Indexed',    cls: 'badge badge-green' },
    PROCESSING: { label: 'Processing', cls: 'badge badge-amber' },
    UPLOADING:  { label: 'Uploading',  cls: 'badge badge-blue'  },
    FAILED:     { label: 'Failed',     cls: 'badge badge-red'   },
  };
  const { label, cls } = map[status] ?? { label: status, cls: 'badge badge-gray' };
  return <span className={cls}>{label}</span>;
}

interface Toast { id: number; msg: string; type: 'success' | 'error' }

export default function DocumentsPage() {
  const [docs, setDocs] = useState<DocumentResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastId = useRef(0);

  const addToast = useCallback((msg: string, type: 'success' | 'error' = 'error') => {
    const id = ++toastId.current;
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);

  const fetchDocs = useCallback(async () => {
    try {
      const res = await getAllDocuments();
      setDocs(res.data ?? []);
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    setSelectedFiles(f => [...f, ...files]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(f => [...f, ...Array.from(e.target.files!)]);
      e.target.value = '';
    }
  };

  const removeFile = (idx: number) => setSelectedFiles(f => f.filter((_, i) => i !== idx));

  const handleUpload = async () => {
    if (!selectedFiles.length) return;
    setUploading(true);
    try {
      if (selectedFiles.length === 1) {
        await uploadDocument(selectedFiles[0]);
      } else {
        await uploadMultipleDocuments(selectedFiles);
      }
      addToast(`${selectedFiles.length} document(s) uploaded successfully`, 'success');
      setModalOpen(false);
      setSelectedFiles([]);
      await fetchDocs();
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc: DocumentResponseDto) => {
    if (!window.confirm(`Delete "${doc.fileName}"? This will also remove its vectors.`)) return;
    setDeleting(doc.uuid);
    try {
      await deleteDocument(doc.uuid);
      addToast(`"${doc.fileName}" deleted`, 'success');
      await fetchDocs();
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Documents</h1>
          <p className="text-secondary text-sm mt-1">Upload and manage your indexed documents</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Upload size={15} /> Upload
        </button>
      </div>

      {/* Documents Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 32 }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ display: 'flex', gap: 16, marginBottom: 16, alignItems: 'center' }}>
                <div className="skeleton" style={{ width: 36, height: 36, borderRadius: 8 }} />
                <div style={{ flex: 1 }}>
                  <div className="skeleton" style={{ height: 14, width: '40%', marginBottom: 6 }} />
                  <div className="skeleton" style={{ height: 12, width: '20%' }} />
                </div>
                <div className="skeleton" style={{ width: 70, height: 22, borderRadius: 999 }} />
                <div className="skeleton" style={{ width: 60, height: 14 }} />
              </div>
            ))}
          </div>
        ) : docs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '64px 24px', color: '#9CA3AF' }}>
            <FileText size={48} color="#D1D5DB" style={{ margin: '0 auto 16px' }} />
            <p style={{ fontWeight: 600, color: '#374151', marginBottom: 6 }}>No documents yet</p>
            <p style={{ fontSize: 13 }}>Upload your first document to get started</p>
            <button className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => setModalOpen(true)}>
              <Plus size={15} /> Upload Document
            </button>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #E5E7EB', background: '#F9FAFB' }}>
                {['File Name', 'Chunks', 'Size', 'Status', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6B7280', letterSpacing: 0.3 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {docs.map((doc, i) => (
                <tr key={doc.uuid} style={{ borderBottom: i < docs.length - 1 ? '1px solid #F3F4F6' : 'none', transition: 'background 0.1s' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#FAFAFA')}
                  onMouseLeave={e => (e.currentTarget.style.background = '')}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 34, height: 34, background: '#EFF6FF', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <FileText size={16} color="#3B82F6" />
                      </div>
                      <span style={{ fontWeight: 500, color: '#111827', fontSize: 13 }}>{doc.fileName}</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: '#6B7280', fontSize: 13 }}>{doc.chunkSize ?? '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#6B7280', fontSize: 13 }}>{formatBytes(doc.fileSize)}</td>
                  <td style={{ padding: '12px 16px' }}><StatusBadge status={doc.documentStatus} /></td>
                  <td style={{ padding: '12px 16px' }}>
                    <button className="btn-icon danger" title="Delete" onClick={() => handleDelete(doc)} disabled={deleting === doc.uuid}>
                      {deleting === doc.uuid ? <span className="spinner" style={{ width: 15, height: 15 }} /> : <Trash2 size={15} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Upload Modal */}
      {modalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card" style={{ width: 520, padding: 28, position: 'relative' }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>Upload Documents</h2>
              <button className="btn-icon" onClick={() => { setModalOpen(false); setSelectedFiles([]); }}>
                <X size={18} />
              </button>
            </div>

            {/* Drop Zone */}
            <div
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${dragOver ? '#3B82F6' : '#D1D5DB'}`,
                borderRadius: 10,
                padding: '36px 24px',
                textAlign: 'center',
                cursor: 'pointer',
                background: dragOver ? '#EFF6FF' : '#F9FAFB',
                transition: 'all 0.15s',
                marginBottom: 16,
              }}>
              <FileUp size={32} color={dragOver ? '#3B82F6' : '#9CA3AF'} style={{ margin: '0 auto 12px' }} />
              <p style={{ fontWeight: 600, color: '#374151', marginBottom: 4 }}>Drag & drop files here</p>
              <p style={{ fontSize: 12, color: '#9CA3AF' }}>or click to select · PDF, DOCX, TXT, CSV · Max 25MB per file</p>
              <input ref={fileInputRef} type="file" multiple accept=".pdf,.docx,.doc,.txt,.csv" style={{ display: 'none' }} onChange={handleFileChange} />
            </div>

            {/* Selected Files */}
            {selectedFiles.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 8 }}>{selectedFiles.length} file(s) selected</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                  {selectedFiles.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 10px', background: '#F9FAFB', borderRadius: 8, border: '1px solid #E5E7EB' }}>
                      <FileText size={14} color="#6B7280" />
                      <span style={{ flex: 1, fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                      <span style={{ fontSize: 12, color: '#9CA3AF', flexShrink: 0 }}>{formatBytes(f.size)}</span>
                      <button className="btn-icon" onClick={() => removeFile(i)} style={{ padding: 2 }}><X size={13} /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-ghost" onClick={() => { setModalOpen(false); setSelectedFiles([]); }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={!selectedFiles.length || uploading}>
                {uploading ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Uploading...</> : <><Upload size={14} /> Upload {selectedFiles.length > 0 ? `(${selectedFiles.length})` : ''}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div style={{ position: 'fixed', bottom: 24, right: 24, display: 'flex', flexDirection: 'column', gap: 10, zIndex: 9999 }}>
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {t.type === 'error' ? <AlertCircle size={15} /> : null}
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
