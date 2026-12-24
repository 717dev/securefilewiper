---
docKey: webcrypto-aes-gcm
title: Browser-Based AES-256-GCM Encryption via Web Crypto API
sourceName: W3C Web Cryptography API & NIST SP 800-38D (GCM)
sourceVersion: W3C Recommendation / NIST SP 800-38D
publicationDate: 2024-11-01
sourceUrl: https://www.w3.org/TR/WebCryptoAPI/
category: CRYPTOGRAPHY
---

## What Is AES-256-GCM?
AES-256-GCM (Advanced Encryption Standard with a 256-bit key in Galois/Counter Mode) is an **Authenticated Encryption with Associated Data (AEAD)** algorithm. It provides both:
1. **Confidentiality**: Ciphertext reveals nothing about the plaintext without the 256-bit key.
2. **Integrity & Authenticity**: A 128-bit authentication tag detects whether the ciphertext, metadata, or key was modified or incorrect.

## Critical Security Rules
- **CSPRNG Key Generation**: Keys must be generated using `crypto.subtle.generateKey()` or `crypto.getRandomValues()`, never `Math.random()`.
- **Unique IV (Nonce) Requirement**: Every encryption operation under a given key MUST use a unique 96-bit (12-byte) random Initialization Vector (IV). Reusing an IV with the same key in GCM catastrophically compromises confidentiality and authenticity.
- **Zero-Knowledge Key Handling**: Raw encryption keys should never be transmitted to the backend, stored in `localStorage`, placed in URLs, or written to console/server logs.
- **Key Loss Warning**: With strong AES-256-GCM encryption and no server-side key escrow, losing the exported recovery key makes decrypting the file mathematically infeasible.

## JavaScript Memory Limitations
While SecureFileWiper clears unnecessary references to sensitive buffers after processing, **JavaScript and web browsers do not guarantee secure physical memory zeroization** due to garbage collection, engine optimizations, and OS virtual memory paging.
