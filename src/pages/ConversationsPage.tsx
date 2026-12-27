import { useEffect, useMemo, useState } from "react";
import { Bot, MessageCircle, Search, Sparkles, UserRound } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { listConversations, listMessages, saveConversationSummary, summarizeConversation } from "../lib/api";
import type { Conversation, Message } from "../lib/types";

export default function ConversationsPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [summarizing, setSummarizing] = useState(false);
  const [summary, setSummary] = useState("");

  useEffect(() => {
    listConversations().then((items) => {
      setConversations(items);
      if (items[0]) void selectConversation(items[0]);
    }).catch((issue: unknown) => setError(issue instanceof Error ? issue.message : "Conversations could not be loaded."))
      .finally(() => setLoading(false));
  }, []);

  async function selectConversation(item: Conversation) {
    setSelected(item);
    setSummary(item.summary ?? "");
    setError("");
    try {
      setMessages(await listMessages(item.id));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Messages could not be loaded.");
    }
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return conversations.filter((item) => `${item.customer_name} ${item.customer_email ?? ""} ${item.summary ?? ""}`.toLowerCase().includes(needle));
  }, [conversations, query]);

  async function generateSummary() {
    if (!selected || !messages.length) return;
    setError("");
    setSummarizing(true);
    try {
      const value = await summarizeConversation(messages.slice(-100).map(({ role, content }) => ({ role, content })));
      await saveConversationSummary(selected.id, value);
      setSummary(value);
      setSelected({ ...selected, summary: value });
      setConversations((current) => current.map((item) => item.id === selected.id ? { ...item, summary: value } : item));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "The conversation could not be summarized.");
    } finally {
      setSummarizing(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="EVERY CUSTOMER, IN CONTEXT" title="Conversations" description="Review customer history, understand what matters, and keep the next step close." />
      {error && <Notice>{error}</Notice>}
      <div className="conversation-workspace panel">
        <aside className="conversation-list-pane"><div className="conversation-search"><Search size={16} /><input placeholder="Search conversations…" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search conversations" /></div><div className="conversation-count">{filtered.length} CONVERSATIONS</div>
          {loading ? <div className="panel-loading"><span className="spinner" /></div> : filtered.length ? <div className="conversation-items">{filtered.map((item) => <button key={item.id} className={`conversation-list-item${selected?.id === item.id ? " selected" : ""}`} onClick={() => void selectConversation(item)}><span className="conversation-customer-avatar">{item.customer_name.slice(0, 1).toUpperCase()}</span><span className="conversation-item-copy"><span><b>{item.customer_name}</b><time>{formatDate(item.updated_at)}</time></span><small>{item.summary || "No summary yet"}</small><span className="conversation-channel">{item.channel}</span></span></button>)}</div> : <EmptyState icon={MessageCircle} title="No conversations found" description={query ? "Try a different search." : "Start a chat with the AI assistant to save your first conversation."} /> }
        </aside>
        {selected ? <section className="conversation-detail"><header className="conversation-detail-head"><div className="conversation-customer-avatar large">{selected.customer_name.slice(0, 1).toUpperCase()}</div><div><h2>{selected.customer_name}</h2><p>{selected.customer_email || "Customer email not provided"} <span>·</span> {selected.channel}</p></div><span className="conversation-date">{formatDate(selected.created_at)}</span></header>
          <div className="conversation-summary"><div className="summary-title"><span><Sparkles size={14} /></span><b>AI conversation summary</b></div>{summary ? <p>{summary}</p> : <p className="muted">No summary yet. Generate one from this conversation.</p>}<button onClick={() => void generateSummary()} disabled={summarizing || messages.length === 0}><Sparkles size={14} />{summarizing ? "Summarizing…" : summary ? "Refresh summary" : "Generate summary"}</button></div>
          <div className="conversation-transcript"><div className="transcript-date">CONVERSATION HISTORY</div>{messages.length ? messages.map((message) => <article key={message.id} className={`transcript-message ${message.role}`}><span className={`message-avatar ${message.role}`}>{message.role === "assistant" ? <Bot size={14} /> : <UserRound size={14} />}</span><div><small>{message.role === "assistant" ? "AI ASSISTANT" : selected.customer_name} · {formatDate(message.created_at, true)}</small><p>{message.content}</p></div></article>) : <EmptyState icon={MessageCircle} title="No messages yet" description="This conversation doesn’t contain any messages yet." />}</div>
        </section> : <section className="conversation-detail conversation-no-selection"><EmptyState icon={MessageCircle} title="Select a conversation" description="Choose a customer conversation to review its history." /></section>}
      </div>
    </>
  );
}

function formatDate(value: string, time = false) {
  return new Date(value).toLocaleDateString("en-US", time ? { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" } : { month: "short", day: "numeric" });
}
