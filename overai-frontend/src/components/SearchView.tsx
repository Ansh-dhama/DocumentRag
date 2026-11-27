import React, { useState } from 'react';
import { ChevronDown, ChevronUp, MessageSquare, Search } from 'lucide-react';
import type { CitationDto, DocumentResponseDto, SearchResultDto } from '../types';
import { clampSimilarityPercent, formatSimilarityLabel } from '../utils/format';

interface SearchViewProps {
  documents: DocumentResponseDto[];
  selectedDocId: string | null;
  searchQuery: string;
  topK: number;
  similarity: number;
  isSearching: boolean;
  searchError: string | null;
  searchResults: SearchResultDto | null;
  onSelectDoc: (id: string | null) => void;
  onQueryChange: (val: string) => void;
  onTopKChange: (val: number) => void;
  onSimilarityChange: (val: number) => void;
  onSearch: () => void;
  onAskInChat: (docId: string | null, snippet: string) => void;
}

function MatchCard({
  match,
  idx,
  onAskInChat,
}: {
  match: CitationDto;
  idx: number;
  onAskInChat: (docId: string | null, snippet: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const text = match.snippet || '';
  const isLong = text.length > 260;
  const shown = isLong && !expanded ? `${text.slice(0, 260)}...` : text;
  const pct = clampSimilarityPercent(match.similarityScore);

  return (
    <div className="result-card">
      <div className="result-head">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ink-primary)' }}>
            {match.fileName || 'Document'}
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
            <span className="badge badge-neutral mono">Chunk #{match.chunkIndex ?? idx}</span>
            {match.pageNumber != null && match.pageNumber > 0 && (
              <span className="badge badge-neutral mono">Page {match.pageNumber}</span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <span className="mono" style={{ fontWeight: 650, fontSize: 12.5, color: 'var(--accent)' }}>
            {formatSimilarityLabel(match.similarityScore)} match
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ padding: '4px 10px', fontSize: 12 }}
            onClick={() => onAskInChat(match.documentId, text)}
          >
            <MessageSquare size={12} /> Ask in chat
          </button>
        </div>
      </div>

      {pct !== null && (
        <div className="score-bar-track">
          <div className="score-bar-fill" style={{ width: `${pct}%` }} />
        </div>
      )}

      <p style={{ fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
        {shown}
      </p>

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          style={{
            marginTop: 8,
            background: 'none',
            border: 'none',
            color: 'var(--accent)',
            fontSize: 12,
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            cursor: 'pointer',
          }}
        >
          {expanded ? (
            <>
              <ChevronUp size={13} /> Show less
            </>
          ) : (
            <>
              <ChevronDown size={13} /> Show full chunk
            </>
          )}
        </button>
      )}
    </div>
  );
}

export const SearchView: React.FC<SearchViewProps> = ({
  documents,
  selectedDocId,
  searchQuery,
  topK,
  similarity,
  isSearching,
  searchError,
  searchResults,
  onSelectDoc,
  onQueryChange,
  onTopKChange,
  onSimilarityChange,
  onSearch,
  onAskInChat,
}) => {
  return (
    <div className="page-scroll">
      <div className="page-container">
        <div className="page-head">
          <div>
            <h2>Semantic search</h2>
            <p>Inspect raw vector chunks retrieved by pgvector cosine similarity.</p>
          </div>
        </div>

        <div className="panel">
          <div style={{ display: 'flex', gap: 10 }}>
            <div className="input-search-wrap" style={{ flex: 1 }}>
              <Search size={15} className="input-search-icon" />
              <input
                type="text"
                className="input-field with-icon"
                placeholder="Search across document embeddings..."
                value={searchQuery}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim() && !isSearching) onSearch();
                }}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={onSearch}
              disabled={!searchQuery.trim() || isSearching}
            >
              {isSearching ? 'Searching...' : 'Search'}
            </button>
          </div>

          <div className="controls-row">
            <div>
              <label className="field-label" htmlFor="search-doc-scope">
                Document scope
              </label>
              <select
                id="search-doc-scope"
                className="input-field"
                value={selectedDocId ?? ''}
                onChange={(e) => onSelectDoc(e.target.value || null)}
              >
                <option value="">All documents</option>
                {documents.map((doc) => (
                  <option key={doc.uuid} value={doc.uuid}>
                    {doc.fileName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="search-topk">
                Top K results: <span className="mono">{topK}</span>
              </label>
              <input
                id="search-topk"
                type="range"
                className="range-input"
                min={1}
                max={20}
                value={topK}
                onChange={(e) => onTopKChange(Number(e.target.value))}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="search-sim">
                Min similarity: <span className="mono">{similarity.toFixed(2)}</span>
              </label>
              <input
                id="search-sim"
                type="range"
                className="range-input"
                min={0}
                max={1}
                step={0.05}
                value={similarity}
                onChange={(e) => onSimilarityChange(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        {searchError && (
          <div className="alert alert-error" style={{ marginTop: 14 }}>
            <span>{searchError}</span>
          </div>
        )}

        {isSearching && (
          <div className="panel" style={{ marginTop: 16, textAlign: 'center', padding: 36, color: 'var(--ink-muted)' }}>
            Running vector similarity query...
          </div>
        )}

        {!isSearching && searchResults && (
          <div style={{ marginTop: 16 }}>
            <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
              <strong style={{ color: 'var(--ink-primary)' }}>{searchResults.totalMatches}</strong> match
              {searchResults.totalMatches === 1 ? '' : 'es'} for "{searchResults.query}"
            </p>

            {searchResults.matches.length === 0 ? (
              <div className="panel" style={{ marginTop: 10, textAlign: 'center', padding: 36 }}>
                <p style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>No matching chunks found</p>
                <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>
                  Lower the minimum similarity threshold to 0.00 or try broader keywords.
                </p>
              </div>
            ) : (
              <div className="results-list">
                {searchResults.matches.map((item, idx) => (
                  <MatchCard
                    key={`${item.documentId ?? 'm'}-${item.chunkIndex ?? idx}`}
                    match={item}
                    idx={idx}
                    onAskInChat={onAskInChat}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
