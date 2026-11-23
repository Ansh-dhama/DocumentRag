import { useEffect, useState } from 'react';
import { Search, FileText, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { getAllDocuments } from '../api/documents';
import { searchDocuments } from '../api/rag';
import type { CitationDto, DocumentResponseDto, SearchResultDto } from '../types';

function SnippetCard({ match }: { match: CitationDto }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = match.snippet?.length > 200;
  const preview = isLong && !expanded ? match.snippet.slice(0, 200) + '…' : match.snippet;
  const pct = Math.round((match.similarityScore ?? 0) * 100);

  return (
    <div className="card" style={{ padding: 18 }}>
      <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: '#EFF6FF', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <FileText size={15} color="#3B82F6" />
          </div>
          <div>
            <p style={{ fontWeight: 600, fontSize: 13, color: '#111827' }}>{match.fileName}</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 2 }}>
              {match.pageNumber > 0 && <span className="badge badge-gray" style={{ fontSize: 11 }}>Page {match.pageNumber}</span>}
              <span className="badge badge-blue" style={{ fontSize: 11 }}>Chunk #{match.chunkIndex}</span>
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: pct >= 80 ? '#059669' : pct >= 50 ? '#D97706' : '#6B7280' }}>{pct}%</p>
          <p style={{ fontSize: 11, color: '#9CA3AF' }}>similarity</p>
        </div>
      </div>

      {/* Score bar */}
      <div style={{ height: 4, background: '#E5E7EB', borderRadius: 999, marginBottom: 12 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: pct >= 80 ? '#10B981' : pct >= 50 ? '#F59E0B' : '#3B82F6', borderRadius: 999, transition: 'width 0.5s ease' }} />
      </div>

      <p style={{ fontSize: 13, color: '#374151', lineHeight: 1.65 }}>{preview}</p>
      {isLong && (
        <button onClick={() => setExpanded(e => !e)}
          style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}>
          {expanded ? <><ChevronUp size={12} /> Show less</> : <><ChevronDown size={12} /> Show more</>}
        </button>
      )}
    </div>
  );
}

export default function SearchPage() {
  const [docs, setDocs] = useState<DocumentResponseDto[]>([]);
  const [query, setQuery] = useState('');
  const [selectedDocId, setSelectedDocId] = useState('');
  const [topK, setTopK] = useState(5);
  const [similarity, setSimilarity] = useState(0.5);
  const [result, setResult] = useState<SearchResultDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    getAllDocuments().then(r => setDocs(r.data ?? [])).catch(() => {});
  }, []);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await searchDocuments({
        query: query.trim(),
        documentId: selectedDocId || undefined,
        topK,
        similaritySearch: similarity,
      });
      setResult(res.data);
    } catch (e: unknown) {
      setToast(e instanceof Error ? e.message : 'Search failed');
      setTimeout(() => setToast(null), 4000);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>Semantic Search</h1>
        <p className="text-secondary text-sm mt-1">Find relevant content across your indexed documents</p>
      </div>

      {/* Search Form */}
      <div className="card" style={{ padding: 24, marginBottom: 24 }}>
        {/* Search Input */}
        <div style={{ position: 'relative', marginBottom: 20 }}>
          <Search size={16} color="#9CA3AF" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search for anything in your documents…"
            style={{ paddingLeft: 38, fontSize: 15 }}
          />
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          {/* Document filter */}
          <div style={{ flex: '1 1 200px' }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>Document</label>
            <select value={selectedDocId} onChange={e => setSelectedDocId(e.target.value)}>
              <option value="">All Documents</option>
              {docs.map(d => <option key={d.uuid} value={d.uuid}>{d.fileName}</option>)}
            </select>
          </div>

          {/* TopK */}
          <div style={{ flex: '1 1 160px' }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>
              Top Results: <span style={{ color: '#3B82F6' }}>{topK}</span>
            </label>
            <input type="range" min={1} max={20} value={topK} onChange={e => setTopK(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#3B82F6' }} />
          </div>

          {/* Similarity */}
          <div style={{ flex: '1 1 180px' }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>
              Min Similarity: <span style={{ color: '#3B82F6' }}>{similarity.toFixed(1)}</span>
            </label>
            <input type="range" min={0} max={1} step={0.1} value={similarity} onChange={e => setSimilarity(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#3B82F6' }} />
          </div>

          {/* Search Button */}
          <button className="btn btn-primary" onClick={handleSearch} disabled={!query.trim() || loading}
            style={{ padding: '10px 24px', flexShrink: 0 }}>
            {loading ? <><span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Searching…</> : <><Search size={14} /> Search</>}
          </button>
        </div>
      </div>

      {/* Results */}
      {loading && (
        <div style={{ textAlign: 'center', padding: 48, color: '#9CA3AF' }}>
          <span className="spinner spinner-lg" style={{ display: 'block', margin: '0 auto 16px' }} />
          <p>Searching your documents…</p>
        </div>
      )}

      {!loading && searched && result && (
        <>
          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 14, color: '#374151' }}>
              <span style={{ fontWeight: 700, color: '#111827' }}>{result.totalMatches}</span> result{result.totalMatches !== 1 ? 's' : ''} for{' '}
              <span style={{ fontStyle: 'italic', color: '#3B82F6' }}>"{result.query}"</span>
            </p>
          </div>
          {result.matches.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center', color: '#9CA3AF' }}>
              <Search size={40} color="#D1D5DB" style={{ margin: '0 auto 12px' }} />
              <p style={{ fontWeight: 600, color: '#374151' }}>No matches found</p>
              <p style={{ fontSize: 13, marginTop: 4 }}>Try a different query or lower the similarity threshold</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {result.matches.map((m, i) => <SnippetCard key={i} match={m} />)}
            </div>
          )}
        </>
      )}

      {!loading && !searched && (
        <div style={{ textAlign: 'center', paddingTop: 40, color: '#9CA3AF' }}>
          <Search size={44} color="#D1D5DB" style={{ margin: '0 auto 12px' }} />
          <p style={{ fontWeight: 600, color: '#374151' }}>Search your documents</p>
          <p style={{ fontSize: 13, marginTop: 4 }}>Enter a query above to find semantically similar chunks</p>
        </div>
      )}

      {toast && <div className="toast error"><AlertCircle size={14} /> {toast}</div>}
    </div>
  );
}
