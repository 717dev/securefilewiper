package com.securefilewiper.ai;

public record KnowledgeChunk(
        String chunkId,
        String docKey,
        String title,
        String sourceName,
        String sourceVersion,
        String publicationDate,
        String sourceUrl,
        String category,
        String content
) {}
