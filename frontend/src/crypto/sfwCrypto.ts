/**
 * SecureFileWiper Browser-Side Cryptography Module (Web Crypto API)
 *
 * Documented Encrypted File Format: SFW1 (v1)
 * --------------------------------------------------------------------------
 * Offset   Size       Field
 * 0        4 bytes    Magic header ASCII: "SFW1" (0x53 0x46 0x57 0x31)
 * 4        1 byte     Format version: 0x01
 * 5        1 byte     Algorithm ID: 0x01 (AES-256-GCM)
 * 6        12 bytes   Unique random 96-bit IV (crypto.getRandomValues)
 * 18       4 bytes    Header metadata JSON byte length (uint32 big-endian)
 * 22       N bytes    UTF-8 JSON metadata (originalName, mimeType, originalSize, createdAt, alg)
 * 22+N     M bytes    AES-256-GCM ciphertext + 16-byte authentication tag (AAD = bytes[0..22+N])
 * --------------------------------------------------------------------------
 *
 * Security Guarantees & Honest Limitations:
 * - Keys are generated exclusively via crypto.subtle.generateKey (CSPRNG).
 * - Never uses Math.random().
 * - Raw encryption keys are NEVER sent to the backend or stored in localStorage.
 * - Uses unique 96-bit random IV per encryption operation.
 * - Authenticates the header + metadata as Additional Authenticated Data (AAD)
 *   so tampering with filename/metadata/header causes decryption to fail.
 * - JavaScript cannot guarantee secure physical memory zeroization of transient buffers.
 */

export const SFW_MAGIC = new Uint8Array([0x53, 0x46, 0x57, 0x31]); // "SFW1"
export const SFW_VERSION = 0x01;
export const SFW_ALG_AES_256_GCM = 0x01;
export const IV_LENGTH_BYTES = 12;
export const MAX_CLIENT_FILE_SIZE_BYTES =
  Number(import.meta.env.VITE_MAX_FILE_SIZE_MB || 25) * 1024 * 1024;

export interface SfwMetadata {
  originalName: string;
  mimeType: string;
  originalSize: number;
  createdAt: string;
  algorithm: 'AES-256-GCM';
  ivBits: 96;
  tagBits: 128;
}

export interface EncryptResult {
  encryptedBlob: Blob;
  encryptedFilename: string;
  keyBase64: string;
  keyFileContent: string;
  metadata: SfwMetadata;
  originalSha256: string;
  encryptedSha256: string;
}

export interface DecryptResult {
  decryptedBlob: Blob;
  metadata: SfwMetadata;
  decryptedSha256: string;
}

export function ensureWebCrypto(): SubtleCrypto {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser context. Use HTTPS or localhost.');
  }
  return globalThis.crypto.subtle;
}

export async function sha256Hex(buffer: ArrayBuffer | Uint8Array): Promise<string> {
  const subtle = ensureWebCrypto();
  const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const digest = await subtle.digest('SHA-256', data as BufferSource);
  return bytesToHex(new Uint8Array(digest));
}

export async function generateAes256Key(): Promise<CryptoKey> {
  const subtle = ensureWebCrypto();
  return subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function exportKeyBase64(key: CryptoKey): Promise<string> {
  const subtle = ensureWebCrypto();
  const raw = new Uint8Array(await subtle.exportKey('raw', key));
  const b64 = bytesToBase64(raw);
  raw.fill(0); // Best-effort clear (not guaranteed secure zeroization in JS)
  return b64;
}

export async function importKeyBase64(keyBase64: string): Promise<CryptoKey> {
  const subtle = ensureWebCrypto();
  const cleaned = extractRawKeyBase64(keyBase64);
  let raw: Uint8Array;
  try {
    raw = base64ToBytes(cleaned);
  } catch {
    throw new Error('Invalid key format. Provide the Base64 256-bit key or a valid .sfwkey file.');
  }
  if (raw.byteLength !== 32) {
    raw.fill(0);
    throw new Error(`Invalid key length (${raw.byteLength * 8} bits). AES-256 requires a 256-bit (32-byte) key.`);
  }
  try {
    return await subtle.importKey('raw', raw as BufferSource, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  } finally {
    raw.fill(0);
  }
}

export function extractRawKeyBase64(input: string): string {
  const trimmed = input.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { keyBase64?: string };
      if (typeof parsed.keyBase64 === 'string' && parsed.keyBase64.trim()) {
        return parsed.keyBase64.trim();
      }
    } catch {
      // fall through to treat as raw base64
    }
  }
  return trimmed.replace(/\s+/g, '');
}

export async function encryptBytes(
  plaintext: Uint8Array,
  originalName: string,
  mimeType: string
): Promise<EncryptResult> {
  const subtle = ensureWebCrypto();
  if (plaintext.byteLength > MAX_CLIENT_FILE_SIZE_BYTES) {
    throw new Error(
      `File exceeds client-side limit of ${Math.round(MAX_CLIENT_FILE_SIZE_BYTES / (1024 * 1024))} MB.`
    );
  }

  const originalSha256 = await sha256Hex(plaintext);
  const key = await generateAes256Key();
  const keyBase64 = await exportKeyBase64(key);

  const iv = new Uint8Array(IV_LENGTH_BYTES);
  globalThis.crypto.getRandomValues(iv);

  const metadata: SfwMetadata = {
    originalName: originalName || 'file',
    mimeType: mimeType || 'application/octet-stream',
    originalSize: plaintext.byteLength,
    createdAt: new Date().toISOString(),
    algorithm: 'AES-256-GCM',
    ivBits: 96,
    tagBits: 128,
  };

  const encoder = new TextEncoder();
  const metaBytes = encoder.encode(JSON.stringify(metadata));

  // Build header + metadata (used as AAD)
  const headerLength = 4 + 1 + 1 + IV_LENGTH_BYTES + 4 + metaBytes.byteLength;
  const header = new Uint8Array(headerLength);
  header.set(SFW_MAGIC, 0);
  header[4] = SFW_VERSION;
  header[5] = SFW_ALG_AES_256_GCM;
  header.set(iv, 6);
  const view = new DataView(header.buffer);
  view.setUint32(18, metaBytes.byteLength, false);
  header.set(metaBytes, 22);

  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource, additionalData: header as BufferSource, tagLength: 128 },
    key,
    plaintext as BufferSource
  );
  const cipherBytes = new Uint8Array(cipherBuffer);

  const container = new Uint8Array(header.byteLength + cipherBytes.byteLength);
  container.set(header, 0);
  container.set(cipherBytes, header.byteLength);

  const encryptedSha256 = await sha256Hex(container);
  const encryptedBlob = new Blob([container], { type: 'application/octet-stream' });
  const encryptedFilename = `${originalName || 'file'}.sfw`;

  const keyFileContent = JSON.stringify(
    {
      format: 'SFW-KEY-V1',
      algorithm: 'AES-256-GCM',
      originalFilename: originalName,
      encryptedFilename,
      createdAt: metadata.createdAt,
      warning:
        'Keep this key secret and separate from the encrypted file. Losing this key makes recovery infeasible.',
      keyBase64,
    },
    null,
    2
  );

  // Best-effort clearing of transient typed array reference
  iv.fill(0);

  return {
    encryptedBlob,
    encryptedFilename,
    keyBase64,
    keyFileContent,
    metadata,
    originalSha256,
    encryptedSha256,
  };
}

export function inspectEncryptedContainer(containerBytes: Uint8Array): {
  header: Uint8Array;
  iv: Uint8Array;
  metadata: SfwMetadata;
  ciphertext: Uint8Array;
} {
  if (containerBytes.byteLength < 22 + 16) {
    throw new Error('Invalid SFW1 file: file is too short to contain header and GCM authentication tag.');
  }
  for (let i = 0; i < 4; i++) {
    if (containerBytes[i] !== SFW_MAGIC[i]) {
      throw new Error('Invalid file format: missing SFW1 magic header. Select a file encrypted by SecureFileWiper.');
    }
  }
  const version = containerBytes[4];
  if (version !== SFW_VERSION) {
    throw new Error(`Unsupported SFW container version: ${version}.`);
  }
  const alg = containerBytes[5];
  if (alg !== SFW_ALG_AES_256_GCM) {
    throw new Error(`Unsupported encryption algorithm ID: ${alg}.`);
  }

  const iv = containerBytes.slice(6, 18);
  const view = new DataView(containerBytes.buffer, containerBytes.byteOffset, containerBytes.byteLength);
  const metaLen = view.getUint32(18, false);
  const metaEnd = 22 + metaLen;
  if (metaLen === 0 || metaLen > 65536 || metaEnd >= containerBytes.byteLength - 15) {
    throw new Error('Invalid SFW1 metadata header length (file may be corrupted or truncated).');
  }

  let metadata: SfwMetadata;
  try {
    const metaText = new TextDecoder().decode(containerBytes.slice(22, metaEnd));
    metadata = JSON.parse(metaText) as SfwMetadata;
  } catch {
    throw new Error('Failed to parse SFW1 metadata header.');
  }

  const header = containerBytes.slice(0, metaEnd);
  const ciphertext = containerBytes.slice(metaEnd);
  return { header, iv, metadata, ciphertext };
}

export async function decryptBytes(
  containerBytes: Uint8Array,
  keyInput: string
): Promise<DecryptResult> {
  const subtle = ensureWebCrypto();
  const key = await importKeyBase64(keyInput);
  const { header, iv, metadata, ciphertext } = inspectEncryptedContainer(containerBytes);

  try {
    const plainBuffer = await subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource, additionalData: header as BufferSource, tagLength: 128 },
      key,
      ciphertext as BufferSource
    );
    const plainBytes = new Uint8Array(plainBuffer);
    const decryptedSha256 = await sha256Hex(plainBytes);
    const decryptedBlob = new Blob([plainBytes], {
      type: metadata.mimeType || 'application/octet-stream',
    });
    return { decryptedBlob, metadata, decryptedSha256 };
  } catch {
    throw new Error(
      'Decryption authentication failed. Either the key is incorrect or the encrypted file/metadata has been modified.'
    );
  } finally {
    iv.fill(0);
  }
}

export async function encryptFile(file: File): Promise<EncryptResult> {
  if (file.size > MAX_CLIENT_FILE_SIZE_BYTES) {
    throw new Error(
      `File exceeds client-side limit of ${Math.round(MAX_CLIENT_FILE_SIZE_BYTES / (1024 * 1024))} MB.`
    );
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  return encryptBytes(bytes, file.name, file.type || 'application/octet-stream');
}

export async function decryptFile(file: File, keyInput: string): Promise<DecryptResult> {
  if (file.size > MAX_CLIENT_FILE_SIZE_BYTES + 1024 * 1024) {
    throw new Error('Encrypted file exceeds the configured client-side processing limit.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  return decryptBytes(bytes, keyInput);
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}
