---
docKey: usb-sd-and-filesystems
title: USB/SD Recovery, Quick Format, and Filesystem Retention
sourceName: Digital Forensics & Filesystem Architecture Principles
sourceVersion: Summary Reference v1.0
publicationDate: 2025-01-08
sourceUrl: https://csrc.nist.gov/publications/detail/sp/800-88/rev-1/final
category: FILESYSTEMS_AND_REMOVABLE_MEDIA
---

## Why Deleted USB and SD Card Data Can Be Recovered
When you delete a file on a USB pendrive or SD card (or empty the Recycle Bin), the operating system normally removes only the **directory entry / filesystem pointer** and marks the space as "available for reuse." The actual file bytes remain on the flash chips until new data happens to overwrite them. File carving tools can scan raw unallocated space for file headers (like JPEG, PDF, or ZIP signatures) and recover intact files.

## Why Quick Format Is Insufficient
A **Quick Format** creates a fresh empty filesystem table (such as FAT32, exFAT, or NTFS metadata) without overwriting the user data area. Almost all previously stored files remain recoverable from the raw device. Even a "full format" on consumer USB/SD flash media only writes logically and cannot guarantee overwriting wear-leveled or retired NAND blocks.

## Filesystem Features That Retain Old Data
- **Copy-on-Write (CoW) Filesystems** (e.g., Btrfs, ZFS, APFS): Write modified file blocks to new locations instead of overwriting in place, preserving previous versions if snapshots exist.
- **Snapshots & Version History**: Cloud sync folders, Windows Volume Shadow Copy, Time Machine, and filesystem snapshots keep historical copies independent of normal deletion.
- **Journaling**: Filesystems like NTFS, ext4, and APFS write metadata (and sometimes small file data) into a journal before committing changes, leaving traces behind.
- **Temporary/Swap/Cache Files**: Editors and operating systems often write plaintext backups, thumbnails, or swap files outside the user-selected file path.

## Practical Protection for USB and SD Cards
Because most consumer USB flash drives and SD cards lack verified hardware Purge commands, the most reliable practical approach before storing sensitive data is **strong client-side encryption (e.g., AES-256-GCM)** so unencrypted plaintext never touches the removable flash media. For end-of-life disposal of unencrypted sensitive flash cards, physical destruction of the NAND package is the reliable Destroy method.
