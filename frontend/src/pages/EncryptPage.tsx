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
} from 'lucide-react';
import {
  encryptFile,
  triggerDownload,
  MAX_CLIENT_FILE_SIZE_BYTES,
  type EncryptResult,
} from '../crypto/sfwCrypto';
import { api, extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatBytes, getExtension } from '../utils/format';

export function EncryptPage() {
  const { notify } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [encrypting, setEncrypting] = useState(false);
  const [result, setResult] = useState<EncryptResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastOperationId, setLastOperationId] = useState<number | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    setResult(null);
    setLastOperationId(null);
    setError('');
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

      // Persist metadata ONLY (NEVER send raw encryption key or file contents to backend)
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
      notify('success', 'Encryption complete', 'Download both the .sfw encrypted file and your recovery key.');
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
    setTimeout(() => setCopied(false), 2000);
    notify('info', 'Key copied', 'Store this key securely. It is not saved in localStorage or on the server.');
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
          Files are encrypted entirely inside your browser using the Web Crypto API (`SFW1` format). Raw encryption keys never leave your device.
        </p>
      </div>

      <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-cyan-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-slate-900 dark:text-white">Security & Key-Handling Guarantees</p>
          <p>
            Keys are generated using <code className="font-mono">crypto.subtle.generateKey()</code> with a unique random 96-bit IV per file.
            Keys are <strong>never</strong> sent to the server, logged, or stored in <code className="font-mono">localStorage</code>.
            Note: JavaScript cannot guarantee secure physical memory zeroization of transient buffers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Step 1: Select & Encrypt */}
        <div className="card-panel p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Upload className="h-4 w-4 text-cyan-400" /> 1. Select Local File
          </h2>

          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-cyber-border hover:border-cyan-500/60 transition p-8 cursor-pointer text-center bg-slate-50/50 dark:bg-cyber-bg/40">
            <Upload className="h-8 w-8 text-cyan-500 mb-2" />
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {selectedFile ? selectedFile.name : 'Choose a file to encrypt'}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              Supports TXT, PDF, JPG, PNG, DOCX, ZIP & binary files (max {Math.round(MAX_CLIENT_FILE_SIZE_BYTES / (1024 * 1024))} MB)
            </span>
            <input type="file" className="hidden" onChange={handleFileChange} />
          </label>

          {selectedFile && (
            <div className="rounded-lg border border-slate-200 dark:border-cyber-border bg-slate-50 dark:bg-cyber-bg/60 p-4 text-xs space-y-2">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Filename</span>
                <span className="font-mono text-slate-900 dark:text-slate-100 truncate">{selectedFile.name}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Extension</span>
                <span className="font-mono text-slate-900 dark:text-slate-100 uppercase">
                  {getExtension(selectedFile.name) || 'none'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">MIME Type</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {selectedFile.type || 'application/octet-stream'}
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

        {/* Step 2: Output & Key Export */}
        <div className="card-panel p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-400" /> 2. Download Encrypted File & Recovery Key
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
                  <strong>Critical Warning:</strong> Save your recovery key immediately. Losing this key makes
                  decryption mathematically impossible — SecureFileWiper has no copy of your key.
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
                  <Download className="h-4 w-4" /> Download .sfw File
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      new Blob([result.keyFileContent], { type: 'application/json' }),
                      `${result.metadata.originalName}.sfwkey`
                    )
                  }
                  className="btn-secondary"
                >
                  <KeyRound className="h-4 w-4" /> Export .sfwkey
                </button>
              </div>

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
    </div>
  );
}
