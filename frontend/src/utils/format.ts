export function formatBytes(bytes?: number | null): string {
  if (bytes === undefined || bytes === null || Number.isNaN(bytes)) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx > 0 && idx < filename.length - 1 ? filename.slice(idx + 1).toLowerCase() : '';
}

export function statusBadgeClass(status: string): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25';
    case 'FAILED':
      return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25';
    case 'PARTIALLY_COMPLETED':
    case 'NOT_VERIFIED':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25';
    case 'PENDING':
      return 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/25';
    case 'UNSUPPORTED':
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/25';
    default:
      return 'bg-slate-500/15 text-slate-600 dark:text-slate-300';
  }
}

export function humanizeLabel(value?: string | null): string {
  if (!value) return '—';
  return value
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
