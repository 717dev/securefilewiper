import { useEffect, useState, useCallback } from 'react';
import { Trash2, FlaskConical, Server, AlertTriangle, Plus, FileText } from 'lucide-react';
import { api, extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatBytes, formatDateTime, humanizeLabel, statusBadgeClass } from '../utils/format';
import type { FileOperation, PageResponse } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function SecureDeletePage() {
  const { notify } = useToast();
  const [tempFiles, setTempFiles] = useState<FileOperation[]>([]);
  const [demoFiles, setDemoFiles] = useState<FileOperation[]>([]);
  const [busy, setBusy] = useState(false);
  const [passes, setPasses] = useState(3);
  const [confirmAction, setConfirmAction] = useState<{
    kind: 'temp' | 'demo';
    op: FileOperation;
  } | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [tRes, dRes] = await Promise.all([
        api.get<PageResponse<FileOperation>>('/files?page=0&size=25'),
        api.get<PageResponse<FileOperation>>('/files/disposable-demo?page=0&size=25'),
      ]);
      setTempFiles(tRes.data.items);
      setDemoFiles(dRes.data.items);
    } catch {
      // handled silently
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateDemo = async () => {
    setBusy(true);
    try {
      await api.post('/files/disposable-demo?sizeBytes=32768');
      notify('success', 'Disposable demo file created', 'Safe 32 KB test file placed in isolated storage.');
      await loadAll();
    } catch (err) {
      notify('error', 'Failed', extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setBusy(true);
    try {
      if (confirmAction.kind === 'temp') {
        const { data } = await api.delete<FileOperation>(`/files/${confirmAction.op.id}`);
        notify('success', 'Temp cleanup completed', data.resultDetails || 'Removed from isolated server directory.');
      } else {
        const { data } = await api.post<FileOperation>(
          `/files/${confirmAction.op.id}/overwrite-demo?passes=${passes}`
        );
        notify(
          'warning',
          'Logical overwrite demo completed',
          `Completed ${passes} pass(es). NOT proof of physical media sanitization.`
        );
        void data;
      }
      await loadAll();
    } catch (err) {
      notify('error', 'Operation failed', extractApiError(err));
    } finally {
      setBusy(false);
      setConfirmAction(null);
    }
  };

  const handleGenerateReport = async (operationId: number) => {
    try {
      await api.post('/reports', { operationId });
      notify('success', 'Report created', 'Downloadable PDF added to Reports.');
    } catch (err) {
      notify('error', 'Report failed', extractApiError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Secure Delete & Cleanup</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Separates controlled server temporary cleanup, disposable test-file logical overwrite demos, and real media sanitization guidance.
        </p>
      </div>

      {/* Honest Warning */}
      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="space-y-1 leading-relaxed">
          <p className="font-bold">Important Honesty Policy — No Fake &quot;Permanently Erased&quot; Claims</p>
          <p>
            Neither server-side `Files.deleteIfExists()` nor logical multi-pass overwriting guarantees permanent
            physical erasure on modern SSDs, NVMe drives, cloud volumes, USB flash drives, or SD cards.
            All operations use honest labels: <strong>Completed</strong>, <strong>Partially Completed</strong>,{' '}
            <strong>Not Verified</strong>, <strong>Unsupported</strong>, or <strong>Failed</strong>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* A. Server Temp File Cleanup */}
        <div className="card-panel overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-cyber-border flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Server className="h-4 w-4 text-cyan-400" /> A. Server Temp File Cleanup
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Isolated UUID-keyed uploads only. Ownership verified.</p>
            </div>
            <span className="badge bg-cyan-500/15 text-cyan-500">{tempFiles.length} active</span>
          </div>
          {tempFiles.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No active temporary uploads. Upload a file via File Manager to test controlled server cleanup.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-cyber-border">
              {tempFiles.map((op) => (
                <li key={op.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{op.fileDisplayName}</p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {formatBytes(op.fileSizeBytes)} · {formatDateTime(op.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleGenerateReport(op.id)}
                      className="btn-secondary p-2"
                      title="Generate Report"
                    >
                      <FileText className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ kind: 'temp', op })}
                      className="btn-danger text-xs py-1.5 px-3"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Clean Up
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* B. Disposable Test-File Overwrite Demonstration */}
        <div className="card-panel overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-cyber-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-amber-400" /> B. Disposable Overwrite Demo
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Demonstrates logical overwrite on synthetic test files ONLY.
              </p>
            </div>
            <button type="button" onClick={handleCreateDemo} disabled={busy} className="btn-primary text-xs py-2 px-3">
              <Plus className="h-3.5 w-3.5" /> Create 32 KB Test File
            </button>
          </div>

          <div className="px-5 py-3 bg-slate-50 dark:bg-cyber-bg/50 border-b border-slate-200 dark:border-cyber-border flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-400">Logical Overwrite Passes (Demo):</span>
            <select
              value={passes}
              onChange={(e) => setPasses(Number(e.target.value))}
              className="rounded-md border border-slate-300 dark:border-cyber-border bg-white dark:bg-cyber-surface px-2 py-1 text-xs"
            >
              <option value={1}>1 Pass (0x00)</option>
              <option value={2}>2 Passes (0x00, 0xFF)</option>
              <option value={3}>3 Passes (0x00, 0xFF, CSPRNG)</option>
            </select>
          </div>

          {demoFiles.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Create a synthetic disposable test file above to safely run the logical overwrite demonstration.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-cyber-border">
              {demoFiles.map((op) => (
                <li key={op.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{op.fileDisplayName}</p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {formatBytes(op.fileSizeBytes)} · <span className={`badge ${statusBadgeClass(op.status)}`}>{humanizeLabel(op.status)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ kind: 'demo', op })}
                    className="btn-danger text-xs py-1.5 px-3 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Run Demo ({passes}x)
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmAction}
        title={
          confirmAction?.kind === 'demo'
            ? 'Run Logical Overwrite Demonstration?'
            : 'Clean Up Server Temporary File?'
        }
        description={
          confirmAction?.kind === 'demo'
            ? `This will overwrite the synthetic disposable file "${confirmAction.op.fileDisplayName}" (${passes} pass(es)) and unlink it from isolated server storage.`
            : `This will remove "${confirmAction?.op.fileDisplayName}" from isolated server temporary storage.`
        }
        warning="This operation performs logical file removal/overwrite only. Physical sanitization of the underlying server storage medium is NOT verified."
        confirmLabel={confirmAction?.kind === 'demo' ? 'Run Logical Demo' : 'Confirm Cleanup'}
        loading={busy}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
