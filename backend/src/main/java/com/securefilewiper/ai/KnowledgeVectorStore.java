package com.securefilewiper.ai;

import java.util.List;

/**
 * Clean abstraction for RAG vector retrieval.
 * Currently backed by Spring AI SimpleVectorStore (when Gemini API key is configured)
 * or LocalRetrievalVectorStore (deterministic lexical fallback).
 * Can be swapped for PgVector, Qdrant, Chroma, or Milvus without changing RagSecurityService.
 */
public interface KnowledgeVectorStore {

    void indexChunks(List<KnowledgeChunk> chunks);

    List<ScoredChunk> search(String query, int topK);

    String getModeName();

    record ScoredChunk(KnowledgeChunk chunk, double score) {}
}
