package com.securefilewiper.service;

import com.securefilewiper.dto.SanitizationAndAiDtos.SanitizationAnalyzeRequest;
import com.securefilewiper.dto.SanitizationAndAiDtos.SanitizationAnalyzeResponse;
import com.securefilewiper.dto.SanitizationAndAiDtos.SanitizationMethodInfo;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class SanitizationGuidanceEngine {

    public List<SanitizationMethodInfo> listMethods() {
        return List.of(
                new SanitizationMethodInfo(
                        "logical-delete",
                        "Logical File Deletion / Quick Format",
                        "None (Not Sanitization)",
                        "Removes directory/filesystem pointers only. Underlying data blocks remain intact until overwritten by future writes.",
                        List.of("HDD", "SATA SSD", "NVMe SSD", "USB Pendrive", "SD Card"),
                        List.of("Recoverable with standard carving tools", "Does not touch hidden flash blocks or unallocated space"),
                        "Does not meet NIST SP 800-88 Clear, Purge, or Destroy.",
                        true
                ),
                new SanitizationMethodInfo(
                        "logical-overwrite",
                        "Single/Multi-Pass Logical Overwrite",
                        "Clear (HDD only when addressing all user-accessible space)",
                        "Writes fixed or random patterns to logical block addresses. Effective for basic Clear on legacy magnetic HDDs, limited on flash storage.",
                        List.of("HDD", "External HDD (if bridge passes writes accurately)"),
                        List.of("Cannot reliably reach wear-leveled, overprovisioned, or remapped blocks on SSD/NVMe/USB/SD", "Snapshots and copy-on-write filesystems preserve older blocks"),
                        "Verify full-media readback of overwrite pattern where applicable; insufficient for flash Purge.",
                        false
                ),
                new SanitizationMethodInfo(
                        "ata-secure-erase",
                        "ATA Secure Erase / Enhanced Secure Erase",
                        "Purge (when hardware implementation is validated)",
                        "Firmware-level command instructing supported SATA drives to erase user-addressable and often remapped flash/magnetic areas.",
                        List.of("SATA HDD", "SATA SSD"),
                        List.of("Frequently blocked by USB-to-SATA bridges on external enclosures", "Requires unlocked drive state and host OS privileges"),
                        "Confirm command completion status and perform representative sampling verification.",
                        false
                ),
                new SanitizationMethodInfo(
                        "nvme-sanitize",
                        "NVMe Sanitize (Block Erase / Crypto Erase)",
                        "Purge",
                        "Standardized NVMe firmware operation targeting all user data, including overprovisioned and retired NAND blocks where supported.",
                        List.of("NVMe SSD"),
                        List.of("Must check controller Identify/Sanitize Capabilities (SANICAP)", "Often unavailable through external USB bridges"),
                        "Poll NVMe Sanitize Log Page for successful completion status and verify absence of user data.",
                        false
                ),
                new SanitizationMethodInfo(
                        "crypto-erase",
                        "Cryptographic Erase (CE)",
                        "Purge (only if media was encrypted with strong key prior to sensitive data)",
                        "Sanitizes the Media Encryption Key (MEK) so ciphertext on the drive becomes infeasible to decrypt without destroying physical media.",
                        List.of("Self-Encrypting Drives (SED)", "NVMe SSD (Crypto Erase)", "Full-Disk Encrypted Media"),
                        List.of("Ineffective if data was ever written in plaintext before encryption", "Depends on quality of key generation and verified key destruction"),
                        "Verify key slot erasure/re-generation and confirm prior ciphertext cannot be decrypted.",
                        false
                ),
                new SanitizationMethodInfo(
                        "physical-destroy",
                        "Physical Destruction (Shred / Pulverize / Incinerate)",
                        "Destroy",
                        "Physically renders storage media unusable so data recovery is infeasible using state-of-the-art laboratory techniques.",
                        List.of("HDD", "SATA SSD", "NVMe SSD", "USB Pendrive", "SD Card", "Failed/Unresponsive Drives"),
                        List.of("Irreversible; prevents reuse", "NAND chips require small-particle disintegration/shredding per media type"),
                        "Visual inspection, particle-size conformance check, and chain-of-custody destruction certificate.",
                        false
                )
        );
    }

    public SanitizationAnalyzeResponse analyze(SanitizationAnalyzeRequest req) {
        String device = req.deviceCategory().trim().toUpperCase(Locale.ROOT);
        String tech = req.storageTechnology().trim().toUpperCase(Locale.ROOT);
        String outcome = req.intendedOutcome().trim().toUpperCase(Locale.ROOT);
        String assurance = req.assuranceRequirement().trim().toUpperCase(Locale.ROOT);
        List<String> caps = req.reportedHardwareCapabilities() == null
                ? List.of()
                : req.reportedHardwareCapabilities().stream().map(s -> s.toUpperCase(Locale.ROOT)).toList();

        boolean isFlash = tech.contains("SSD") || tech.contains("NVME") || tech.contains("FLASH")
                || tech.contains("NAND") || device.contains("USB") || device.contains("SD");
        boolean isHighAssurance = assurance.contains("HIGH") || assurance.contains("PURGE") || assurance.contains("DESTROY");
        boolean isDisposal = outcome.contains("DISPOS") || outcome.contains("DECOMM") || outcome.contains("RECYCLE");

        List<String> methods = new ArrayList<>();
        List<String> checks = new ArrayList<>();
        List<String> limitations = new ArrayList<>();
        List<String> verification = new ArrayList<>();
        List<String> nextSteps = new ArrayList<>();

        String targetCategory;
        if (isDisposal && isHighAssurance) {
            targetCategory = "Destroy (or verified Purge if media must be reused)";
        } else if (isHighAssurance) {
            targetCategory = "Purge";
        } else {
            targetCategory = "Clear (with Purge recommended for flash media before transfer/disposal)";
        }

        if (tech.contains("HDD") || device.contains("HDD")) {
            methods.add("Full-device logical overwrite (Clear) across all addressable sectors");
            methods.add("ATA Secure Erase / Enhanced Secure Erase (Purge, if hardware-supported)");
            if (isDisposal || isHighAssurance) {
                methods.add("Physical destruction (shredding/degaussing + shredding) for Destroy-level assurance");
            }
            checks.add("Confirm whether drive supports ATA SECURITY ERASE UNIT or SANITIZE command via OS/smartctl.");
            checks.add("Check for HPA/DCO hidden areas or remapped bad sectors.");
            limitations.add("Standard OS file deletion does not overwrite previously allocated sectors.");
            limitations.add("Bad-sector remapping can leave unreadable fragments inaccessible to standard overwrite passes.");
            verification.add("Perform full or representative sector readback check after overwrite.");
            verification.add("Capture device serial number, command exit code, and timestamp if using hardware erase.");
        } else if (tech.contains("NVME") || device.contains("NVME")) {
            methods.add("NVMe Sanitize — Block Erase (Purge, if SANICAP indicates support)");
            methods.add("NVMe Sanitize — Crypto Erase (Purge, if drive supports Crypto Erase and data was always encrypted)");
            methods.add("NVMe Format NVM with Cryptographic Erase / User Data Erase (confirm controller semantics)");
            if (isDisposal || isHighAssurance) {
                methods.add("Physical disintegration/shredding suitable for flash NAND dies (Destroy)");
            }
            checks.add("Inspect NVMe Identify Controller SANICAP field to verify supported sanitize actions (do not assume).");
            checks.add("Verify whether the drive is connected natively over PCIe/NVMe rather than a USB bridge.");
            limitations.add("File-level overwrite CANNOT reach wear-leveled, overprovisioned, or retired NAND blocks.");
            limitations.add("Copy-on-write filesystems, OS hibernation files, and snapshots may retain historical data.");
            verification.add("Read NVMe Sanitize Log Page (0x81) to verify successful completion status.");
            verification.add("Confirm no residual user partitions or readable user blocks remain.");
        } else if (tech.contains("SATA") || device.contains("SATA_SSD") || device.contains("EXT_SSD")) {
            methods.add("ATA Sanitize / ATA Enhanced Secure Erase (Purge, when verified supported by firmware)");
            if (req.hardwareEncryptionEnabled()) {
                methods.add("Cryptographic Erase (only if ALL sensitive data was encrypted from first write)");
            }
            if (isDisposal || isHighAssurance) {
                methods.add("Physical disintegration/shredding suitable for SSD flash packages (Destroy)");
            }
            checks.add("Verify drive firmware supports ATA Secure Erase / Sanitize directly over SATA.");
            checks.add("Confirm drive is not in 'frozen' security state.");
            limitations.add("Multi-pass file overwriting is ineffective for Purge on SATA SSDs due to FTL and wear leveling.");
            limitations.add("TRIM is a performance hint, NOT a verified sanitization guarantee.");
            verification.add("Verify command completion status without I/O errors and sample LBA readback.");
        } else {
            // USB Pendrive / SD Card / Generic Flash
            methods.add("Encryption prior to storage + Cryptographic key destruction (reduces future exposure if encrypted from the start)");
            methods.add("Physical destruction (crushing/shredding flash chips) when high-assurance disposal is required");
            methods.add("Controller-specific SD/eMMC erase ONLY if explicitly supported and verified by vendor tooling");
            checks.add("Confirm whether device exposes any verified vendor sanitization command (most consumer USB/SD devices do not).");
            checks.add("Check if SD card is locked read-only or has failing blocks.");
            limitations.add("Consumer USB flash drives and SD cards generally lack verified ATA/NVMe Purge commands.");
            limitations.add("Wear leveling, FTL mapping, and USB bridge chips hide physical flash blocks from browsers and OS file APIs.");
            limitations.add("Quick format and file deletion leave raw flash contents recoverable.");
            verification.add("For Destroy, retain visual inspection/destruction record covering the actual NAND package.");
            verification.add("If reusing a USB/SD card, document that physical sanitization of hidden flash blocks is NOT verified.");
        }

        if (req.hasExternalUsbBridge()) {
            checks.add("WARNING: External USB bridge detected (user-provided). Verify whether the bridge passes ATA/NVMe sanitize commands through — many block them.");
            limitations.add("USB-to-SATA/NVMe bridge chips commonly filter or reject low-level firmware sanitize commands.");
        }

        if (caps.contains("CRYPTO_ERASE") || req.hardwareEncryptionEnabled()) {
            checks.add("Confirm media encryption was active BEFORE any sensitive data was ever written to the drive.");
        }

        if (isFlash) {
            nextSteps.add("Encrypt sensitive files client-side (e.g., AES-256-GCM) BEFORE placing them onto flash/removable media.");
        }
        nextSteps.add("Use vendor/OS-native hardware diagnostic tools outside the browser to verify actual drive capabilities.");
        nextSteps.add("Do not rely on browser-based deletion or file overwrite demos as proof of physical sanitization.");
        if (isDisposal) {
            nextSteps.add("If device capability cannot be verified and data is sensitive, choose physical destruction (Destroy).");
        }

        String disclaimer = "All inputs in this analysis are USER-PROVIDED and NOT automatically detected from hardware. "
                + "A recommended method is distinct from a verified, supported capability on your specific device. "
                + "SecureFileWiper does not execute hardware sanitization commands or guarantee permanent physical erasure.";

        return new SanitizationAnalyzeResponse(
                "USER_PROVIDED (Not Hardware-Detected)",
                device,
                tech,
                targetCategory,
                methods,
                checks,
                limitations,
                verification,
                nextSteps,
                disclaimer
        );
    }
}
