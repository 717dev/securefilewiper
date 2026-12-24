package com.securefilewiper.ai;

import org.springframework.stereotype.Component;

import java.util.*;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Pattern;

@Component
public class LocalRetrievalVectorStore implements KnowledgeVectorStore {

    private static final Pattern NON_ALNUM = Pattern.compile("[^a-z0-9]+");
    private static final Set<String> STOP_WORDS = Set.of(
            "the", "and", "for", "are", "but", "not", "you", "all", "can", "had", "her",
            "was", "one", "our", "out", "day", "get", "has", "him", "his", "how", "man",
            "new", "now", "old", "see", "two", "way", "who", "did", "its", "let", "put",
            "say", "she", "too", "use", "with", "that", "this", "from", "they", "what",
            "which", "when", "where", "why", "have", "will", "been", "does", "into", "about"
    );

    private final List<IndexedChunk> indexed = new CopyOnWriteArrayList<>();

    @Override
    public void indexChunks(List<KnowledgeChunk> chunks) {
        List<IndexedChunk> next = new ArrayList<>();
        for (KnowledgeChunk chunk : chunks) {
            String combined = (chunk.title() + " " + chunk.category() + " " + chunk.content()).toLowerCase(Locale.ROOT);
            Map<String, Integer> freq = tokenize(combined);
            double norm = Math.sqrt(freq.values().stream().mapToDouble(v -> v * v).sum());
            next.add(new IndexedChunk(chunk, freq, norm));
        }
        indexed.clear();
        indexed.addAll(next);
    }

    @Override
    public List<ScoredChunk> search(String query, int topK) {
        if (query == null || query.isBlank() || indexed.isEmpty()) {
            return List.of();
        }
        Map<String, Integer> qFreq = tokenize(query.toLowerCase(Locale.ROOT));
        if (qFreq.isEmpty()) {
            return List.of();
        }
        double qNorm = Math.sqrt(qFreq.values().stream().mapToDouble(v -> v * v).sum());

        List<ScoredChunk> scored = new ArrayList<>();
        for (IndexedChunk ic : indexed) {
            double dot = 0.0;
            for (Map.Entry<String, Integer> e : qFreq.entrySet()) {
                Integer dVal = ic.termFreq.get(e.getKey());
                if (dVal != null) {
                    dot += e.getValue() * dVal;
                }
            }
            if (dot > 0.0 && ic.norm > 0.0 && qNorm > 0.0) {
                double cosine = dot / (qNorm * ic.norm);
                // Small boost if exact query terms match title
                String titleLower = ic.chunk.title().toLowerCase(Locale.ROOT);
                double boost = 0.0;
                for (String term : qFreq.keySet()) {
                    if (titleLower.contains(term)) boost += 0.04;
                }
                scored.add(new ScoredChunk(ic.chunk, Math.min(1.0, cosine + boost)));
            }
        }

        scored.sort(Comparator.comparingDouble(ScoredChunk::score).reversed());
        return scored.stream().limit(Math.max(1, topK)).toList();
    }

    @Override
    public String getModeName() {
        return "LOCAL_RETRIEVAL_FALLBACK";
    }

    private Map<String, Integer> tokenize(String text) {
        Map<String, Integer> freq = new HashMap<>();
        for (String raw : NON_ALNUM.split(text)) {
            if (raw.length() < 2 || STOP_WORDS.contains(raw)) continue;
            freq.merge(raw, 1, Integer::sum);
        }
        return freq;
    }

    private record IndexedChunk(KnowledgeChunk chunk, Map<String, Integer> termFreq, double norm) {}
}
