import React, { useState } from 'react';
import {
  Lock,
  Upload,
  Download,
  KeyRound,
  Copy,
  Check,
  AlertTriangle,
  FileText,
  ShieldCheck,
  HardDrive,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  encryptFile,
  triggerDownload,
  MAX_CLIENT_FILE_SIZE_BYTES,
  type EncryptResult,
} from '../crypto/sfwCrypto';
import {
  isFileSystemAccessSupported,
  isWritableHandleSupported,
  isHandleRemoveSupported,
  pickLocalFileWithHandle,
  writeBlobToHandleInPlace,
  requestLogicalDeleteOnHandle,
  type FileHandleLike,
} from '../utils/fileSystemAccess';
import { api, extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatBytes, getExtension } from '../utils/format';

export function EncryptPage() {
  const { notify } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileHandle, setFileHandle] = useState<FileHandleLike | null>(null);
  const [encrypting, setEncrypting] = useState(false);
  const [result, setResult] = useState<EncryptResult | null>(null);
  const [keySaved, setKeySaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lastOperationId, setLastOperationId] = useState<number | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [inPlaceConfirm, setInPlaceConfirm] = useState<'overwrite' | 'delete' | null>(null);
  const [inPlaceBusy, setInPlaceBusy] = useState(false);
  const [inPlaceStatus, setInPlaceStatus] = useState('');
  const [error, setError] = useState('');

  const resetForNewFile = (file: File | null, handle: FileHandleLike | null) => {
    setSelectedFile(file);
    setFileHandle(handle);
    setResult(null);
    setKeySaved(false);
    setLastOperationId(null);
    setInPlaceStatus('');
    setError('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    resetForNewFile(file, null);
  };

  const handlePickWithHandle = async () => {
    try {
      const { file, handle } = await pickLocalFileWithHandle();
      resetForNewFile(file, handle);
      notify('info', 'File handle attached', `You can encrypt "${file.name}" in-place after saving your recovery key.`);
    } catch (err) {
      if (err instanceof Error && !err.message.toLowerCase().includes('abort')) {
        notify('warning', 'File picker cancelled or unsupported', err.message);
      }
    }
  };

  const handleEncrypt = async () => {
    if (!selectedFile) return;
    if (selectedFile.size > MAX_CLIENT_FILE_SIZE_BYTES) {
      setError(`File exceeds the ${Math.round(MAX_CLIENT_FILE_SIZE_BYTES / (1024 * 1024))} MB prototype limit.`);
      return;
    }

    setEncrypting(true);
    setError('');
    try {
      const enc = await encryptFile(selectedFile);
      setResult(enc);

      const { data } = await api.post('/operations', {
        operationType: 'ENCRYPT',
        storageScope: 'DOWNLOADED_ENCRYPTED_COPY',
        fileDisplayName: selectedFile.name,
        fileExtension: getExtension(selectedFile.name),
        mimeType: selectedFile.type || 'application/octet-stream',
        fileSizeBytes: selectedFile.size,
        sha256Hash: enc.originalSha256,
        status: 'COMPLETED',
        verificationStatus: 'VERIFIED_AUTH_TAG',
        resultDetails:
          'Client-side AES-256-GCM encryption completed (SFW1 container). Raw key was NOT transmitted to the server.',
        disposableDemo: false,
      });
      setLastOperationId(data.id);
      notify('success', 'Encryption complete', 'Save your recovery key (.sfwkey) before modifying or deleting the original file.');
    } catch (err) {
      const msg = extractApiError(err);
      setError(err instanceof Error && !msg.includes(err.message) ? err.message : msg);
      notify('error', 'Encryption failed', 'No encrypted file was generated.');
    } finally {
      setEncrypting(false);
    }
  };

  const handleCopyKey = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.keyBase64);
    setCopied(true);
    setKeySaved(true);
    setTimeout(() => setCopied(false), 2000);
    notify('info', 'Key copied', 'Store this key securely. It is not saved in localStorage or on the server.');
  };

  const handleExportKeyFile = () => {
    if (!result) return;
    triggerDownload(
      new Blob([result.keyFileContent], { type: 'application/json' }),
      `${result.metadata.originalName}.sfwkey`
    );
    setKeySaved(true);
  };

  const handleConfirmInPlace = async () => {
    if (!fileHandle || !result || !selectedFile || !inPlaceConfirm) return;
    setInPlaceBusy(true);
    try {
      if (inPlaceConfirm === 'overwrite') {
        const writeRes = await writeBlobToHandleInPlace(fileHandle, result.encryptedBlob);
        setInPlaceStatus(writeRes.message);
        if (writeRes.written) {
          notify('warning', 'Original file overwritten in-place', 'Old plaintext blocks on flash media are NOT guaranteed physically erased.');
        } else {
          notify('info', 'Not modified', writeRes.message);
        }
      } else {
        const delRes = await requestLogicalDeleteOnHandle(fileHandle);
        setInPlaceStatus(delRes.message);
        if (delRes.deleted) {
          await api.post('/operations', {
            operationType: 'BROWSER_LOGICAL_DELETE',
            storageScope: 'LOCAL_DEVICE',
            fileDisplayName: selectedFile.name,
            fileExtension: getExtension(selectedFile.name),
            mimeType: selectedFile.type || 'application/octet-stream',
            fileSizeBytes: selectedFile.size,
            sha256Hash: result.originalSha256,
            status: 'COMPLETED',
            verificationStatus: 'LOGICAL_ONLY_NOT_PHYSICALLY_VERIFIED',
            resultDetails: delRes.message,
            disposableDemo: false,
          });
          setFileHandle(null);
          notify('warning', 'Original file logically deleted', 'Physical sanitization is NOT verified.');
        } else {
          notify('info', 'Not deleted', delRes.message);
        }
      }
    } catch (err) {
      notify('error', 'In-place operation failed', err instanceof Error ? err.message : 'Permission denied');
    } finally {
      setInPlaceBusy(false);
      setInPlaceConfirm(null);
    }
  };

  const handleGenerateReport = async () => {
    if (!lastOperationId) return;
    setReportBusy(true);
    try {
      const { data } = await api.post('/reports', { operationId: lastOperationId });
      notify('success', 'Report generated', `Report "${data.title}" is available on the Reports page.`);
    } catch (err) {
      notify('error', 'Report failed', extractApiError(err));
    } finally {
      setReportBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          File Encryption (AES-256-GCM)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Encrypt files inside your browser (`SFW1` format). Download an encrypted copy, or use permission-gated in-place mode to encrypt the same local file directly.
        </p>
      </div>

      <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-cyan-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-900 dark:text-white">Security & Key-Handling Guarantees</p>
          <p>
            Keys are generated using <code className="font-mono">crypto.subtle.generateKey()</code> with a unique random 96-bit IV per file.
            Keys are <strong>never</strong> sent to the server, logged, or stored in <code className="font-mono">localStorage</code>.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Step 1: Select & Encrypt */}
        <div className="card-panel p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Upload className="h-4 w-4 text-cyan-400" /> 1. Select Local File
          </h2>

          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-cyber-border hover:border-cyan-500/60 transition p-7 cursor-pointer text-center bg-slate-50/50 dark:bg-cyber-bg/40">
            <Upload className="h-8 w-8 text-cyan-500 mb-2" />
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {selectedFile ? selectedFile.name : 'Choose a file (download encrypted copy)'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              TXT, PDF, JPG, PNG, DOCX, ZIP & binary files (max {Math.round(MAX_CLIENT_FILE_SIZE_BYTES / (1024 * 1024))} MB)
            </span>
            <input type="file" className="hidden" onChange={handleFileChange} />
          </label>

          {isFileSystemAccessSupported() && (
            <button type="button" onClick={handlePickWithHandle} className="btn-secondary w-full">
              <HardDrive className="h-4 w-4 text-cyan-400" />
              Open Same File for In-Place Operation (Permission-Gated)
            </button>
          )}

          {selectedFile && (
            <div className="rounded-lg border border-slate-200 dark:border-cyber-border bg-slate-50 dark:bg-cyber-bg/60 p-4 text-xs space-y-2">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Filename</span>
                <span className="font-mono text-slate-900 dark:text-slate-100 truncate">{selectedFile.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Mode</span>
                <span className="font-mono text-cyan-500">
                  {fileHandle ? 'In-Place Handle Attached' : 'Standard Read-Only (Download Copy)'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Extension / MIME</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {getExtension(selectedFile.name) || 'none'} · {selectedFile.type || 'application/octet-stream'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Size</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">{formatBytes(selectedFile.size)}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400">
              {error}
            </div>
          )}

          <button
            type="button"
            className="btn-primary w-full py-3"
            disabled={!selectedFile || encrypting}
            onClick={handleEncrypt}
          >
            <Lock className="h-4 w-4" />
            {encrypting ? 'Encrypting in Browser...' : 'Encrypt File with AES-256-GCM'}
          </button>
        </div>

        {/* Step 2: Output, Key Export & Optional In-Place Action */}
        <div className="card-panel p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-400" /> 2. Recovery Key & Output Actions
          </h2>

          {!result ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-cyber-border p-12 text-center text-sm text-slate-500">
              Encrypt a file on the left to generate your <code className="font-mono text-xs">.sfw</code> container and 256-bit recovery key.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Critical Warning:</strong> Save or copy your recovery key BEFORE overwriting or deleting the original file. Losing this key makes recovery mathematically impossible.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Generated 256-bit Key (Base64)
                </label>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={result.keyBase64}
                    className="input-field font-mono text-xs"
                    aria-label="Encryption Key Base64"
                  />
                  <button type="button" onClick={handleCopyKey} className="btn-secondary shrink-0">
                    {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-cyber-border bg-slate-50 dark:bg-cyber-bg/60 p-3 text-[11px] font-mono space-y-1.5 break-all text-slate-600 dark:text-slate-300">
                <div><span className="text-slate-400">Container:</span> {result.encryptedFilename} ({formatBytes(result.encryptedBlob.size)})</div>
                <div><span className="text-slate-400">Original SHA-256:</span> {result.originalSha256}</div>
                <div><span className="text-slate-400">Encrypted SHA-256:</span> {result.encryptedSha256}</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => triggerDownload(result.encryptedBlob, result.encryptedFilename)}
                  className="btn-primary"
                >
                  <Download className="h-4 w-4" /> Download .sfw Copy
                </button>
                <button type="button" onClick={handleExportKeyFile} className="btn-secondary">
                  <KeyRound className="h-4 w-4" /> Export .sfwkey
                </button>
              </div>

              {/* Permission-gated same-file operations */}
              {fileHandle && (
                <div className="rounded-xl border border-slate-200 dark:border-cyber-border p-4 space-y-3 bg-slate-50/70 dark:bg-cyber-bg/50">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Same-File Operations ({fileHandle.name})
                  </p>
                  {!keySaved && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">
                      Copy or export your `.sfwkey` first to unlock in-place file actions.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {isWritableHandleSupported() && (
                      <button
                        type="button"
                        disabled={!keySaved}
                        onClick={() => setInPlaceConfirm('overwrite')}
                        className="btn-secondary text-xs py-2"
                      >
                        <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
                        Encrypt Same File In-Place
                      </button>
                    )}
                    {isHandleRemoveSupported() && (
                      <button
                        type="button"
                        disabled={!keySaved}
                        onClick={() => setInPlaceConfirm('delete')}
                        className="btn-danger text-xs py-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Logical Delete Original
                      </button>
                    )}
                  </div>
                  {inPlaceStatus && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{inPlaceStatus}</p>
                  )}
                </div>
              )}

              {lastOperationId && (
                <button
                  type="button"
                  disabled={reportBusy}
                  onClick={handleGenerateReport}
                  className="btn-secondary w-full"
                >
                  <FileText className="h-4 w-4" />
                  {reportBusy ? 'Generating PDF Report...' : 'Generate Encryption Report'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!inPlaceConfirm}
        title={
          inPlaceConfirm === 'overwrite'
            ? 'Overwrite Original File In-Place?'
            : 'Logical Delete Original File?'
        }
        description={
          inPlaceConfirm === 'overwrite'
            ? `This will replace the contents of "${selectedFile?.name}" directly with the encrypted SFW1 container. You will need your .sfwkey to decrypt it later.`
            : `This will request browser permission to logically delete "${selectedFile?.name}" from your device.`
        }
        warning="Ensure you have saved and verified your .sfwkey recovery key. Modifying or deleting a file in-place does NOT guarantee physical erasure of previous plaintext blocks on SSD, NVMe, USB, or SD flash storage."
        confirmLabel={inPlaceConfirm === 'overwrite' ? 'Overwrite In-Place' : 'Delete Original'}
        loading={inPlaceBusy}
        onConfirm={() => void handleConfirmInPlace()}
        onCancel={() => setInPlaceConfirm(null)}
      />
    </div>
  );
}
