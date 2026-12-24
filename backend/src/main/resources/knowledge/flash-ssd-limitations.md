---
docKey: flash-ssd-limitations
title: Flash Memory, SSD Wear Leveling, and Overwrite Limitations
sourceName: NIST SP 800-88 & Solid-State Storage Architecture References
sourceVersion: Educational Summary v1.0
publicationDate: 2025-01-10
sourceUrl: https://csrc.nist.gov/publications/detail/sp/800-88/rev-1/final
category: STORAGE_ARCHITECTURE
---

## Why File Overwriting Fails on SSDs and Flash Media
Traditional magnetic Hard Disk Drives (HDDs) usually map Logical Block Addresses (LBAs) directly to fixed physical sectors. In contrast, Solid-State Drives (SSDs), NVMe drives, USB flash drives, and SD cards use NAND flash memory managed by a controller executing a **Flash Translation Layer (FTL)**.

## Key Flash Limitations
- **Flash Translation Layer (FTL)**: When an operating system or application writes new data to an existing filename or LBA, the FTL commonly writes the new data to a fresh erased flash page and updates an internal mapping table. The old physical page containing the previous data remains untouched until garbage collection eventually erases it.
- **Wear Leveling**: NAND flash cells degrade after a finite number of program/erase cycles. Wear leveling spreads writes evenly across physical blocks, meaning repeated overwrites to a single file rarely overwrite the same physical cells.
- **Overprovisioning**: SSD controllers reserve extra hidden flash capacity (often 7%–28%) beyond the advertised size. Host operating systems and browser APIs cannot directly address or overwrite these hidden blocks.
- **Bad Block Remapping**: Failing physical blocks are retired and replaced by spare blocks. Any old data residing inside retired blocks cannot be overwritten through standard file writes.
- **TRIM Is Not Sanitization**: The OS `TRIM` (or `UNMAP`/`Deallocate`) command informs an SSD which blocks are no longer in use to improve performance and longevity. It is NOT a guaranteed cryptographic or physical sanitization method and does not immediately guarantee erasure of underlying cells.

## HDD vs. SSD Sanitization
- On **HDDs**, a full-media logical overwrite can achieve Clear across addressable sectors (excluding remapped bad sectors or HPA/DCO).
- On **SSDs / NVMe**, file-level overwrite is insufficient for Purge. Appropriate approaches require hardware-verified firmware commands (NVMe Sanitize / ATA Secure Erase), validated Cryptographic Erase (if encrypted from first write), or physical destruction.
