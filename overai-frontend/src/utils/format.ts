export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function clampSimilarityPercent(score?: number | null): number | null {
  if (typeof score !== 'number' || Number.isNaN(score)) return null;
  const pct = Math.round(score * 100);
  return Math.max(0, Math.min(100, pct));
}

export function formatSimilarityLabel(score?: number | null): string {
  const pct = clampSimilarityPercent(score);
  return pct === null ? 'N/A' : `${pct}%`;
}

export function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== 'number') return false;
    return payload.exp * 1000 <= Date.now() + 5000;
  } catch {
    return true;
  }
}

export function getStatusLabel(status?: string): string {
  switch (status) {
    case 'INDEXED':
      return 'Indexed';
    case 'PROCESSING':
      return 'Processing';
    case 'UPLOADING':
      return 'Uploading';
    case 'FAILED':
      return 'Failed';
    default:
      return status || 'Unknown';
  }
}
