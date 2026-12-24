package com.securefilewiper.service;

import com.securefilewiper.config.AppProperties;
import com.securefilewiper.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);
    private static final Pattern SAFE_STORAGE_ID = Pattern.compile("^[a-f0-9-]{36}\\.tmp$");
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final Path rootDir;
    private final long maxFileSizeBytes;

    public FileStorageService(AppProperties appProperties) {
        this.rootDir = Paths.get(appProperties.getStorage().getRootDir()).toAbsolutePath().normalize();
        this.maxFileSizeBytes = appProperties.getStorage().getMaxFileSizeBytes();
        ensureRootExists();
    }

    private void ensureRootExists() {
        try {
            Files.createDirectories(rootDir);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot initialize isolated temporary storage directory.", e);
        }
    }

    public StoredTempFile storeTempUpload(MultipartFile file, Long userId) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Please select a non-empty file.");
        }
        if (file.getSize() > maxFileSizeBytes) {
            throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE",
                    "File exceeds maximum allowed size of " + (maxFileSizeBytes / (1024 * 1024)) + " MB.");
        }

        String displayName = sanitizeFilename(file.getOriginalFilename());
        String extension = extractExtension(displayName);
        String storageRefId = UUID.randomUUID() + ".tmp";
        Path userDir = resolveUserDir(userId);
        Path target = resolveSafeTarget(userDir, storageRefId);

        try {
            Files.createDirectories(userDir);
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            long bytesWritten = 0;

            try (InputStream in = new DigestInputStream(file.getInputStream(), digest);
                 OutputStream out = Files.newOutputStream(target, StandardOpenOption.CREATE_NEW)) {
                byte[] buffer = new byte[8192];
                int n;
                while ((n = in.read(buffer)) != -1) {
                    bytesWritten += n;
                    if (bytesWritten > maxFileSizeBytes) {
                        throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE",
                                "File stream exceeded configured maximum size.");
                    }
                    out.write(buffer, 0, n);
                }
            }

            String sha256 = HexFormat.of().formatHex(digest.digest());
            return new StoredTempFile(storageRefId, displayName, extension,
                    sanitizeMimeType(file.getContentType()), bytesWritten, sha256);
        } catch (ApiException e) {
            deleteQuietly(target);
            throw e;
        } catch (IOException | NoSuchAlgorithmException e) {
            deleteQuietly(target);
            log.error("Failed storing temporary upload for user {}", userId);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_ERROR",
                    "Failed to store temporary file safely.");
        }
    }

    public StoredTempFile createDisposableDemoFile(Long userId, int sizeBytes) {
        int safeSize = Math.min(Math.max(sizeBytes, 1024), 512 * 1024); // 1 KB to 512 KB
        String storageRefId = UUID.randomUUID() + ".tmp";
        String displayName = "disposable-demo-" + storageRefId.substring(0, 8) + ".txt";
        Path userDir = resolveUserDir(userId);
        Path target = resolveSafeTarget(userDir, storageRefId);

        try {
            Files.createDirectories(userDir);
            byte[] header = ("SecureFileWiper DISPOSABLE DEMO FILE\n"
                    + "Purpose: Logical overwrite demonstration ONLY.\n"
                    + "Contains no real user secrets.\n---\n").getBytes(StandardCharsets.UTF_8);
            byte[] data = new byte[safeSize];
            System.arraycopy(header, 0, data, 0, Math.min(header.length, data.length));
            for (int i = header.length; i < data.length; i++) {
                data[i] = (byte) ('A' + (i % 26));
            }
            Files.write(target, data, StandardOpenOption.CREATE_NEW);
            String sha256 = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
            return new StoredTempFile(storageRefId, displayName, "txt", "text/plain", data.length, sha256);
        } catch (IOException | NoSuchAlgorithmException e) {
            deleteQuietly(target);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "DEMO_FILE_ERROR",
                    "Could not create disposable demonstration file.");
        }
    }

    public boolean cleanupTempFile(Long userId, String storageRefId) {
        validateStorageRefId(storageRefId);
        Path userDir = resolveUserDir(userId);
        Path target = resolveSafeTarget(userDir, storageRefId);
        try {
            return Files.deleteIfExists(target);
        } catch (IOException e) {
            log.warn("Failed to remove temp file {} for user {}", storageRefId, userId);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "CLEANUP_FAILED",
                    "Unable to delete temporary file from isolated storage.");
        }
    }

    public OverwriteDemoResult overwriteAndDeleteDisposableFile(Long userId, String storageRefId, int passes) {
        validateStorageRefId(storageRefId);
        int safePasses = Math.min(Math.max(passes, 1), 3);
        Path userDir = resolveUserDir(userId);
        Path target = resolveSafeTarget(userDir, storageRefId);

        if (!Files.exists(target)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "FILE_NOT_FOUND",
                    "Disposable demo file was not found in isolated storage.");
        }

        try {
            long size = Files.size(target);
            byte[] buffer = new byte[Math.min((int) Math.max(size, 1), 65536)];
            for (int pass = 1; pass <= safePasses; pass++) {
                try (OutputStream out = Files.newOutputStream(target, StandardOpenOption.TRUNCATE_EXISTING, StandardOpenOption.WRITE)) {
                    long remaining = size;
                    while (remaining > 0) {
                        int chunk = (int) Math.min(buffer.length, remaining);
                        if (pass == 1) {
                            java.util.Arrays.fill(buffer, 0, chunk, (byte) 0x00);
                        } else if (pass == 2) {
                            java.util.Arrays.fill(buffer, 0, chunk, (byte) 0xFF);
                        } else {
                            byte[] rand = new byte[chunk];
                            SECURE_RANDOM.nextBytes(rand);
                            System.arraycopy(rand, 0, buffer, 0, chunk);
                        }
                        out.write(buffer, 0, chunk);
                        remaining -= chunk;
                    }
                    out.flush();
                }
            }
            boolean deleted = Files.deleteIfExists(target);
            return new OverwriteDemoResult(safePasses, size, deleted);
        } catch (IOException e) {
            log.warn("Overwrite demo failed for {} user {}", storageRefId, userId);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "OVERWRITE_DEMO_FAILED",
                    "Logical overwrite demonstration failed.");
        }
    }

    public Path resolveSafeTarget(Path userDir, String storageRefId) {
        validateStorageRefId(storageRefId);
        Path resolved = userDir.resolve(storageRefId).normalize();
        if (!resolved.startsWith(userDir) || !resolved.startsWith(rootDir)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PATH",
                    "Path traversal attempt blocked.");
        }
        return resolved;
    }

    public void validateStorageRefId(String storageRefId) {
        if (storageRefId == null || !SAFE_STORAGE_ID.matcher(storageRefId).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_STORAGE_REFERENCE",
                    "Invalid server-generated storage reference identifier.");
        }
    }

    public String sanitizeFilename(String original) {
        if (original == null || original.isBlank()) {
            return "unnamed-file";
        }
        // Strip any path separators to prevent path traversal display names
        String base = original.replace("\\", "/");
        int lastSlash = base.lastIndexOf('/');
        if (lastSlash >= 0) {
            base = base.substring(lastSlash + 1);
        }
        base = base.replaceAll("[\\r\\n\\t\\p{Cntrl}]", "").trim();
        base = base.replace("..", "");
        if (base.isBlank()) {
            return "unnamed-file";
        }
        return base.length() > 240 ? base.substring(0, 240) : base;
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot > 0 && dot < filename.length() - 1) {
            String ext = filename.substring(dot + 1).toLowerCase();
            return ext.length() <= 32 ? ext : ext.substring(0, 32);
        }
        return "";
    }

    private String sanitizeMimeType(String mime) {
        if (mime == null || mime.isBlank()) return "application/octet-stream";
        return mime.length() > 120 ? mime.substring(0, 120) : mime;
    }

    private Path resolveUserDir(Long userId) {
        Path userDir = rootDir.resolve("u-" + userId).normalize();
        if (!userDir.startsWith(rootDir)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_USER_STORAGE", "Invalid user storage path.");
        }
        return userDir;
    }

    private void deleteQuietly(Path target) {
        try {
            Files.deleteIfExists(target);
        } catch (IOException ignored) {
        }
    }

    public record StoredTempFile(
            String storageRefId,
            String displayName,
            String extension,
            String mimeType,
            long sizeBytes,
            String sha256Hash
    ) {}

    public record OverwriteDemoResult(int passesCompleted, long bytesOverwritten, boolean deletedAfterDemo) {}
}
