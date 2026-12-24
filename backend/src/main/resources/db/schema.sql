-- ============================================================================
-- SecureFileWiper MySQL 8.0 Schema Initialization
-- Note: NEVER store raw encryption keys, plaintext passwords, or file contents.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS securefilewiper
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE securefilewiper;

CREATE TABLE IF NOT EXISTS users (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    username        VARCHAR(60)  NOT NULL,
    email           VARCHAR(160) NOT NULL,
    full_name       VARCHAR(120) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    enabled         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT uk_users_username UNIQUE (username)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_roles (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT      NOT NULL,
    role_name  VARCHAR(40) NOT NULL,
    created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_user_role UNIQUE (user_id, role_name),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS file_operations (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    operation_uuid          VARCHAR(36)  NOT NULL,
    user_id                 BIGINT       NOT NULL,
    operation_type          VARCHAR(40)  NOT NULL,
    storage_scope           VARCHAR(40)  NOT NULL,
    file_display_name       VARCHAR(255) NOT NULL,
    file_extension          VARCHAR(32)  NULL,
    mime_type               VARCHAR(120) NULL,
    file_size_bytes         BIGINT       NOT NULL DEFAULT 0,
    sha256_hash             CHAR(64)     NULL,
    storage_reference_id    VARCHAR(100) NULL,
    status                  VARCHAR(32)  NOT NULL,
    verification_status     VARCHAR(40)  NOT NULL DEFAULT 'NOT_VERIFIED',
    error_category          VARCHAR(64)  NULL,
    result_details          TEXT         NULL,
    is_disposable_demo      BOOLEAN      NOT NULL DEFAULT FALSE,
    temp_file_deleted       BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_file_ops_uuid UNIQUE (operation_uuid),
    CONSTRAINT fk_file_ops_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_file_ops_user_created (user_id, created_at DESC),
    INDEX idx_file_ops_status (status),
    INDEX idx_file_ops_type (operation_type),
    INDEX idx_file_ops_storage_ref (storage_reference_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS operation_audit_logs (
    id                   BIGINT AUTO_INCREMENT PRIMARY KEY,
    audit_uuid           VARCHAR(36)  NOT NULL,
    operation_id         BIGINT       NULL,
    user_id              BIGINT       NOT NULL,
    operation_type       VARCHAR(40)  NOT NULL,
    file_display_name    VARCHAR(255) NULL,
    file_size_bytes      BIGINT       NULL,
    sha256_hash          CHAR(64)     NULL,
    status               VARCHAR(32)  NOT NULL,
    error_category       VARCHAR(64)  NULL,
    result_details       TEXT         NULL,
    storage_reference_id VARCHAR(100) NULL,
    client_ip            VARCHAR(64)  NULL,
    created_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_audit_uuid UNIQUE (audit_uuid),
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_audit_operation FOREIGN KEY (operation_id) REFERENCES file_operations (id) ON DELETE SET NULL,
    INDEX idx_audit_user_created (user_id, created_at DESC),
    INDEX idx_audit_status (status),
    INDEX idx_audit_type (operation_type)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reports (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    report_uuid             VARCHAR(36)  NOT NULL,
    user_id                 BIGINT       NOT NULL,
    operation_id            BIGINT       NULL,
    title                   VARCHAR(200) NOT NULL,
    operation_type          VARCHAR(40)  NOT NULL,
    file_display_name       VARCHAR(255) NULL,
    file_size_bytes         BIGINT       NULL,
    sha256_hash             CHAR(64)     NULL,
    operation_status        VARCHAR(32)  NOT NULL,
    verification_result     VARCHAR(255) NOT NULL,
    limitations_summary     TEXT         NOT NULL,
    sanitization_guidance   TEXT         NULL,
    created_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_report_uuid UNIQUE (report_uuid),
    CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_reports_op FOREIGN KEY (operation_id) REFERENCES file_operations (id) ON DELETE SET NULL,
    INDEX idx_reports_user_created (user_id, created_at DESC)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rag_documents (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    doc_key          VARCHAR(100) NOT NULL,
    title            VARCHAR(255) NOT NULL,
    source_name      VARCHAR(160) NOT NULL,
    source_version   VARCHAR(64)  NOT NULL,
    publication_date VARCHAR(40)  NOT NULL,
    source_url       VARCHAR(500) NOT NULL,
    category         VARCHAR(80)  NOT NULL,
    chunk_count      INT          NOT NULL DEFAULT 0,
    indexed_mode     VARCHAR(40)  NOT NULL DEFAULT 'LOCAL_CHUNKS',
    content_hash     CHAR(64)     NOT NULL,
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_rag_doc_key UNIQUE (doc_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS system_settings (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    setting_key   VARCHAR(100) NOT NULL,
    setting_value VARCHAR(500) NOT NULL,
    description   VARCHAR(255) NULL,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_setting_key UNIQUE (setting_key)
) ENGINE=InnoDB;

INSERT IGNORE INTO system_settings (setting_key, setting_value, description) VALUES
    ('max_upload_size_bytes', '26214400', 'Maximum allowed server temp upload size (25 MB)'),
    ('temp_file_retention_hours', '24', 'Automatic cleanup window for isolated temp files'),
    ('browser_encryption_algorithm', 'AES-256-GCM', 'Client-side Web Crypto authenticated encryption algorithm'),
    ('rag_assistant_mode', 'ADVISORY_ONLY', 'AI assistant is strictly advisory and cannot execute file actions');
