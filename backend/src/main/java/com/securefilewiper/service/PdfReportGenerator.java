package com.securefilewiper.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.securefilewiper.model.Report;
import org.springframework.stereotype.Component;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;

@Component
public class PdfReportGenerator {

    private static final DateTimeFormatter FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss 'UTC'")
            .withZone(ZoneOffset.UTC);

    private static final Color PRIMARY = new Color(15, 23, 42);
    private static final Color ACCENT = new Color(14, 165, 233);
    private static final Color MUTED = new Color(100, 116, 139);
    private static final Color BORDER = new Color(226, 232, 240);
    private static final Color ROW_ALT = new Color(248, 250, 252);

    public byte[] generate(Report report, String userEmail) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 48, 48, 52, 52);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font brandFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, ACCENT);
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, PRIMARY);
            Font sectionFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, PRIMARY);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9.5f, MUTED);
            Font valueFont = FontFactory.getFont(FontFactory.HELVETICA, 9.5f, PRIMARY);
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 9.5f, PRIMARY);
            Font footerFont = FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 8.5f, MUTED);

            doc.add(new Paragraph("SecureFileWiper", brandFont));
            Paragraph subtitle = new Paragraph("AI-Assisted Secure Data Management & File Encryption Platform", footerFont);
            subtitle.setSpacingAfter(12);
            doc.add(subtitle);

            Paragraph reportTitle = new Paragraph(safe(report.getTitle()), titleFont);
            reportTitle.setSpacingAfter(14);
            doc.add(reportTitle);

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            table.setWidths(new float[]{34f, 66f});
            table.setSpacingAfter(16);

            addRow(table, "Report ID", safe(report.getReportUuid()), labelFont, valueFont, false);
            addRow(table, "Operation ID", report.getOperation() != null ? safe(report.getOperation().getOperationUuid()) : "N/A", labelFont, valueFont, true);
            addRow(table, "User Identifier", safe(userEmail), labelFont, valueFont, false);
            addRow(table, "Operation Type", report.getOperationType() != null ? report.getOperationType().name() : "N/A", labelFont, valueFont, true);
            addRow(table, "File Name", safe(report.getFileDisplayName()), labelFont, valueFont, false);
            addRow(table, "File Size", formatBytes(report.getFileSizeBytes()), labelFont, valueFont, true);
            addRow(table, "SHA-256 Hash", safe(report.getSha256Hash()), labelFont, valueFont, false);
            addRow(table, "Generated At", report.getCreatedAt() != null ? FMT.format(report.getCreatedAt()) : "N/A", labelFont, valueFont, true);
            addRow(table, "Operation Status", report.getOperationStatus() != null ? report.getOperationStatus().name() : "N/A", labelFont, valueFont, false);
            addRow(table, "Verification Result", safe(report.getVerificationResult()), labelFont, valueFont, true);

            doc.add(table);

            addSection(doc, "Limitations & Accuracy Notice", report.getLimitationsSummary(), sectionFont, bodyFont);

            if (report.getSanitizationGuidance() != null && !report.getSanitizationGuidance().isBlank()) {
                addSection(doc, "Relevant Sanitization Guidance", report.getSanitizationGuidance(), sectionFont, bodyFont);
            }

            Paragraph disclaimer = new Paragraph(
                    "Note: This report reflects application-level records only. Normal deletion, quick formatting, "
                            + "and logical overwriting do not constitute independently verified physical media sanitization. "
                            + "Raw encryption keys, plaintext passwords, and file contents are never stored or included in reports.",
                    footerFont);
            disclaimer.setSpacingBefore(20);
            doc.add(disclaimer);

            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate PDF report.", e);
        }
    }

    private void addRow(PdfPTable table, String label, String value, Font labelFont, Font valueFont, boolean alt) {
        PdfPCell c1 = new PdfPCell(new Phrase(label, labelFont));
        PdfPCell c2 = new PdfPCell(new Phrase(value, valueFont));
        c1.setPadding(7);
        c2.setPadding(7);
        c1.setBorderColor(BORDER);
        c2.setBorderColor(BORDER);
        if (alt) {
            c1.setBackgroundColor(ROW_ALT);
            c2.setBackgroundColor(ROW_ALT);
        }
        table.addCell(c1);
        table.addCell(c2);
    }

    private void addSection(Document doc, String heading, String content, Font sectionFont, Font bodyFont) throws DocumentException {
        Paragraph h = new Paragraph(heading, sectionFont);
        h.setSpacingBefore(8);
        h.setSpacingAfter(4);
        doc.add(h);
        Paragraph p = new Paragraph(safe(content), bodyFont);
        p.setSpacingAfter(10);
        doc.add(p);
    }

    private String safe(String s) {
        return (s == null || s.isBlank()) ? "N/A" : s;
    }

    private String formatBytes(Long bytes) {
        if (bytes == null) return "N/A";
        if (bytes < 1024) return bytes + " B";
        double kb = bytes / 1024.0;
        if (kb < 1024) return String.format("%.2f KB (%d B)", kb, bytes);
        double mb = kb / 1024.0;
        return String.format("%.2f MB (%d B)", mb, bytes);
    }
}
