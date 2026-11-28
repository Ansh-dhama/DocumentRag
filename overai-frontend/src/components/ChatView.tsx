import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  RotateCcw,
  Send,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import type { ChatMessage, CitationDto, DocumentResponseDto } from '../types';
import { formatSimilarityLabel } from '../utils/format';
import { MarkdownText } from './MarkdownText';

interface ChatViewProps {
  messages: ChatMessage[];
  chatInput: string;
  isAsking: boolean;
  topK: number;
  minSimilarity: number;
  selectedDoc: DocumentResponseDto | null;
  indexedDocCount: number;
  isAuthenticated: boolean;
  onChatInputChange: (val: string) => void;
  onTopKChange: (val: number) => void;
  onMinSimilarityChange: (val: number) => void;
  onSend: (promptOverride?: string) => void;
  onRetry: (messageId: string, prompt: string) => void;
  onOpenUpload: () => void;
}

const STARTER_PROMPTS = [
  'Summarize the main points of this document.',
  'List key dates, figures, or action items.',
  'What skills, obligations, or requirements are mentioned?',
  'Explain the core conclusions clearly.',
];

function SourcesDrawer({ citations }: { citations: CitationDto[] }) {
  const [open, setOpen] = useState(false);
  if (!citations.length) return null;

  return (
    <div className="sources-box">
      <button
        type="button"
        className="sources-toggle"
        onClick={() => setOpen((prev) => !prev)}
      >
        <FileText size={13} color="var(--accent)" />
        <span>
          {citations.length} source{citations.length === 1 ? '' : 's'}
        </span>
        {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>

      {open && (
        <div className="sources-list">
          {citations.map((c, idx) => (
            <div key={`${c.documentId ?? 'doc'}-${c.chunkIndex ?? idx}`} className="source-item">
              <div className="source-item-head">
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {c.fileName || 'Document'}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  {c.pageNumber != null && c.pageNumber > 0 && (
                    <span className="badge badge-neutral mono">p.{c.pageNumber}</span>
                  )}
                  {c.chunkIndex != null && (
                    <span className="badge badge-neutral mono">#{c.chunkIndex}</span>
                  )}
                  <span className="mono" style={{ color: 'var(--accent)', fontWeight: 700 }}>
                    {formatSimilarityLabel(c.similarityScore)}
                  </span>
                </div>
              </div>
              <p className="source-snippet">{c.snippet}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  chatInput,
  isAsking,
  topK,
  minSimilarity,
  selectedDoc,
  indexedDocCount,
  isAuthenticated,
  onChatInputChange,
  onTopKChange,
  onMinSimilarityChange,
  onSend,
  onRetry,
  onOpenUpload,
}) => {
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isAsking]);

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChatInputChange(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="chat-shell">
      <div className="chat-scroll">
        <div className="chat-container">
          {messages.length === 0 ? (
            <div className="empty-workspace">
              <div className="empty-workspace-badge">
                <Sparkles size={19} />
              </div>
              <h2>
                {selectedDoc
                  ? `Ask about ${selectedDoc.fileName}`
                  : 'Ask your document workspace'}
              </h2>
              <p>
                {indexedDocCount > 0
                  ? 'Questions retrieve matching passages from your indexed vector store and cite their exact sources.'
                  : isAuthenticated
                    ? 'Upload at least one document to start grounded Q&A, or ask a general question.'
                    : 'Sign in to upload documents and query your knowledge base.'}
              </p>

              {isAuthenticated && indexedDocCount === 0 && (
                <div style={{ marginBottom: 18 }}>
                  <button type="button" className="btn btn-primary" onClick={onOpenUpload}>
                    <Upload size={14} /> Upload your first document
                  </button>
                </div>
              )}

              <div className="prompt-grid">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="prompt-btn"
                    onClick={() => onSend(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((msg) => (
                <div key={msg.id} className={`message-row ${msg.role}`}>
                  <div
                    className={`message-bubble ${msg.role} ${msg.error ? 'error' : ''}`}
                  >
                    {msg.role === 'assistant' && !msg.error ? (
                      <MarkdownText content={msg.content} />
                    ) : (
                      msg.content
                    )}
                  </div>

                  {msg.role === 'assistant' && (
                    <div className="message-meta-stack">
                      <div className="message-footer">
                        {msg.responseTime != null && (
                          <span className="response-time-chip">
                            <Zap size={11} color="var(--accent)" />
                            {msg.responseTime}ms
                          </span>
                        )}
                        {!msg.error && (
                          <button
                            type="button"
                            className="btn-icon"
                            style={{ width: 24, height: 24 }}
                            onClick={() => handleCopy(msg.id, msg.content)}
                            title="Copy answer"
                            aria-label="Copy answer"
                          >
                            {copiedId === msg.id ? <Check size={12} color="var(--success)" /> : <Copy size={12} />}
                          </button>
                        )}
                        {msg.error && msg.retryPrompt && (
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ padding: '3px 9px', fontSize: 11.5 }}
                            onClick={() => onRetry(msg.id, msg.retryPrompt!)}
                            disabled={isAsking}
                          >
                            <RotateCcw size={12} /> Retry
                          </button>
                        )}
                      </div>

                      {msg.citations && msg.citations.length > 0 && (
                        <SourcesDrawer citations={msg.citations} />
                      )}
                    </div>
                  )}
                </div>
              ))}

              {isAsking && (
                <div className="message-row assistant">
                  <div className="message-bubble assistant pulsing" style={{ color: 'var(--ink-muted)' }}>
                    Searching context and generating answer...
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>
          )}
        </div>
      </div>

      <div className="composer-wrap">
        {isAsking && (
          <div className="ai-responding-bar">
            <span className="typing-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>AI is responding...</span>
          </div>
        )}

        <div className="composer-box">
          <textarea
            ref={textareaRef}
            className="composer-textarea"
            rows={1}
            value={chatInput}
            onChange={handleInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (chatInput.trim() && !isAsking) {
                  onSend();
                  if (textareaRef.current) textareaRef.current.style.height = 'auto';
                }
              }
            }}
            placeholder={
              isAsking
                ? 'Waiting for response...'
                : selectedDoc
                  ? `Ask a question about ${selectedDoc.fileName}...`
                  : 'Ask anything across your documents...'
            }
          />

          <button
            type="button"
            className="btn btn-primary composer-send-btn"
            disabled={!chatInput.trim() || isAsking}
            onClick={() => {
              onSend();
              if (textareaRef.current) textareaRef.current.style.height = 'auto';
            }}
            title="Send message"
            aria-label="Send message"
          >
            <Send size={15} />
          </button>
        </div>

        <div className="composer-subbar">
          <div className="composer-params">
            <span style={{ color: 'var(--ink-faint)' }}>
              Enter to send · Shift+Enter for new line
            </span>

            <label>
              Top K
              <select
                value={topK}
                onChange={(e) => onTopKChange(Number(e.target.value))}
                aria-label="Top K chunks"
              >
                {[3, 5, 8, 12].map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Min score
              <select
                value={minSimilarity}
                onChange={(e) => onMinSimilarityChange(Number(e.target.value))}
                aria-label="Minimum similarity threshold"
              >
                <option value={0}>0.00 (All)</option>
                <option value={0.25}>0.25</option>
                <option value={0.5}>0.50</option>
                <option value={0.7}>0.70</option>
              </select>
            </label>
          </div>

          <span className="mono" style={{ color: 'var(--ink-faint)' }}>
            {messages.length} msg{messages.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </div>
  );
};
