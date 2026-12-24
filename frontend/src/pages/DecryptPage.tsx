import React, { useState } from 'react';
import {
  Unlock,
  Upload,
  Download,
  KeyRound,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import {
  decryptFile,
  inspectEncryptedContainer,
  triggerDownload,
  type DecryptResult,
  type SfwMetadata,
} from '../crypto/sfwCrypto';
import {
  isFileSystemAccessSupported,
  isWritableHandleSupported,
  pickLocalFileWithHandle,
  writeBlobToHandleInPlace,
  type FileHandleLike,
} from '../utils/fileSystemAccess';
import { api, extractApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatBytes, getExtension } from '../utils/format';

export function DecryptPage() {
  const { notify } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileHandle, setFileHandle] = useState<FileHandleLike | null>(null);
  const [parsedMeta, setParsedMeta] = useState<SfwMetadata | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [decrypting, setDecrypting] = useState(false);
  const [result, setResult] = useState<DecryptResult | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreMessage, setRestoreMessage] = useState('');
  const [error, setError] = useState('');

  const inspectFile = async (file: File | null, handle: FileHandleLike | null) => {
    setSelectedFile(file);
    setFileHandle(handle);
    setResult(null);
    setParsedMeta(null);
    setRestoreMessage('');
    setError('');
    if (!file) return;

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const inspected = inspectEncryptedContainer(bytes);
      setParsedMeta(inspected.metadata);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid encrypted file format.');
    }
  };

  const handleEncryptedFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    await inspectFile(e.target.files?.[0] || null, null);
  };

  const handlePickWithHandle = async () => {
    try {
      const { file, handle } = await pickLocalFileWithHandle();
      await inspectFile(file, handle);
    } catch (err) {
      if (err instanceof Error && !err.message.toLowerCase().includes('abort')) {
        notify('warning', 'File picker cancelled', err.message);
      }
    }
  };

  const handleKeyFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setKeyInput(text.trim());
    notify('info', 'Key file loaded', 'Click Decrypt File to verify and recover contents.');
  };

  const handleDecrypt = async () => {
    if (!selectedFile || !keyInput.trim()) return;
    setDecrypting(true);
    setError('');
    setResult(null);

    try {
      const dec = await decryptFile(selectedFile, keyInput);
      setResult(dec);
      setKeyInput('');

      await api.post('/operations', {
        operationType: 'DECRYPT',
        storageScope: 'LOCAL_DEVICE',
        fileDisplayName: dec.metadata.originalName,
        fileExtension: getExtension(dec.metadata.originalName),
        mimeType: dec.metadata.mimeType,
        fileSizeBytes: dec.decryptedBlob.size,
        sha256Hash: dec.decryptedSha256,
        status: 'COMPLETED',
        verificationStatus: 'VERIFIED_AUTH_TAG',
        resultDetails: 'AES-256-GCM decryption succeeded and 128-bit authentication tag verified.',
        disposableDemo: false,
      });
      notify('success', 'Decryption verified', 'GCM authentication tag passed. Ready to download or restore in-place.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : extractApiError(err);
      setError(msg);
      try {
        await api.post('/operations', {
          operationType: 'DECRYPT',
          storageScope: 'LOCAL_DEVICE',
          fileDisplayName: selectedFile.name,
          fileExtension: getExtension(selectedFile.name),
          mimeType: 'application/octet-stream',
          fileSizeBytes: selectedFile.size,
          status: 'FAILED',
          verificationStatus: 'FAILED_VERIFICATION',
          errorCategory: 'AUTH_TAG_OR_KEY_INVALID',
          resultDetails: 'Decryption rejected due to invalid key, modified ciphertext, or invalid format.',
          disposableDemo: false,
        });
      } catch {
        // Ignore logging error
      }
      notify('error', 'Decryption rejected', 'Invalid key or tampered ciphertext.');
    } finally {
      setDecrypting(false);
    }
  };

  const handleRestoreInPlace = async () => {
    if (!fileHandle || !result) return;
    setRestoring(true);
    try {
      const res = await writeBlobToHandleInPlace(fileHandle, result.decryptedBlob);
      setRestoreMessage(res.message);
      if (res.written) {
        notify('success', 'Restored in-place', `Decrypted bytes written back to ${fileHandle.name}.`);
      } else {
        notify('info', 'Not modified', res.message);
      }
    } catch (err) {
      notify('error', 'In-place restore failed', err instanceof Error ? err.message : 'Permission denied');
    } finally {
      setRestoring(false);
      setConfirmRestore(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          File Decryption & Integrity Verification
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Select an encrypted <code className="font-mono">.sfw</code> file (or an in-place encrypted file) and provide your matching 256-bit key.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-panel p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Upload className="h-4 w-4 text-cyan-400" /> 1. Select Encrypted File
          </h2>

          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-cyber-border hover:border-cyan-500/60 transition p-6 cursor-pointer text-center bg-slate-50/50 dark:bg-cyber-bg/40">
            <Upload className="h-7 w-7 text-cyan-500 mb-2" />
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {selectedFile ? selectedFile.name : 'Choose a .sfw encrypted file'}
            </span>
            <input type="file" className="hidden" onChange={handleEncryptedFileChange} />
          </label>

          {isFileSystemAccessSupported() && (
            <button type="button" onClick={handlePickWithHandle} className="btn-secondary w-full">
              <HardDrive className="h-4 w-4 text-cyan-400" />
              Open Same File for In-Place Restore (Permission-Gated)
            </button>
          )}

          {parsedMeta && (
            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-500">
                <ShieldCheck className="h-4 w-4" /> Valid SFW1 Header Detected
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Original Name</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">{parsedMeta.originalName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Original Size</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">{formatBytes(parsedMeta.originalSize)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Algorithm</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">{parsedMeta.algorithm}</span>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="keyInput" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                2. Provide Recovery Key (Base64 or .sfwkey JSON)
              </label>
              <label className="text-xs font-semibold text-cyan-500 hover:text-cyan-400 cursor-pointer flex items-center gap-1">
                <KeyRound className="h-3.5 w-3.5" /> Load .sfwkey
                <input type="file" accept=".sfwkey,.json,.txt" className="hidden" onChange={handleKeyFileUpload} />
              </label>
            </div>
            <textarea
              id="keyInput"
              rows={3}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              className="input-field font-mono text-xs"
              placeholder="Paste Base64 256-bit key or contents of .sfwkey file..."
            />
          </div>

          <button
            type="button"
            className="btn-primary w-full py-3"
            disabled={!selectedFile || !parsedMeta || !keyInput.trim() || decrypting}
            onClick={handleDecrypt}
          >
            <Unlock className="h-4 w-4" />
            {decrypting ? 'Verifying & Decrypting...' : 'Decrypt File'}
          </button>
        </div>

        <div className="card-panel p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">3. Verification Result</h2>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-300 flex items-start gap-3">
              <XCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-rose-400">Decryption Failed</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-200">{error}</p>
                <p className="mt-2 text-[11px] text-rose-600 dark:text-rose-300/80">
                  No unverified or fake output was generated.
                </p>
              </div>
            </div>
          )}

          {result ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Authentication Tag Verified
                  </p>
                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                    The file was decrypted accurately and its 128-bit GCM authentication tag confirms neither the
                    ciphertext nor header metadata was tampered with.
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-cyber-border bg-slate-50 dark:bg-cyber-bg/60 p-3.5 text-xs font-mono space-y-1.5 break-all">
                <div><span className="text-slate-400">Restored Name:</span> {result.metadata.originalName}</div>
                <div><span className="text-slate-400">Size:</span> {formatBytes(result.decryptedBlob.size)}</div>
                <div><span className="text-slate-400">SHA-256:</span> {result.decryptedSha256}</div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => triggerDownload(result.decryptedBlob, result.metadata.originalName)}
                  className="btn-primary w-full py-3"
                >
                  <Download className="h-4 w-4" /> Download Decrypted File
                </button>

                {fileHandle && isWritableHandleSupported() && (
                  <button
                    type="button"
                    onClick={() => setConfirmRestore(true)}
                    className="btn-secondary w-full py-2.5"
                  >
                    <RefreshCw className="h-4 w-4 text-cyan-400" />
                    Restore Decrypted Bytes In-Place ({fileHandle.name})
                  </button>
                )}
              </div>

              {restoreMessage && (
                <p className="text-xs text-slate-500 leading-relaxed">{restoreMessage}</p>
              )}
            </div>
          ) : (
            !error && (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-cyber-border p-12 text-center text-sm text-slate-500">
                Verification status and download link will appear here after decryption succeeds.
              </div>
            )
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmRestore}
        title="Restore Decrypted File In-Place?"
        description={`This will overwrite "${fileHandle?.name}" directly with the verified decrypted bytes.`}
        warning="Keep your .sfw / .sfwkey backup until you confirm the restored file opens properly."
        confirmLabel="Restore In-Place"
        destructive={false}
        loading={restoring}
        onConfirm={() => void handleRestoreInPlace()}
        onCancel={() => setConfirmRestore(false)}
      />
    </div>
  );
}
