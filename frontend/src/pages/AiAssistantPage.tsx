import React, { useEffect, useState } from 'react';
import { Bot, Send, BookOpen, ShieldAlert, ExternalLink, Loader2 } from 'lucide-react';
import { api, extractApiError } from '../api/client';
import type { AiChatResponse, RagSourceSummary } from '../types';

const SUGGESTED_QUESTIONS = [
  'Why can deleted USB data be recovered?',
  'What is wear leveling and Flash Translation Layer?',
  'Difference between HDD and SSD sanitization?',
  'What are NIST Clear, Purge and Destroy?',
  'Why is quick format insufficient?',
  'What is cryptographic erasure?',
];

interface Message {
  role: 'user' | 'assistant';
  text: string;
  response?: AiChatResponse;
}

export function AiAssistantPage() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [sources, setSources] = useState<RagSourceSummary[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api
      .get<RagSourceSummary[]>('/ai/sources')
      .then(({ data }) => setSources(data))
      .catch(() => {});
  }, []);

  const askQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setQuestion('');
    setSending(true);
    try {
      const { data } = await api.post<AiChatResponse>('/ai/chat', { question: trimmed });
      setMessages((prev) => [...prev, { role: 'assistant', text: data.answer, response: data }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error querying assistant: ${extractApiError(err)}` },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askQuestion(question);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Bot className="h-6 w-6 text-cyan-400" /> AI Security Assistant (RAG)
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Retrieval-Augmented Generation backed by Spring AI, `SimpleVectorStore`, Google Gemini, and curated trusted security references.
        </p>
      </div>

      <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex items-center gap-2.5">
        <ShieldAlert className="h-4 w-4 text-cyan-500 shrink-0" />
        <span>
          <strong>Advisory Only:</strong> The AI assistant cannot execute file deletions, overwrites, or hardware sanitization commands. Retrieved text is treated as untrusted reference data to resist prompt injection.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat Panel */}
        <div className="lg:col-span-2 card-panel flex flex-col min-h-[520px] max-h-[680px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="space-y-4 py-6">
                <p className="text-sm font-semibold text-slate-900 dark:text-white text-center">
                  Ask a storage sanitization or cryptography question
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void askQuestion(q)}
                      className="rounded-full border border-slate-200 dark:border-cyber-border bg-slate-50 dark:bg-cyber-bg/70 hover:border-cyan-500/50 px-3.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 transition"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-100 dark:bg-cyber-elevated text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-cyber-border'
                    }`}
                  >
                    {m.response && (
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="badge bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 text-[10px]">
                          {m.response.mode}
                        </span>
                        <span className="text-[10px] text-slate-500">{m.response.modelUsed}</span>
                      </div>
                    )}
                    <div className="whitespace-pre-wrap">{m.text}</div>

                    {m.response && m.response.citations.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-cyber-border space-y-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Retrieved Sources ({m.response.citations.length})
                        </p>
                        {m.response.citations.map((c, ci) => (
                          <div
                            key={ci}
                            className="rounded-lg bg-white/70 dark:bg-cyber-bg/70 border border-slate-200 dark:border-cyber-border p-2.5 text-[11px]"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold text-slate-900 dark:text-white">{c.title}</span>
                              <span className="font-mono text-[10px] text-cyan-500 shrink-0">
                                {c.relevanceScore.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-slate-500 text-[10px] mt-0.5">
                              {c.sourceName} · {c.sourceVersion}
                            </p>
                            <a
                              href={c.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-[10px] text-cyan-500 hover:underline"
                            >
                              Reference <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-500" /> Retrieving trusted documentation...
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="border-t border-slate-200 dark:border-cyber-border p-3 flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about NIST SP 800-88, wear leveling, NVMe Sanitize, AES-GCM..."
              className="input-field"
              disabled={sending}
            />
            <button type="submit" disabled={!question.trim() || sending} className="btn-primary shrink-0">
              <Send className="h-4 w-4" /> Ask
            </button>
          </form>
        </div>

        {/* Indexed Knowledge Sources */}
        <div className="card-panel p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-cyan-400" /> Trusted Knowledge Sources
          </h2>
          <p className="text-[11px] text-slate-500">
            Ingested, cleaned, chunked, and tagged with metadata on server startup.
          </p>
          <ul className="space-y-2.5">
            {sources.map((s) => (
              <li
                key={s.docKey}
                className="rounded-lg border border-slate-200 dark:border-cyber-border p-3 text-xs space-y-1"
              >
                <p className="font-semibold text-slate-900 dark:text-white leading-snug">{s.title}</p>
                <p className="text-[11px] text-slate-500">{s.sourceName}</p>
                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                  <span>{s.chunkCount} chunks</span>
                  <span className="font-mono text-cyan-500">{s.indexedMode}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
