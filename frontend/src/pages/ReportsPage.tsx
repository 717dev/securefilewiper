import { useEffect, useState, useCallback } from 'react';
import { FileText, Download, Loader2 } from 'lucide-react';
import { api, extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatBytes, formatDateTime, humanizeLabel, statusBadgeClass } from '../utils/format';
import { triggerDownload } from '../crypto/sfwCrypto';
import type { PageResponse, ReportRecord } from '../types';

export function ReportsPage() {
  const { notify } = useToast();
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<PageResponse<ReportRecord>>('/reports?page=0&size=50');
      setReports(data.items);
    } catch (err) {
      notify('error', 'Failed to load reports', extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDownload = async (report: ReportRecord) => {
    setDownloadingId(report.id);
    try {
      const res = await api.get(`/reports/${report.id}/download`, { responseType: 'blob' });
      triggerDownload(
        new Blob([res.data], { type: 'application/pdf' }),
        `securefilewiper-report-${report.reportUuid.slice(0, 8)}.pdf`
      );
      notify('success', 'PDF downloaded', report.title);
    } catch (err) {
      notify('error', 'Download failed', extractApiError(err));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <FileText className="h-6 w-6 text-cyan-400" /> Operation Reports (PDF)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Download structured PDF reports with accurate verification results and honest sanitization limitations.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-500" /> Loading reports...
        </div>
      ) : reports.length === 0 ? (
        <div className="card-panel p-12 text-center text-sm text-slate-500">
          No reports generated yet. Complete an encryption/decryption or cleanup operation and click &quot;Generate Report&quot; (or visit Operation History).
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.map((r) => (
            <div key={r.id} className="card-panel p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{r.title}</h3>
                  <span className={`badge ${statusBadgeClass(r.operationStatus)} shrink-0`}>
                    {humanizeLabel(r.operationStatus)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono">
                  {r.fileDisplayName || 'N/A'} · {formatBytes(r.fileSizeBytes)} · {formatDateTime(r.createdAt)}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{r.verificationResult}</p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2.5 leading-relaxed">
                  {r.limitationsSummary}
                </p>
              </div>
              <button
                type="button"
                disabled={downloadingId === r.id}
                onClick={() => void handleDownload(r)}
                className="btn-primary w-full"
              >
                <Download className="h-4 w-4" />
                {downloadingId === r.id ? 'Generating PDF...' : 'Download PDF Report'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
