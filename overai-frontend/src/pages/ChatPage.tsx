import { useCallback, useEffect, useRef, useState } from 'react';
import { Send, MessageSquare, Trash2, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { getAllDocuments } from '../api/documents';
import { askQuestion } from '../api/rag';
import type { ChatMessage, DocumentResponseDto, ChatRequestDto } from '../types';

function CitationAccordion({ citations }: { citations: NonNullable<ChatMessage['citations']> }) {
  const [open, setOpen] = useState(false);
  if (!citations.length) return null;
  return (
    <div style={{ marginTop: 10 }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#6B7280', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
        {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        {citations.length} source{citations.length > 1 ? 's' : ''} cited
      </button>
      {open && (
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {citations.map((c, i) => (
            <div key={i} style={{ padding: '8px 12px', background: '#F9FAFB', borderRadius: 8, border: '1px solid #E5E7EB', fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontWeight: 600, color: '#374151' }}>{c.fileName}</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  {c.pageNumber > 0 && <span className="badge badge-gray">p.{c.pageNumber}</span>}
                  <span style={{ color: '#9CA3AF' }}>{Math.round(c.similarityScore * 100)}% match</span>
                </div>
              </div>
              <p style={{ color: '#6B7280', lineHeight: 1.5 }}>{c.snippet}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ChatPage() {
  const [docs, setDocs] = useState<DocumentResponseDto[]>([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [convId, setConvId] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    getAllDocuments().then(r => setDocs(r.data ?? [])).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const send = useCallback(async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: q, timestamp: new Date() };
    setMessages(m => [...m, userMsg]);
    setLoading(true);

    const req: ChatRequestDto = {
      question: q,
      documentId: selectedDocId || undefined,
      conversationId: convId,
      topK: 5,
    };

    try {
      const res = await askQuestion(req);
      const data = res.data;
      if (data.conversationId) setConvId(data.conversationId);
      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.answer,
        citations: data.citation ?? [],
        responseTime: data.responseTime,
        timestamp: new Date(),
      };
      setMessages(m => [...m, aiMsg]);
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Failed to get response');
    } finally {
      setLoading(false);
    }
  }, [input, loading, selectedDocId, convId]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
  };

  const clearChat = () => { setMessages([]); setConvId(undefined); };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)', maxHeight: 'calc(100vh - 64px)' }}>
      {/* Header */}
      <div className="flex items-center justify-between" style={{ marginBottom: 16, flexShrink: 0 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Chat</h1>
          <p className="text-secondary text-sm mt-1">Ask questions about your documents</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select value={selectedDocId} onChange={e => setSelectedDocId(e.target.value)} style={{ width: 220, padding: '7px 12px' }}>
            <option value="">All Documents</option>
            {docs.map(d => <option key={d.uuid} value={d.uuid}>{d.fileName}</option>)}
          </select>
          {messages.length > 0 && (
            <button className="btn btn-ghost" onClick={clearChat} title="Clear chat">
              <Trash2 size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Chat Window */}
      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', paddingTop: 60, color: '#9CA3AF' }}>
              <MessageSquare size={44} color="#D1D5DB" style={{ margin: '0 auto 16px' }} />
              <p style={{ fontWeight: 600, color: '#374151', marginBottom: 6 }}>Start a conversation</p>
              <p style={{ fontSize: 13 }}>Ask anything about your indexed documents</p>
              <div style={{ marginTop: 20, display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                {['Summarize the document', 'What are the key points?', 'Explain the main concept'].map(s => (
                  <button key={s} onClick={() => setInput(s)}
                    style={{ padding: '6px 14px', borderRadius: 999, background: '#EFF6FF', color: '#3B82F6', border: '1px solid #BFDBFE', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map(msg => (
                <div key={msg.id} style={{ marginBottom: 16, display: 'flex', flexDirection: msg.role === 'user' ? 'row-reverse' : 'row', gap: 10 }}>
                  <div style={{ maxWidth: '78%' }}>
                    <div style={{
                      padding: '10px 14px',
                      borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      background: msg.role === 'user' ? '#3B82F6' : '#fff',
                      color: msg.role === 'user' ? '#fff' : '#111827',
                      border: msg.role === 'user' ? 'none' : '1px solid #E5E7EB',
                      boxShadow: msg.role === 'assistant' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                      fontSize: 14,
                      lineHeight: 1.6,
                      whiteSpace: 'pre-wrap',
                    }}>
                      {msg.content}
                    </div>
                    {msg.role === 'assistant' && (
                      <>
                        {msg.responseTime && (
                          <p style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4, paddingLeft: 2 }}>
                            {msg.responseTime}ms
                          </p>
                        )}
                        {msg.citations && <CitationAccordion citations={msg.citations} />}
                      </>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
                  <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: '16px 16px 16px 4px', display: 'inline-block' }}>
                    <div className="dot-flashing"><span /><span /><span /></div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <div style={{ borderTop: '1px solid #E5E7EB', padding: '14px 16px', background: '#fff' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question… (Enter to send, Shift+Enter for newline)"
              rows={1}
              style={{
                flex: 1,
                resize: 'none',
                borderRadius: 10,
                padding: '10px 14px',
                fontSize: 14,
                lineHeight: 1.5,
                maxHeight: 120,
                overflow: 'auto',
              }}
            />
            <button className="btn btn-primary" onClick={send} disabled={!input.trim() || loading}
              style={{ padding: '10px 16px', flexShrink: 0 }}>
              {loading ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : <Send size={15} />}
            </button>
          </div>
        </div>
      </div>

      {toast && <div className="toast error"><AlertCircle size={14} /> {toast}</div>}
    </div>
  );
}
