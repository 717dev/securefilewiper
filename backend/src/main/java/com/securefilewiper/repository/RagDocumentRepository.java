package com.securefilewiper.repository;

import com.securefilewiper.model.RagDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RagDocumentRepository extends JpaRepository<RagDocument, Long> {
    Optional<RagDocument> findByDocKey(String docKey);
}
