import { useEffect, useState, useCallback } from 'react';
import { History, Search, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatBytes, formatDateTime, humanizeLabel, statusBadgeClass } from '../utils/format';
import type { AuditLogEntry, FileOperation, PageResponse } from '../types';

export function HistoryPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'operations' | 'audit'>('operations');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(0);
  const [opsPage, setOpsPage] = useState<PageResponse<FileOperation> | null>(null);
  const [auditPage, setAuditPage] = useState<PageResponse<AuditLogEntry> | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), size: '12' });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (typeFilter) params.set('type', typeFilter);

      if (tab === 'operations') {
        const { data } = await api.get<PageResponse<FileOperation>>(`/operations?${params.toString()}`);
        setOpsPage(data);
      } else {
        const { data } = await api.get<PageResponse<AuditLogEntry>>(`/audit-logs?${params.toString()}`);
        setAuditPage(data);
      }
    } catch (err) {
      notify('error', 'Failed to load history', extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [tab, page, search, statusFilter, typeFilter, notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreateReport = async (operationId: number) => {
    try {
      await api.post('/reports', { operationId });
      notify('success', 'Report created', 'Download it from the Reports page.');
    } catch (err) {
      notify('error', 'Failed', extractApiError(err));
    }
  };

  const activePage = tab === 'operations' ? opsPage : auditPage;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <History className="h-6 w-6 text-cyan-400" /> Operation History & Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Stored in MySQL without raw keys, passwords, or file contents. Ordinary application logs are not described as tamper-proof hardware records.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-cyber-border p-1 bg-white dark:bg-cyber-surface">
          <button
            type="button"
            onClick={() => {
              setTab('operations');
              setPage(0);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'operations' ? 'bg-cyan-500/20 text-cyan-500' : 'text-slate-500'
            }`}
          >
            Operations
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('audit');
              setPage(0);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'audit' ? 'bg-cyan-500/20 text-cyan-500' : 'text-slate-500'
            }`}
          >
            Audit Logs
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card-panel p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            placeholder="Search filename or UUID..."
            className="input-field pl-9"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(0);
          }}
          className="input-field w-48"
        >
          <option value="">All Operation Types</option>
          <option value="ENCRYPT">Encrypt</option>
          <option value="DECRYPT">Decrypt</option>
          <option value="UPLOAD_TEMP">Upload Temp</option>
          <option value="SERVER_TEMP_CLEANUP">Server Temp Cleanup</option>
          <option value="BROWSER_LOGICAL_DELETE">Browser Logical Delete</option>
          <option value="DISPOSABLE_OVERWRITE_DEMO">Disposable Overwrite Demo</option>
          <option value="REPORT_GENERATED">Report Generated</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
          }}
          className="input-field w-44"
        >
          <option value="">All Statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="FAILED">Failed</option>
          <option value="PARTIALLY_COMPLETED">Partially Completed</option>
          <option value="NOT_VERIFIED">Not Verified</option>
          <option value="UNSUPPORTED">Unsupported</option>
        </select>
      </div>

      {/* Table */}
      <div className="card-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-cyber-bg/60 uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Timestamp</th>
                {tab === 'operations' && <th className="px-4 py-3 text-right">Report</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-cyber-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    Loading records...
                  </td>
                </tr>
              ) : tab === 'operations' ? (
                opsPage && opsPage.items.length > 0 ? (
                  opsPage.items.map((op) => (
                    <tr key={op.id} className="hover:bg-slate-50 dark:hover:bg-cyber-elevated/40">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white max-w-[180px] truncate">
                        {op.fileDisplayName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{humanizeLabel(op.operationType)}</td>
                      <td className="px-4 py-3 font-mono whitespace-nowrap">{formatBytes(op.fileSizeBytes)}</td>
                      <td className="px-4 py-3">
                        <span className={`badge ${statusBadgeClass(op.status)}`}>{humanizeLabel(op.status)}</span>
                      </td>
                      <td className="px-4 py-3 max-w-[260px] truncate text-slate-500" title={op.resultDetails || ''}>
                        {op.resultDetails || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDateTime(op.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleCreateReport(op.id)}
                          className="btn-secondary py-1 px-2.5 text-[11px]"
                        >
                          <FileText className="h-3.5 w-3.5" /> PDF
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      No operations match your filters.
                    </td>
                  </tr>
                )
              ) : auditPage && auditPage.items.length > 0 ? (
                auditPage.items.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-cyber-elevated/40">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white max-w-[180px] truncate">
                      {a.fileDisplayName || '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{humanizeLabel(a.operationType)}</td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">{formatBytes(a.fileSizeBytes)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${statusBadgeClass(a.status)}`}>{humanizeLabel(a.status)}</span>
                    </td>
                    <td className="px-4 py-3 max-w-[300px] truncate text-slate-500" title={a.resultDetails || ''}>
                      {a.resultDetails || '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500">{formatDateTime(a.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No audit records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {activePage && activePage.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 dark:border-cyber-border flex items-center justify-between text-xs text-slate-500">
            <span>
              Page {activePage.page + 1} of {activePage.totalPages} ({activePage.totalElements} total)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-secondary py-1 px-2.5"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="btn-secondary py-1 px-2.5"
                disabled={page + 1 >= activePage.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
