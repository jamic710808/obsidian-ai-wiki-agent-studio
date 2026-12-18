import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileText,
  GitFork,
  Lightbulb,
  PanelRightOpen,
  RotateCcw,
  Send,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, subscribeToEvents } from "../../api/client";
import type { AnswerResult, Citation } from "../../api/types";
import { ErrorState, LoadingState } from "../../components/AsyncState";
import { MarkdownView } from "../../components/MarkdownView";
import { StatusBadge } from "../../components/StatusBadge";
import { useUIStore } from "../../state/ui";

const stageLabels: Record<string, string> = {
  retrieving: "檢索知識",
  organizing: "整理證據",
  generating: "生成回答",
};

export function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const answerFromUrl = searchParams.get("answer");
  const draft = useUIStore((state) => state.chatDraft);
  const setDraft = useUIStore((state) => state.setChatDraft);
  const [activeAnswerId, setActiveAnswerId] = useState<string | null>(answerFromUrl);
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [streamContent, setStreamContent] = useState("");
  const [streamStage, setStreamStage] = useState<string | null>(null);
  const [streamMessage, setStreamMessage] = useState("");
  const [streamResult, setStreamResult] = useState<AnswerResult | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [evidenceAnswer, setEvidenceAnswer] = useState<AnswerResult | null>(null);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [evidencePanelDismissed, setEvidencePanelDismissed] = useState(false);
  const [copiedAnswerId, setCopiedAnswerId] = useState<string | null>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const previousConversationId = useRef(conversationId);
  const messageIdsBeforeSubmit = useRef<Set<string>>(new Set());

  const bootstrap = useQuery({ queryKey: ["bootstrap"], queryFn: api.bootstrap });
  const suggested = useQuery({ queryKey: ["suggested-questions"], queryFn: api.suggestedQuestions });
  const conversation = useQuery({
    queryKey: ["conversation", conversationId],
    queryFn: () => api.conversation(conversationId!),
    enabled: Boolean(conversationId),
  });

  useEffect(() => {
    const answerId = activeAnswerId ?? answerFromUrl;
    if (!answerId) return;
    setActiveAnswerId(answerId);
    let finished = false;
    const applyTerminalResult = (result: AnswerResult) => {
      finished = true;
      setStreamResult(result);
      setStreamContent(result.content);
      setStreamStage(null);
      setStreamError(result.status === "failed" ? result.error?.message ?? "回答未完成，可以重新生成" : null);
      setActiveAnswerId(null);
      setPendingQuestion(null);
      messageIdsBeforeSubmit.current.clear();
      if (result.citations.length > 0) {
        setEvidencePanelDismissed(false);
        setEvidenceAnswer(result);
        setSelectedCitation(result.citations[0]);
      }
      void queryClient.invalidateQueries({ queryKey: ["conversation", conversationId] });
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
      setSearchParams({}, { replace: true });
    };
    const close = subscribeToEvents(
      `/answers/${answerId}/events`,
      ["stage", "chunk", "final", "error"],
      (event) => {
        if (event.type === "stage") {
          const payload = event.data as { stage?: string; message?: string };
          setStreamStage(payload.stage ?? null);
          setStreamMessage(payload.message ?? "");
        }
        if (event.type === "chunk") {
          const payload = event.data as { text?: string };
          setStreamContent((current) => current + (payload.text ?? ""));
        }
        if (event.type === "final") {
          const result = event.data as unknown as AnswerResult;
          applyTerminalResult(result);
        }
        if (event.type === "error") {
          const result = event.data as unknown as AnswerResult;
          if (result.answerId) {
            applyTerminalResult(result);
          } else {
            finished = true;
            const payload = event.data as { message?: string };
            setStreamStage(null);
            setStreamError(payload.message ?? "回答事件連線已中斷");
          }
        }
      },
      () => {
        if (finished) return;
        void api.answer(answerId).then((result) => {
          if (["completed", "insufficient", "failed"].includes(result.status)) {
            applyTerminalResult(result);
          }
        });
      },
    );
    return close;
  }, [activeAnswerId, answerFromUrl, conversationId, queryClient, setSearchParams]);

  const askMutation = useMutation({
    mutationFn: async (question: string) => {
      const currentConversationId = conversationId ?? (await api.createConversation()).conversationId;
      const result = await api.ask(currentConversationId, question);
      return { ...result, question, createdConversation: !conversationId };
    },
    onMutate: (question) => {
      setPendingQuestion(question);
      setStreamContent("");
      setStreamResult(null);
      setStreamError(null);
      setStreamStage("retrieving");
      setStreamMessage("正在接收問題");
      setEvidenceAnswer(null);
      setSelectedCitation(null);
      setEvidencePanelDismissed(false);
    },
    onSuccess: (result) => {
      setDraft("");
      if (result.createdConversation) {
        navigate(`/conversations/${result.conversationId}?answer=${result.answerId}`, { replace: true });
      } else {
        setActiveAnswerId(result.answerId);
      }
      void queryClient.invalidateQueries({ queryKey: ["bootstrap"] });
    },
    onError: (error) => {
      setPendingQuestion(null);
      messageIdsBeforeSubmit.current.clear();
      setStreamStage(null);
      setStreamError(error.message);
    },
  });

  const retryMutation = useMutation({
    mutationFn: (answerId: string) => api.retryAnswer(answerId),
    onSuccess: (result) => {
      setStreamContent("");
      setStreamResult(null);
      setStreamError(null);
      setStreamStage("retrieving");
      setActiveAnswerId(result.answerId);
    },
  });

  const messages = conversation.data?.messages ?? [];
  const persistedAnswerIds = useMemo(
    () => new Set(messages.flatMap((message) => message.answer ? [message.answer.answerId] : [])),
    [messages],
  );
  const latestPersistedAnswer = useMemo(
    () => [...messages].reverse().find((message) => message.answer)?.answer ?? null,
    [messages],
  );
  const streamHasBeenPersisted = Boolean(streamResult?.answerId && persistedAnswerIds.has(streamResult.answerId));
  const showStreamingMessage = Boolean(streamStage || streamContent || streamError) && !streamHasBeenPersisted;
  const pendingQuestionHasBeenPersisted = Boolean(
    pendingQuestion && messages.some((message) => (
      message.role === "user"
      && message.content.trim() === pendingQuestion.trim()
      && !messageIdsBeforeSubmit.current.has(message.messageId)
    )),
  );
  const showPendingQuestion = Boolean(pendingQuestion) && !pendingQuestionHasBeenPersisted;
  const isBusy = askMutation.isPending || Boolean(streamStage);
  const hasKnowledge = Boolean(bootstrap.data?.snapshot);
  const canAsk = bootstrap.data?.model.status === "available" && hasKnowledge && !isBusy;
  const isEmpty = !conversationId || (!conversation.isLoading && messages.length === 0 && !pendingQuestion);
  const citations = streamResult?.citations ?? [];

  useEffect(() => {
    if (previousConversationId.current && previousConversationId.current !== conversationId) {
      setPendingQuestion(null);
      setStreamContent("");
      setStreamStage(null);
      setStreamMessage("");
      setStreamResult(null);
      setStreamError(null);
      setEvidenceAnswer(null);
      setSelectedCitation(null);
      setEvidencePanelDismissed(false);
    }
    previousConversationId.current = conversationId;
  }, [conversationId]);

  useEffect(() => {
    if (!evidencePanelDismissed && !evidenceAnswer && latestPersistedAnswer?.citations.length) {
      setEvidenceAnswer(latestPersistedAnswer);
      setSelectedCitation(latestPersistedAnswer.citations[0]);
    }
  }, [evidenceAnswer, evidencePanelDismissed, latestPersistedAnswer]);

  const submit = (question = draft) => {
    const normalized = question.trim();
    if (!normalized || !canAsk) return;
    messageIdsBeforeSubmit.current = new Set(messages.map((message) => message.messageId));
    askMutation.mutate(normalized);
  };

  const copyAnswer = async (answerId: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedAnswerId(answerId);
    window.setTimeout(() => setCopiedAnswerId((current) => current === answerId ? null : current), 1600);
  };

  const openEvidence = (result: AnswerResult, citation?: Citation) => {
    setEvidencePanelDismissed(false);
    setEvidenceAnswer(result);
    setSelectedCitation(citation ?? result.citations[0] ?? null);
  };

  const currentTitle = conversation.data?.title ?? "知識問答";
  const citationByIndex = useMemo(
    () => new Map(citations.map((citation) => [citation.index, citation])),
    [citations],
  );

  return (
    <div className={`chat-workspace${evidenceAnswer ? " chat-workspace--evidence" : ""}`}>
      <section className={`chat-main${isEmpty ? " chat-main--empty" : ""}`}>
        {!isEmpty ? <header className="chat-header">
          <div>
            <span className="eyebrow">知識問答</span>
            <h1>{currentTitle}</h1>
          </div>
          {bootstrap.data?.snapshot ? (
            <div className="chat-version">
              <span className="status-dot status-dot--ok" />
              當前知識版本 {bootstrap.data.snapshot.version}
            </div>
          ) : null}
        </header> : null}

        {bootstrap.data && !bootstrap.data.snapshot ? (
          <div className="inline-notice inline-notice--warning">
            <FileText size={17} />
            <div><strong>「{bootstrap.data.project.name}」尚無已發佈知識</strong><span>請先匯入原始檔案並確認編譯結果，即可在此進行帶引用的知識問答。</span></div>
            <Link to="/sources">前往資料管理 <ChevronRight size={14} /></Link>
          </div>
        ) : null}

        {bootstrap.data && bootstrap.data.model.status !== "available" ? (
          <div className="inline-notice inline-notice--warning">
            <Settings size={17} />
            <div><strong>{bootstrap.data.model.name || "AI 模型"} 尚未就緒</strong><span>完成模型設定與連線測試後即可進行帶引用的知識問答。</span></div>
            <Link to="/settings">前往設定 <ChevronRight size={14} /></Link>
          </div>
        ) : null}

        <div className={`chat-scroll${isEmpty ? " chat-scroll--welcome" : ""}`}>
          {conversation.isLoading ? <LoadingState label="正在讀取對話" /> : null}
          {conversation.isError ? <ErrorState message={conversation.error.message} onRetry={() => conversation.refetch()} /> : null}

          {isEmpty ? (
            <motion.div className="chat-welcome" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
              <div className="chat-welcome__mark"><Sparkles size={24} /></div>
              <span className="eyebrow">基於當前知識版本回答</span>
              <h2>從已有資料中獲得可追溯的答案</h2>
              <p>每個關鍵結論都連結至原始資料，你可以繼續閱讀知識頁面，或在圖譜中檢視相關概念。</p>
              <div className="suggestion-grid">
                {(suggested.data?.items ?? []).map((question, index) => (
                  <button key={question.questionId} onClick={() => submit(question.text)} disabled={!canAsk} type="button">
                    <span><Lightbulb size={16} /> 推薦問題 {index + 1}</span>
                    <strong>{question.text}</strong>
                    <ArrowRight size={16} />
                  </button>
                ))}
              </div>
              {bootstrap.data && !bootstrap.data.snapshot ? (
                <Link className="button button--primary" to="/sources">
                  匯入第一份資料 <ArrowRight size={15} />
                </Link>
              ) : null}
            </motion.div>
          ) : null}

          {!isEmpty ? <div className="message-list" aria-live="polite">
            {messages.map((message) => (
              <article key={message.messageId} className={`message message--${message.role}`}>
                <div className="message__avatar">
                  {message.role === "user" ? <span>你</span> : <img src="/ff-llm-wiki-logo.png" alt="" />}
                </div>
                <div className="message__body">
                  <div className="message__meta">{message.role === "user" ? "你的問題" : "知識回答"}</div>
                  {message.role === "assistant" ? (
                    <MarkdownView
                      content={message.content}
                      onCitation={(index) => {
                        const citation = message.answer?.citations.find((item) => item.index === index);
                        if (citation && message.answer) openEvidence(message.answer, citation);
                      }}
                    />
                  ) : <p>{message.content}</p>}
                  {message.answer ? (
                    <AnswerFooter
                      result={message.answer}
                      onCitation={(citation) => openEvidence(message.answer!, citation)}
                      onOpenEvidence={() => openEvidence(message.answer!)}
                      onCopy={() => copyAnswer(message.answer!.answerId, message.content)}
                      copied={copiedAnswerId === message.answer.answerId}
                    />
                  ) : null}
                </div>
              </article>
            ))}

            {showPendingQuestion ? (
              <article className="message message--user message--pending">
                <div className="message__avatar"><span>你</span></div>
                <div className="message__body"><div className="message__meta">你的問題</div><p>{pendingQuestion}</p></div>
              </article>
            ) : null}

            {showStreamingMessage ? (
              <article className="message message--assistant message--streaming">
                <div className="message__avatar"><img src="/ff-llm-wiki-logo.png" alt="" /></div>
                <div className="message__body">
                  <div className="message__meta">知識回答</div>
                  {streamStage ? (
                    <div className="answer-progress">
                      <span className="answer-progress__pulse" />
                      <div><strong>{stageLabels[streamStage] ?? "正在處理"}</strong><span>{streamMessage}</span></div>
                      <div className="answer-progress__steps">
                        {Object.keys(stageLabels).map((stage) => <i key={stage} className={stage === streamStage ? "is-active" : ""} />)}
                      </div>
                    </div>
                  ) : null}
                  {streamContent ? (
                    <MarkdownView
                      className={streamStage === "generating" ? "markdown-body--streaming" : ""}
                      content={streamContent}
                      onCitation={(index) => {
                        const citation = citationByIndex.get(index);
                        if (citation && streamResult) openEvidence(streamResult, citation);
                      }}
                    />
                  ) : null}
                  {streamError ? (
                    <div className="answer-error">
                      <strong>這次回答沒有完成</strong><span>{streamError}</span>
                      {streamResult?.answerId ? <button className="button button--secondary" onClick={() => retryMutation.mutate(streamResult.answerId)} type="button"><RotateCcw size={15} />重新生成</button> : null}
                    </div>
                  ) : null}
                  {streamResult && !streamError ? (
                    <AnswerFooter
                      result={streamResult}
                      onCitation={(citation) => openEvidence(streamResult, citation)}
                      onOpenEvidence={() => openEvidence(streamResult)}
                      onCopy={() => copyAnswer(streamResult.answerId, streamResult.content)}
                      copied={copiedAnswerId === streamResult.answerId}
                    />
                  ) : null}
                </div>
              </article>
            ) : null}
          </div> : null}
        </div>

        <div className="composer-wrap">
          <div className={`composer${isBusy ? " composer--busy" : ""}`}>
            <textarea
              ref={composerRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submit();
                }
              }}
              placeholder={hasKnowledge ? "詢問當前知識中的規則、流程、關係或依據…" : "請先於「資料管理」匯入並確認資料後再提問…"}
              rows={1}
              maxLength={4000}
              disabled={isBusy || !hasKnowledge}
            />
            <button className="composer__send" type="button" onClick={() => submit()} disabled={!draft.trim() || !canAsk} aria-label="傳送問題">
              <Send size={18} />
            </button>
          </div>
          <span className="composer-hint">Enter 傳送 · Shift + Enter 換行 · 回答僅依據目前知識及其來源</span>
        </div>
      </section>

      <AnimatePresence>
        {evidenceAnswer ? (
          <EvidencePanel
            result={evidenceAnswer}
            selectedCitation={selectedCitation}
            onSelect={setSelectedCitation}
            onClose={() => {
              setEvidenceAnswer(null);
              setSelectedCitation(null);
              setEvidencePanelDismissed(true);
            }}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function EvidencePanel({
  result,
  selectedCitation,
  onSelect,
  onClose,
}: {
  result: AnswerResult;
  selectedCitation: Citation | null;
  onSelect: (citation: Citation | null) => void;
  onClose: () => void;
}) {
  const cardRefs = useRef(new Map<number, HTMLElement>());

  useEffect(() => {
    if (!selectedCitation) return;
    window.requestAnimationFrame(() => {
      cardRefs.current.get(selectedCitation.index)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }, [selectedCitation]);

  return (
    <motion.aside
      className="evidence-panel"
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 24 }}
    >
      <header>
        <div>
          <span className="eyebrow">採用 {result.usedSourceCount} · 檢索 {result.retrievedSourceCount}</span>
          <h2>來源證據</h2>
        </div>
        <div className="evidence-panel__header-actions">
          {selectedCitation ? <button type="button" onClick={() => onSelect(null)}>全部摺疊</button> : null}
          <button className="icon-button" type="button" onClick={onClose} aria-label="關閉來源證據"><X size={16} /></button>
        </div>
      </header>
      <div className="evidence-panel__list">
        {result.citations.map((citation) => {
          const expanded = selectedCitation?.index === citation.index;
          return (
            <article
              key={`${result.answerId}-${citation.index}`}
              ref={(node) => {
                if (node) cardRefs.current.set(citation.index, node);
                else cardRefs.current.delete(citation.index);
              }}
              className={`evidence-source-card${expanded ? " is-expanded" : ""}`}
            >
              <button
                className="evidence-source-card__trigger"
                type="button"
                onClick={() => onSelect(expanded ? null : citation)}
                aria-expanded={expanded}
              >
                <span className="evidence-source-card__index">{citation.index}</span>
                <span className="evidence-source-card__summary">
                  <small>{citation.knowledgeTitle ?? "原始資料"}</small>
                  <strong>{citation.sourceTitle}</strong>
                  <em>{citation.sourceVersionId}</em>
                </span>
                <ChevronDown size={15} />
              </button>
              <AnimatePresence initial={false}>
                {expanded ? (
                  <motion.div
                    className="evidence-source-card__detail"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                  >
                    <blockquote>{citation.quote}</blockquote>
                    <div className="evidence-location">原文位置：字元 {citation.charStart}–{citation.charEnd}</div>
                    <div className="evidence-panel__actions">
                      {citation.knowledgeId ? (
                        <Link className="button button--primary" to={`/knowledge/${citation.knowledgeId}`}>
                          <BookOpenText size={14} />閱讀知識頁面
                        </Link>
                      ) : null}
                      <Link className="button button--secondary" to={`/sources?source=${encodeURIComponent(citation.sourceId)}&version=${encodeURIComponent(citation.sourceVersionId)}`}>
                        <FileText size={14} />檢視原始資料
                      </Link>
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </article>
          );
        })}
      </div>
    </motion.aside>
  );
}

function AnswerFooter({
  result,
  onCitation,
  onOpenEvidence,
  onCopy,
  copied,
}: {
  result: AnswerResult;
  onCitation: (citation: Citation) => void;
  onOpenEvidence: () => void;
  onCopy: () => void;
  copied: boolean;
}) {
  const navigate = useNavigate();
  const setGraphSelectedId = useUIStore((state) => state.setGraphSelectedId);
  return (
    <footer className="answer-footer">
      <div className="answer-evidence-summary">
        <StatusBadge status={result.evidenceStatus} />
        <span>採用 {result.usedSourceCount} / 檢索 {result.retrievedSourceCount}</span>
        {result.citations.map((citation) => (
          <button key={citation.index} onClick={() => onCitation(citation)} type="button" title={citation.sourceTitle}>[{citation.index}]</button>
        ))}
      </div>
      <div className="answer-actions">
        <button type="button" onClick={onCopy}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "已複製" : "複製"}</button>
        {result.citations.length ? <button type="button" onClick={onOpenEvidence}><PanelRightOpen size={14} />檢視來源</button> : null}
        {result.relatedKnowledgeIds[0] ? <button type="button" onClick={() => navigate(`/knowledge/${result.relatedKnowledgeIds[0]}`)}><BookOpenText size={14} />相關知識</button> : null}
        {result.relatedKnowledgeIds[0] ? <button type="button" onClick={() => { setGraphSelectedId(result.relatedKnowledgeIds[0]); navigate("/graph"); }}><GitFork size={14} />圖譜關係</button> : null}
      </div>
    </footer>
  );
}
