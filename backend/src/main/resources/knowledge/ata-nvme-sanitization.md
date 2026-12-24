---
docKey: ata-nvme-sanitization
title: ATA Secure Erase, NVMe Sanitize, and USB Bridge Limitations
sourceName: NVM Express Base Specification & INCITS ATA/ATAPI Command Set References
sourceVersion: Summary Reference v1.0
publicationDate: 2025-01-12
sourceUrl: https://nvmexpress.org/specifications/
category: HARDWARE_SANITIZATION
---

## ATA Secure Erase and ATA Sanitize (SATA HDD / SSD)
SATA drives may implement `SECURITY ERASE UNIT`, `ENHANCED SECURITY ERASE`, or the newer `SANITIZE` command set (Overwrite, Block Erase, Crypto Scramble).
- Availability is **drive-specific** and must be queried from the device firmware rather than assumed.
- Many motherboards place SATA drives into a `frozen` security state on boot to prevent unauthorized erase commands; unlocking this requires a host-level power cycle or sleep/resume outside the browser.

## NVMe Sanitize and Format NVM (NVMe SSD)
Modern NVMe SSDs expose the `SANICAP` (Sanitize Capabilities) field in the Identify Controller data structure indicating support for:
- **Block Erase**: Low-level firmware erase of all flash blocks containing user data.
- **Crypto Erase**: Changes or destroys the media encryption key inside the controller.
- **Overwrite**: Writes patterns directly at the controller level where supported.

After issuing an NVMe Sanitize command, operators should poll the **Sanitize Log Page (0x81)** to verify completion status and ensure no errors or aborts occurred.

## External USB Bridge Caveat
External HDDs and external SSDs often connect through a **USB-to-SATA** or **USB-to-NVMe bridge chip**. Many consumer bridge chips do NOT pass low-level ATA Secure Erase or NVMe Sanitize commands through accurately—they may reject the command, return an error, or mask drive capability flags. Never assume an external drive supports firmware sanitization without verifying command pass-through and completion logs.

## Browser Limitations
Web browsers operate inside a strict security sandbox. They **cannot** issue ATA, SCSI, or NVMe firmware commands, inspect `SANICAP`, or access raw physical disk blocks.
