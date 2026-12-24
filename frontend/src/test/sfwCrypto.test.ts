// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  encryptBytes,
  decryptBytes,
  inspectEncryptedContainer,
  sha256Hex,
  SFW_MAGIC,
} from '../crypto/sfwCrypto';

describe('SFW1 AES-256-GCM Web Crypto Engine', () => {
  const fileFixtures: Array<{ name: string; mime: string; bytes: Uint8Array }> = [
    {
      name: 'notes.txt',
      mime: 'text/plain',
      bytes: new TextEncoder().encode('SecureFileWiper confidential test note — 1234567890!'),
    },
    {
      name: 'report.pdf',
      mime: 'application/pdf',
      bytes: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x00, 0xff, 0x13]),
    },
    {
      name: 'photo.jpg',
      mime: 'image/jpeg',
      bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]),
    },
    {
      name: 'icon.png',
      mime: 'image/png',
      bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]),
    },
    {
      name: 'document.docx',
      mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      bytes: new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00, 0x08, 0x00, 0xab, 0xcd]),
    },
    {
      name: 'archive.zip',
      mime: 'application/zip',
      bytes: new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x0a, 0x00, 0x00, 0x00, 0x50, 0x4b, 0x05, 0x06]),
    },
    {
      name: 'empty.bin',
      mime: 'application/octet-stream',
      bytes: new Uint8Array([]),
    },
  ];

  for (const fixture of fileFixtures) {
    it(`round-trips ${fixture.name} with exact byte equality`, async () => {
      const enc = await encryptBytes(fixture.bytes, fixture.name, fixture.mime);
      expect(enc.encryptedFilename).toBe(`${fixture.name}.sfw`);
      expect(enc.keyBase64.length).toBeGreaterThan(20);

      const containerBytes = new Uint8Array(await enc.encryptedBlob.arrayBuffer());
      expect(Array.from(containerBytes.slice(0, 4))).toEqual(Array.from(SFW_MAGIC));

      const dec = await decryptBytes(containerBytes, enc.keyBase64);
      const restored = new Uint8Array(await dec.decryptedBlob.arrayBuffer());

      expect(restored).toEqual(fixture.bytes);
      expect(dec.metadata.originalName).toBe(fixture.name);
      expect(dec.metadata.mimeType).toBe(fixture.mime);
      expect(dec.decryptedSha256).toBe(await sha256Hex(fixture.bytes));
    });
  }

  it('uses unique random IVs for repeated encryptions of identical data', async () => {
    const payload = new TextEncoder().encode('identical content');
    const enc1 = await encryptBytes(payload, 'a.txt', 'text/plain');
    const enc2 = await encryptBytes(payload, 'a.txt', 'text/plain');
    const b1 = inspectEncryptedContainer(new Uint8Array(await enc1.encryptedBlob.arrayBuffer()));
    const b2 = inspectEncryptedContainer(new Uint8Array(await enc2.encryptedBlob.arrayBuffer()));
    expect(Array.from(b1.iv)).not.toEqual(Array.from(b2.iv));
  });

  it('rejects decryption with a wrong key', async () => {
    const payload = new TextEncoder().encode('secret data');
    const enc1 = await encryptBytes(payload, 'secret.txt', 'text/plain');
    const enc2 = await encryptBytes(payload, 'other.txt', 'text/plain');
    const containerBytes = new Uint8Array(await enc1.encryptedBlob.arrayBuffer());
    await expect(decryptBytes(containerBytes, enc2.keyBase64)).rejects.toThrow(/authentication failed/i);
  });

  it('rejects modified ciphertext', async () => {
    const payload = new TextEncoder().encode('integrity test payload');
    const enc = await encryptBytes(payload, 'doc.txt', 'text/plain');
    const containerBytes = new Uint8Array(await enc.encryptedBlob.arrayBuffer());
    // Flip last byte (inside GCM tag)
    containerBytes[containerBytes.length - 1] ^= 0xff;
    await expect(decryptBytes(containerBytes, enc.keyBase64)).rejects.toThrow(/authentication failed/i);
  });

  it('rejects tampered metadata header via AAD', async () => {
    const payload = new TextEncoder().encode('aad test');
    const enc = await encryptBytes(payload, 'original.txt', 'text/plain');
    const containerBytes = new Uint8Array(await enc.encryptedBlob.arrayBuffer());
    // Flip one byte inside JSON metadata (offset 25)
    containerBytes[25] ^= 0x01;
    await expect(decryptBytes(containerBytes, enc.keyBase64)).rejects.toThrow();
  });

  it('rejects invalid file format without SFW1 header', async () => {
    const junk = new Uint8Array(64).fill(0x41);
    const enc = await encryptBytes(new TextEncoder().encode('x'), 'x.txt', 'text/plain');
    await expect(decryptBytes(junk, enc.keyBase64)).rejects.toThrow(/SFW1/i);
  });

  it('accepts .sfwkey JSON format directly for decryption', async () => {
    const payload = new TextEncoder().encode('sfwkey json recovery test');
    const enc = await encryptBytes(payload, 'recovery.txt', 'text/plain');
    const containerBytes = new Uint8Array(await enc.encryptedBlob.arrayBuffer());
    const dec = await decryptBytes(containerBytes, enc.keyFileContent);
    expect(new Uint8Array(await dec.decryptedBlob.arrayBuffer())).toEqual(payload);
  });
});
