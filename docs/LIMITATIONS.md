# Honest Platform Limitations

SecureFileWiper deliberately avoids fake security or erasure guarantees. Users and interviewers should understand these architectural and physical boundaries:

1. **No Guaranteed Physical Erasure from a Web Browser**:
   - Browsers run inside a strict sandbox and cannot issue ATA, SCSI, or NVMe firmware commands or access raw physical disk blocks.
2. **Flash Storage Physics (SSD, NVMe, USB, SD)**:
   - Wear leveling, Flash Translation Layers (FTL), overprovisioning, and bad-block remapping prevent logical file deletions and multi-pass overwrites from guaranteeing erasure of old physical NAND pages.
   - `TRIM` is a performance hint, not a verified sanitization guarantee.
3. **Filesystem & OS Retention**:
   - Copy-on-write filesystems, snapshots, Volume Shadow Copy, cloud sync folders, journaling, thumbnails, and swap/hibernation files can retain copies outside the selected file.
4. **External USB Bridges**:
   - USB-to-SATA/NVMe enclosures commonly block or filter firmware sanitize commands.
5. **JavaScript Memory Zeroization**:
   - Calling `typedArray.fill(0)` is best-effort only. Garbage collectors, JIT engines, and OS paging mean JS cannot guarantee physical memory zeroization.
6. **Hardware Detection**:
   - In the web prototype, storage media information submitted to the Guidance Engine is **user-provided**, never automatically detected from hardware.
7. **Audit Logs**:
   - Standard MySQL application tables are auditable records, not cryptographically tamper-proof hardware/WORM logs.
8. **AI Assistant Scope**:
   - The RAG assistant is advisory only and cannot execute deletions, overwrites, or device sanitization. When `GEMINI_API_KEY` is absent, it runs in transparent local-retrieval-only mode.
