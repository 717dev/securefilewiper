---
docKey: nist-sp-800-88
title: NIST Guidelines for Media Sanitization (Clear, Purge, Destroy)
sourceName: NIST Special Publication 800-88 (Rev. 1 & Rev. 2 Draft Concepts)
sourceVersion: Rev. 1 (2014) / Rev. 2 Draft (2024-2025)
publicationDate: 2025-01-15
sourceUrl: https://csrc.nist.gov/publications/detail/sp/800-88/rev-1/final
category: SANITIZATION_STANDARDS
---

## Overview of Media Sanitization Categories
NIST SP 800-88 defines three primary sanitization categories to protect information confidentiality when storage media is reused, transferred, or disposed of:

1. **Clear**: Applies logical techniques to sanitize data in all user-addressable storage locations for protection against simple non-invasive data recovery techniques. Examples include overwriting all user-addressable space using standard read/write commands to the storage device. Clear typically does not address hidden areas such as spare blocks or remapped sectors.
2. **Purge**: Applies physical or logical techniques that render Target Data recovery infeasible using state-of-the-art laboratory techniques. Examples include validated firmware commands such as ATA Secure Erase, NVMe Sanitize, or Cryptographic Erase (CE) when properly implemented and verified.
3. **Destroy**: Renders Target Data recovery infeasible using state-of-the-art laboratory techniques and results in the subsequent inability to use the media for storage of data. Examples include disintegration, pulverization, melting, incineration, or shredding to media-appropriate particle sizes.

## Verification Requirements
Sanitization should never be assumed merely because a command exited without an obvious UI error. Depending on assurance requirements, NIST recommends representative sampling or full verification of cleared/purged media, inspecting firmware log pages where applicable, and documenting the device serial number, method used, operator, and verification result.

## Cryptographic Erase (CE)
Cryptographic Erase sanitizes the media encryption key (MEK) used to protect data on the drive rather than overwriting every storage cell. For CE to be effective, ALL sensitive data must have been encrypted with a strong, validated cryptographic key from the moment it was first written to the device. If data was previously stored in plaintext before encryption was enabled, CE alone is insufficient.
