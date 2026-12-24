# Database Schema (MySQL 8.0)

Schema initialization script: [`backend/src/main/resources/db/schema.sql`](../backend/src/main/resources/db/schema.sql).

## ER Diagram

```mermaid
erDiagram
    users ||--o{ user_roles : has
    users ||--o{ file_operations : owns
    users ||--o{ operation_audit_logs : records
    users ||--o{ reports : generates
    file_operations ||--o{ operation_audit_logs : logs
    file_operations ||--o{ reports : summarizes

    users {
        bigint id PK
        varchar username UK
        varchar email UK
        varchar full_name
        varchar password_hash
        boolean enabled
        timestamp created_at
        timestamp updated_at
    }
    user_roles {
        bigint id PK
        bigint user_id FK
        varchar role_name
    }
    file_operations {
        bigint id PK
        varchar operation_uuid UK
        bigint user_id FK
        varchar operation_type
        varchar storage_scope
        varchar file_display_name
        bigint file_size_bytes
        char sha256_hash
        varchar storage_reference_id
        varchar status
        varchar verification_status
        boolean is_disposable_demo
        boolean temp_file_deleted
    }
    operation_audit_logs {
        bigint id PK
        varchar audit_uuid UK
        bigint operation_id FK
        bigint user_id FK
        varchar operation_type
        varchar status
        varchar client_ip
        timestamp created_at
    }
    reports {
        bigint id PK
        varchar report_uuid UK
        bigint user_id FK
        bigint operation_id FK
        varchar title
        varchar operation_status
        varchar verification_result
        text limitations_summary
    }
    rag_documents {
        bigint id PK
        varchar doc_key UK
        varchar title
        varchar source_name
        varchar source_version
        varchar source_url
        int chunk_count
        varchar indexed_mode
        char content_hash
    }
    system_settings {
        bigint id PK
        varchar setting_key UK
        varchar setting_value
    }
```

## Data Minimization Rule
MySQL **never** stores:
- Raw encryption keys
- Plaintext passwords (BCrypt cost 12 only)
- Sensitive file contents
- Unnecessary confidential metadata
