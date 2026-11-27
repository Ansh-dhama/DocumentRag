import React, { useState, useRef, useEffect } from 'react';
import { FileUp, FileText, X, AlertCircle } from 'lucide-react';
import { formatBytes } from '../utils/format';

const MAX_FILE_BYTES = 25 * 1024 * 1024; // Matches spring.servlet.multipart.max-file-size=25MB
const MAX_TOTAL_BYTES = 50 * 1024 * 1024; // Matches spring.servlet.multipart.max-request-size=50MB

interface UploadModalProps {
  isOpen: boolean;
  uploading: boolean;
  onClose: () => void;
  onUpload: (files: File[]) => Promise<void>;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  uploading,
  onClose,
  onUpload,
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setLocalError(null);
      setDragOver(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const addCandidateFiles = (incoming: File[]) => {
    setLocalError(null);
    const errors: string[] = [];

    setFiles((prev) => {
      const next = [...prev];
      let runningTotal = next.reduce((sum, f) => sum + f.size, 0);

      for (const file of incoming) {
        if (file.size === 0) {
          errors.push(`"${file.name}" is empty (0 B).`);
          continue;
        }
        if (file.size > MAX_FILE_BYTES) {
          errors.push(`"${file.name}" exceeds the 25 MB per-file limit.`);
          continue;
        }
        const duplicate = next.some(
          (f) => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified
        );
        if (duplicate) {
          continue;
        }
        if (runningTotal + file.size > MAX_TOTAL_BYTES) {
          errors.push(`Batch exceeds the 50 MB total upload limit; "${file.name}" skipped.`);
          continue;
        }
        next.push(file);
        runningTotal += file.size;
      }
      return next;
    });

    if (errors.length > 0) {
      setLocalError(errors.join(' '));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length > 0) addCandidateFiles(picked);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    if (dropped.length > 0) addCandidateFiles(dropped);
  };

  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  const handleSubmit = async () => {
    if (files.length === 0 || uploading) return;
    setLocalError(null);
    try {
      await onUpload(files);
      setFiles([]);
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleClose = () => {
    if (uploading) return;
    setFiles([]);
    setLocalError(null);
    onClose();
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="upload-title">
      <div className="modal-card">
        <div className="modal-header">
          <h3 id="upload-title">Upload documents</h3>
          <button
            type="button"
            className="btn-icon"
            onClick={handleClose}
            disabled={uploading}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {localError && (
          <div className="alert alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{localError}</span>
          </div>
        )}

        <input
          id="doc-upload-input"
          ref={inputRef}
          type="file"
          multiple
          onChange={handleFileChange}
          style={{ display: 'none' }}
          disabled={uploading}
        />

        <label
          htmlFor="doc-upload-input"
          className={`dropzone ${dragOver ? 'active' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <FileUp size={26} color={dragOver ? 'var(--accent)' : 'var(--ink-muted)'} style={{ margin: '0 auto 8px' }} />
          <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-primary)' }}>
            Choose files or drag them here
          </p>
          <p style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 4 }}>
            PDF, DOCX, TXT, CSV, Markdown · Max 25 MB/file, 50 MB total
          </p>
        </label>

        {files.length > 0 && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11.5,
                color: 'var(--ink-muted)',
                marginTop: 12,
              }}
            >
              <span>{files.length} file{files.length > 1 ? 's' : ''} queued</span>
              <span className="mono">{formatBytes(totalSize)} / 50 MB</span>
            </div>
            <div className="queue-list">
              {files.map((file, idx) => (
                <div key={`${file.name}-${file.size}-${file.lastModified}`} className="queue-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <FileText size={14} color="var(--ink-muted)" style={{ flexShrink: 0 }} />
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {file.name}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <span className="mono" style={{ color: 'var(--ink-muted)' }}>
                      {formatBytes(file.size)}
                    </span>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 22, height: 22 }}
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      disabled={uploading}
                      aria-label={`Remove ${file.name}`}
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
          <button type="button" className="btn btn-secondary" onClick={handleClose} disabled={uploading}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSubmit}
            disabled={files.length === 0 || uploading}
          >
            {uploading
              ? 'Parsing & indexing...'
              : `Upload ${files.length > 0 ? `${files.length} file${files.length > 1 ? 's' : ''}` : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
};
