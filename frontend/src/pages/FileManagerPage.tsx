import React, { useState, useCallback, useEffect } from 'react';
import {
  FolderOpen,
  Upload,
  Hash,
  Search,
  HardDrive,
  Server,
  ShieldCheck,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import { sha256Hex } from '../crypto/sfwCrypto';
import { api, extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatBytes, formatDateTime, getExtension, statusBadgeClass, humanizeLabel } from '../utils/format';
import {
  isFileSystemAccessSupported,
  isHandleRemoveSupported,
  pickLocalFileWithHandle,
  requestLogicalDeleteOnHandle,
} from '../utils/fileSystemAccess';
import type { FileOperation, PageResponse } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface LocalInspectedFile {
  id: string;
  file: File;
  sha256: string;
  scope: 'LOCAL_DEVICE';
  handle?: Awaited<ReturnType<typeof pickLocalFileWithHandle>>['handle'];
}

export function FileManagerPage() {
  const { notify } = useToast();
  const [localFiles, setLocalFiles] = useState<LocalInspectedFile[]>([]);
  const [serverFiles, setServerFiles] = useState<FileOperation[]>([]);
  const [search, setSearch] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LocalInspectedFile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadServerTemp = useCallback(async () => {
    try {
      const { data } = await api.get<PageResponse<FileOperation>>('/files?page=0&size=50');
      setServerFiles(data.items);
    } catch {
      // Ignore if unauthenticated transiently
    }
  }, []);

  useEffect(() => {
    void loadServerTemp();
  }, [loadServerTemp]);

  const inspectFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files);
    const added: LocalInspectedFile[] = [];
    for (const file of arr) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const hash = await sha256Hex(bytes);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          sha256: hash,
          scope: 'LOCAL_DEVICE',
        });
      } catch {
        notify('error', 'Hash failed', `Could not read ${file.name}`);
      }
    }
    if (added.length > 0) {
      setLocalFiles((prev) => [...added, ...prev]);
      notify('success', 'Files inspected locally', `Calculated SHA-256 for ${added.length} local file(s).`);
    }
  };

  const handlePickWithFsa = async () => {
    try {
      const { file, handle } = await pickLocalFileWithHandle();
      const bytes = new Uint8Array(await file.arrayBuffer());
      const hash = await sha256Hex(bytes);
      setLocalFiles((prev) => [
        { id: `${Date.now()}`, file, sha256: hash, scope: 'LOCAL_DEVICE', handle },
        ...prev,
      ]);
      notify('info', 'File handle acquired', `Permission-gated handle opened for ${file.name}.`);
    } catch (err) {
      notify('warning', 'File System Access unavailable', err instanceof Error ? err.message : 'Cancelled');
    }
  };

  const handleUploadTemp = async (item: LocalInspectedFile) => {
    setUploadingId(item.id);
    try {
      const fd = new FormData();
      fd.append('file', item.file);
      await api.post('/files/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify(
        'success',
        'Uploaded to isolated temp storage',
        'Server copy stored with UUID reference. Your original local file was NOT modified.'
      );
      await loadServerTemp();
    } catch (err) {
      notify('error', 'Upload failed', extractApiError(err));
    } finally {
      setUploadingId(null);
    }
  };

  const handleConfirmLogicalDelete = async () => {
    if (!deleteTarget?.handle) return;
    setDeleting(true);
    try {
      const res = await requestLogicalDeleteOnHandle(deleteTarget.handle);
      if (res.deleted) {
        setLocalFiles((prev) => prev.filter((f) => f.id !== deleteTarget.id));
        await api.post('/operations', {
          operationType: 'BROWSER_LOGICAL_DELETE',
          storageScope: 'LOCAL_DEVICE',
          fileDisplayName: deleteTarget.file.name,
          fileExtension: getExtension(deleteTarget.file.name),
          mimeType: deleteTarget.file.type || 'application/octet-stream',
          fileSizeBytes: deleteTarget.file.size,
          sha256Hash: deleteTarget.sha256,
          status: 'COMPLETED',
          verificationStatus: 'LOGICAL_ONLY_NOT_PHYSICALLY_VERIFIED',
          resultDetails: res.message,
          disposableDemo: false,
        });
        notify('warning', 'Logical deletion completed', 'Physical media sanitization is NOT verified.');
      } else {
        notify('info', 'Not deleted', res.message);
      }
    } catch (err) {
      notify('error', 'Deletion failed', err instanceof Error ? err.message : 'Permission denied');
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const filteredLocal = localFiles.filter((f) =>
    f.file.name.toLowerCase().includes(search.toLowerCase())
  );
  const filteredServer = serverFiles.filter((f) =>
    f.fileDisplayName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">File Manager</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Clearly distinguishes between <strong>Local Device Files</strong>, <strong>Server Temporary Storage</strong>, and <strong>Downloaded Encrypted Copies</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter filenames..."
              className="input-field pl-9 w-56"
            />
          </div>
        </div>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void inspectFiles(e.dataTransfer.files);
        }}
        className={`card-panel border-2 border-dashed p-8 text-center transition ${
          dragging ? 'border-cyan-500 bg-cyan-500/10' : 'border-slate-300 dark:border-cyber-border'
        }`}
      >
        <FolderOpen className="h-8 w-8 text-cyan-500 mx-auto mb-2" />
        <p className="text-sm font-semibold text-slate-900 dark:text-white">
          Drag & drop local files here to inspect metadata & compute SHA-256
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Files inspected here stay on your local device unless you explicitly click &quot;Upload Temp Copy&quot;.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <label className="btn-primary cursor-pointer">
            <Upload className="h-4 w-4" /> Select Files
            <input
              type="file"
              multiple
              className="hidden"
              onChange={(e) => e.target.files && void inspectFiles(e.target.files)}
            />
          </label>
          {isFileSystemAccessSupported() && (
            <button type="button" onClick={handlePickWithFsa} className="btn-secondary">
              <HardDrive className="h-4 w-4" /> Open via File System Access API
            </button>
          )}
        </div>
        <p className="mt-3 text-[11px] text-slate-500">
          Browser Support: File System Access API{' '}
          <strong className={isFileSystemAccessSupported() ? 'text-emerald-500' : 'text-amber-500'}>
            {isFileSystemAccessSupported() ? 'Supported' : 'Unsupported (using standard fallback)'}
          </strong>{' '}
          · Handle Logical Delete:{' '}
          <strong className={isHandleRemoveSupported() ? 'text-emerald-500' : 'text-amber-500'}>
            {isHandleRemoveSupported() ? 'Available with Permission' : 'Not Supported by Browser'}
          </strong>
        </p>
      </div>

      {/* Section A: Local Device Files */}
      <div className="card-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-cyber-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-cyan-400" /> A. Local Device Files (Client-Only)
          </h2>
          <span className="badge bg-cyan-500/15 text-cyan-500">{filteredLocal.length} item(s)</span>
        </div>
        {filteredLocal.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No local files selected yet. Files you select remain inside your browser session only.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-cyber-bg/60 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">File</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">SHA-256 Digest</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-cyber-border">
                {filteredLocal.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900 dark:text-white">{item.file.name}</p>
                      <p className="text-[11px] text-slate-500">{item.file.type || 'application/octet-stream'}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{formatBytes(item.file.size)}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500 max-w-[220px] truncate" title={item.sha256}>
                      <Hash className="inline h-3 w-3 mr-1 text-cyan-500" />
                      {item.sha256.slice(0, 20)}…
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleUploadTemp(item)}
                        disabled={uploadingId === item.id}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        <Server className="h-3.5 w-3.5" />
                        {uploadingId === item.id ? 'Uploading...' : 'Upload Temp Copy'}
                      </button>
                      {item.handle && isHandleRemoveSupported() && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="btn-danger text-xs py-1.5 px-3"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Logical Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section B: Server Temporary Storage */}
      <div className="card-panel overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-cyber-border flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Server className="h-4 w-4 text-amber-400" /> B. Server Temporary Storage (Isolated UUID Copies)
          </h2>
          <span className="badge bg-amber-500/15 text-amber-500">{filteredServer.length} active</span>
        </div>
        {filteredServer.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No active temporary files stored on the server.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-cyber-bg/60 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Display Name</th>
                  <th className="px-4 py-3">Storage Ref</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Uploaded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-cyber-border">
                {filteredServer.map((op) => (
                  <tr key={op.id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{op.fileDisplayName}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500">{op.storageReferenceId?.slice(0, 18)}…</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{formatBytes(op.fileSizeBytes)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${statusBadgeClass(op.status)}`}>{humanizeLabel(op.status)}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(op.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section C note */}
      <div className="rounded-xl border border-slate-200 dark:border-cyber-border bg-white/60 dark:bg-cyber-surface/60 p-4 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
        <span>
          <strong>C. Downloaded Encrypted Copies:</strong> Generated `.sfw` files are saved directly to your browser Downloads folder and are never automatically uploaded or tracked on the server beyond optional metadata audit entries.
        </span>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Confirm Browser Logical Deletion"
        description={`Request permission to logically delete "${deleteTarget?.file.name}" from your local device?`}
        warning="Make sure you have saved and verified your encrypted (.sfw) backup AND recovery key first. Browser-level deletion does NOT guarantee physical sanitization of SSD, NVMe, USB, or SD flash blocks."
        confirmLabel="Request Logical Delete"
        loading={deleting}
        onConfirm={() => void handleConfirmLogicalDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
