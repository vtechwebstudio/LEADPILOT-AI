import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Bot, ChevronRight, MessageCircle, Plus, Send, Sparkles, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { createConversation, listConversations, listMessages, requestAssistant, saveMessage } from "../lib/api";
import { useAuth } from "../lib/useAuth";
import type { Conversation, Message } from "../lib/types";

const suggestions = [
  "What makes your service a good fit for a small business?",
  "Can you help me understand the next steps?",
  "What information would you need to recommend a service?",
];

export default function AssistantPage() {
  const { profile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listConversations().then(setConversations)
      .catch((issue: unknown) => setError(issue instanceof Error ? issue.message : "Conversations could not be loaded."));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function startConversation() {
    setConversationId("");
    setMessages([]);
    setCustomerName("");
    setDraft("");
    setError("");
  }

  async function openConversation(item: Conversation) {
    setError("");
    setSaving(true);
    try {
      const history = await listMessages(item.id);
      setConversationId(item.id);
      setMessages(history);
      setCustomerName(item.customer_name);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Messages could not be loaded.");
    } finally {
      setSaving(false);
    }
  }

  async function sendMessage(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || loading || saving) return;
    setError("");
    setDraft("");
    setLoading(true);
    const optimistic: Message = {
      id: `pending-${Date.now()}`, conversation_id: conversationId,
      role: "user", content: text, created_at: new Date().toISOString(),
    };
    const nextMessages = [...messages, optimistic];
    setMessages(nextMessages);
    try {
      let activeId = conversationId;
      if (!activeId) {
        const conversation = await createConversation(customerName.trim() || "Website visitor");
        activeId = conversation.id;
        setConversationId(activeId);
        setConversations((current) => [conversation, ...current]);
      }
      await saveMessage(activeId, "user", text);
      const reply = await requestAssistant(
        nextMessages.slice(-30).map(({ role, content }) => ({ role, content })),
        `${profile?.business_name ?? ""}. ${profile?.business_description ?? ""}. Services: ${profile?.business_services?.join(", ") ?? ""}. Instructions: ${profile?.assistant_instructions ?? ""}`,
      );
      await saveMessage(activeId, "assistant", reply);
      const assistantMessage: Message = {
        id: `reply-${Date.now()}`, conversation_id: activeId,
        role: "assistant", content: reply, created_at: new Date().toISOString(),
      };
      setMessages((current) => [...current.filter((message) => message.id !== optimistic.id), { ...optimistic, id: `saved-${optimistic.created_at}` }, assistantMessage]);
      setConversations((current) => current.map((item) => item.id === activeId ? { ...item, updated_at: assistantMessage.created_at } : item));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "The assistant could not complete this request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="YOUR AI-POWERED HELPER" title="AI Assistant" description="Explore customer questions and get a helpful, business-aware response." action={<Link to="/app/leads" className="button button-outline button-small"><Sparkles size={15} /> Qualify a lead</Link>} />
      {error && <Notice>{error}</Notice>}
      <div className="assistant-layout">
        <aside className="assistant-history">
          <div className="assistant-history-head"><span>RECENT CHATS</span><button className="icon-button" aria-label="Start a new chat" onClick={() => void startConversation()}><Plus size={17} /></button></div>
          <button className={`new-chat-button${!conversationId ? " selected" : ""}`} onClick={() => void startConversation()}><span><Plus size={16} /></span> New conversation</button>
          <div className="assistant-conversation-list">{conversations.map((item) => <button key={item.id} className={`assistant-history-item${conversationId === item.id ? " selected" : ""}`} onClick={() => void openConversation(item)}><MessageCircle size={15} /><span><b>{item.customer_name}</b><small>{item.summary || item.messages?.[0]?.content || "Open conversation"}</small></span><ChevronRight size={14} /></button>)}
            {conversations.length === 0 && <p className="history-empty">Your saved conversations will show up here.</p>}
          </div>
          <div className="assistant-history-footer"><span className="privacy-dot" /> Conversations are private to your workspace.</div>
        </aside>
        <section className="assistant-chat panel">
          <div className="chat-header"><div className="chat-assistant-avatar"><Bot size={19} /></div><div><b>LeadPilot Assistant</b><span><i /> Ready to help</span></div><div className="chat-header-right"><span className="chat-model-label">GEMINI · SERVER-SIDE</span><button className="icon-button chat-reset" onClick={() => void startConversation()} aria-label="New conversation"><Plus size={17} /></button></div></div>
          {messages.length === 0 && !loading ? <div className="chat-welcome"><div className="welcome-spark"><Sparkles size={20} /></div><span className="section-kicker">A HELPFUL PLACE TO START</span><h2>What can I help you<br />figure out?</h2><p>Ask a customer question and get a clear answer using your business context.</p>
            <label className="customer-name-field">CUSTOMER NAME <input value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Optional — e.g. Alex" /></label>
            <div className="suggestion-grid">{suggestions.map((suggestion) => <button key={suggestion} onClick={() => setDraft(suggestion)}>{suggestion}<ArrowUpRight size={14} /></button>)}</div>
          </div> : <div className="chat-messages">{messages.map((message) => <article key={message.id} className={`chat-message ${message.role}`}><span className={`message-avatar ${message.role}`}>{message.role === "assistant" ? <Bot size={15} /> : <UserRound size={15} />}</span><div className="message-content"><small>{message.role === "assistant" ? "LEADPILOT ASSISTANT" : customerName || "CUSTOMER"}</small><p>{message.content}</p></div></article>)}{loading && <article className="chat-message assistant"><span className="message-avatar assistant"><Bot size={15} /></span><div className="message-content"><small>LEADPILOT ASSISTANT</small><div className="typing-indicator" aria-label="Assistant is thinking"><i /><i /><i /></div></div></article>}<div ref={bottomRef} /></div>}
          <div className="chat-compose-area"><form className="chat-compose" onSubmit={(event) => void sendMessage(event)}><textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask a question about the customer enquiry…" rows={1} maxLength={4000} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} /><button type="submit" className="send-button" aria-label="Send message" disabled={!draft.trim() || loading || saving}><Send size={17} /></button></form><div className="compose-footnote"><span><Sparkles size={12} /> AI-generated responses can be inaccurate. Review before sharing.</span><span>{draft.length}/4000</span></div></div>
        </section>
      </div>
    </>
  );
}
