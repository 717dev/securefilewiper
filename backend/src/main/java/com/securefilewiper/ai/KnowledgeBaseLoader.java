package com.securefilewiper.ai;

import com.securefilewiper.model.RagDocument;
import com.securefilewiper.repository.RagDocumentRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;

@Component
public class KnowledgeBaseLoader {

    private static final Logger log = LoggerFactory.getLogger(KnowledgeBaseLoader.class);
    private static final int CHUNK_TARGET_CHARS = 750;
    private static final int CHUNK_OVERLAP_CHARS = 120;

    private final RagDocumentRepository ragDocumentRepository;
    private final LocalRetrievalVectorStore localVectorStore;
    private final List<KnowledgeChunk> loadedChunks = new ArrayList<>();

    public KnowledgeBaseLoader(RagDocumentRepository ragDocumentRepository,
                               LocalRetrievalVectorStore localVectorStore) {
        this.ragDocumentRepository = ragDocumentRepository;
        this.localVectorStore = localVectorStore;
    }

    @PostConstruct
    public void init() {
        try {
            PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
            Resource[] resources = resolver.getResources("classpath:knowledge/*.md");
            Arrays.sort(resources, Comparator.comparing(r -> Optional.ofNullable(r.getFilename()).orElse("")));

            loadedChunks.clear();
            for (Resource resource : resources) {
                ingestResource(resource);
            }
            localVectorStore.indexChunks(loadedChunks);
            log.info("Loaded {} trusted knowledge chunks from {} documents.", loadedChunks.size(), resources.length);
        } catch (IOException e) {
            log.error("Failed loading knowledge base documents: {}", e.getMessage());
        }
    }

    public List<KnowledgeChunk> getAllChunks() {
        return Collections.unmodifiableList(loadedChunks);
    }

    private void ingestResource(Resource resource) throws IOException {
        String raw = resource.getContentAsString(StandardCharsets.UTF_8);
        String contentHash = sha256(raw);

        Map<String, String> meta = new HashMap<>();
        String body = raw;
        if (raw.startsWith("---")) {
            int endIdx = raw.indexOf("\n---", 3);
            if (endIdx > 0) {
                String frontmatter = raw.substring(3, endIdx).trim();
                for (String line : frontmatter.split("\\R")) {
                    int colon = line.indexOf(':');
                    if (colon > 0) {
                        meta.put(line.substring(0, colon).trim(), line.substring(colon + 1).trim());
                    }
                }
                body = raw.substring(endIdx + 4).trim();
            }
        }

        String docKey = meta.getOrDefault("docKey", resource.getFilename());
        String title = meta.getOrDefault("title", docKey);
        String sourceName = meta.getOrDefault("sourceName", "Trusted Security Reference");
        String sourceVersion = meta.getOrDefault("sourceVersion", "1.0");
        String publicationDate = meta.getOrDefault("publicationDate", "2025-01-01");
        String sourceUrl = meta.getOrDefault("sourceUrl", "https://csrc.nist.gov/");
        String category = meta.getOrDefault("category", "SECURITY");

        String cleaned = cleanText(body);
        List<String> textChunks = chunkText(cleaned);

        for (int i = 0; i < textChunks.size(); i++) {
            loadedChunks.add(new KnowledgeChunk(
                    docKey + "#c" + (i + 1),
                    docKey, title, sourceName, sourceVersion, publicationDate, sourceUrl, category, textChunks.get(i)
            ));
        }

        upsertMetadata(docKey, title, sourceName, sourceVersion, publicationDate, sourceUrl,
                category, textChunks.size(), contentHash);
    }

    private void upsertMetadata(String docKey, String title, String sourceName, String sourceVersion,
                                String publicationDate, String sourceUrl, String category,
                                int chunkCount, String contentHash) {
        try {
            RagDocument doc = ragDocumentRepository.findByDocKey(docKey).orElseGet(RagDocument::new);
            doc.setDocKey(docKey);
            doc.setTitle(title);
            doc.setSourceName(sourceName);
            doc.setSourceVersion(sourceVersion);
            doc.setPublicationDate(publicationDate);
            doc.setSourceUrl(sourceUrl);
            doc.setCategory(category);
            doc.setChunkCount(chunkCount);
            doc.setIndexedMode("LOCAL_CHUNKS");
            doc.setContentHash(contentHash);
            ragDocumentRepository.save(doc);
        } catch (Exception e) {
            log.warn("Could not persist rag_documents metadata for {}: {}", docKey, e.getMessage());
        }
    }

    private String cleanText(String text) {
        return text.replace("\r\n", "\n")
                .replaceAll("\n{3,}", "\n\n")
                .trim();
    }

    private List<String> chunkText(String cleaned) {
        List<String> chunks = new ArrayList<>();
        String[] paragraphs = cleaned.split("\n\n");
        StringBuilder current = new StringBuilder();

        for (String para : paragraphs) {
            String trimmed = para.trim();
            if (trimmed.isEmpty()) continue;

            if (current.length() > 0 && current.length() + trimmed.length() + 2 > CHUNK_TARGET_CHARS) {
                chunks.add(current.toString().trim());
                String tail = current.length() > CHUNK_OVERLAP_CHARS
                        ? current.substring(current.length() - CHUNK_OVERLAP_CHARS)
                        : current.toString();
                current = new StringBuilder(tail.trim()).append("\n\n");
            }
            current.append(trimmed).append("\n\n");
        }
        if (current.length() > 0 && !current.toString().isBlank()) {
            chunks.add(current.toString().trim());
        }
        return chunks.isEmpty() ? List.of(cleaned) : chunks;
    }

    private String sha256(String input) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            return "0".repeat(64);
        }
    }
}
