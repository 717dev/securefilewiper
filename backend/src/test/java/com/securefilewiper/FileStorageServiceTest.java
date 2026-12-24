package com.securefilewiper;

import com.securefilewiper.config.AppProperties;
import com.securefilewiper.exception.ApiException;
import com.securefilewiper.service.FileStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class FileStorageServiceTest {

    @TempDir
    Path tempDir;

    private FileStorageService storageService;

    @BeforeEach
    void setUp() {
        AppProperties props = new AppProperties();
        props.getStorage().setRootDir(tempDir.toString());
        props.getStorage().setMaxFileSizeBytes(1024 * 1024);
        storageService = new FileStorageService(props);
    }

    @Test
    void rejectsPathTraversalStorageRefIds() {
        assertThrows(ApiException.class, () -> storageService.validateStorageRefId("../../etc/passwd"));
        assertThrows(ApiException.class, () -> storageService.validateStorageRefId("..\\windows\\system32"));
        assertThrows(ApiException.class, () -> storageService.validateStorageRefId("not-a-uuid.txt"));
        assertThrows(ApiException.class, () -> storageService.validateStorageRefId(""));
    }

    @Test
    void sanitizesMaliciousFilenames() {
        assertEquals("secret.txt", storageService.sanitizeFilename("../../dir/secret.txt"));
        assertEquals("report.pdf", storageService.sanitizeFilename("C:\\Users\\test\\report.pdf"));
        assertFalse(storageService.sanitizeFilename("evil\r\nname.txt").contains("\n"));
    }

    @Test
    void rejectsEmptyUpload() {
        MockMultipartFile empty = new MockMultipartFile("file", "empty.txt", "text/plain", new byte[0]);
        assertThrows(ApiException.class, () -> storageService.storeTempUpload(empty, 1L));
    }

    @Test
    void storesAndCleansUpTempFileSafely() {
        MockMultipartFile file = new MockMultipartFile(
                "file", "sample.txt", "text/plain", "hello secure world".getBytes(StandardCharsets.UTF_8));
        var stored = storageService.storeTempUpload(file, 42L);
        assertTrue(stored.storageRefId().endsWith(".tmp"));
        assertEquals(64, stored.sha256Hash().length());
        assertTrue(storageService.cleanupTempFile(42L, stored.storageRefId()));
        assertFalse(storageService.cleanupTempFile(42L, stored.storageRefId()));
    }

    @Test
    void runsDisposableOverwriteDemo() {
        var demo = storageService.createDisposableDemoFile(99L, 4096);
        var result = storageService.overwriteAndDeleteDisposableFile(99L, demo.storageRefId(), 3);
        assertEquals(3, result.passesCompleted());
        assertEquals(4096L, result.bytesOverwritten());
        assertTrue(result.deletedAfterDemo());
    }
}
