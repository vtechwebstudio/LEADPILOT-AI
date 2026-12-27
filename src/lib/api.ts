import { supabase } from "./supabase";
import type { Conversation, Lead, LeadInput, Message } from "./types";

export async function requestAssistant(
  messages: { role: "user" | "assistant"; content: string }[],
  business: string,
) {
  const token = await getAccessToken();
  const response = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ messages, business }),
  });
  let result: { reply?: string; error?: string };
  try {
    result = await response.json() as { reply?: string; error?: string };
  } catch {
    throw new Error(`The assistant service returned an unreadable response (HTTP ${response.status}). Check the server logs.`);
  }
  if (!response.ok || !result.reply) throw new Error(result.error ?? "The assistant could not respond.");
  return result.reply;
}

export interface Qualification {
  requirements: string | null;
  service: string | null;
  budget: string | null;
  purchaseIntent: "High" | "Medium" | "Low" | null;
  priority: "High" | "Medium" | "Low";
  summary: string;
}

export async function qualifyEnquiry(enquiry: string): Promise<Qualification> {
  const token = await getAccessToken();
  const response = await fetch("/api/qualify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ enquiry }),
  });
  const result = await response.json() as { qualification?: Qualification; error?: string };
  if (!response.ok || !result.qualification) throw new Error(result.error ?? "The enquiry could not be analyzed.");
  return result.qualification;
}

export async function summarizeConversation(messages: { role: string; content: string }[]) {
  const token = await getAccessToken();
  const response = await fetch("/api/summarize", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ messages }),
  });
  const result = await response.json() as { summary?: string; error?: string };
  if (!response.ok || !result.summary) throw new Error(result.error ?? "The conversation could not be summarized.");
  return result.summary;
}

async function getAccessToken() {
  if (!supabase) throw new Error("Connect Supabase before using AI features.");
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  if (!data.session) throw new Error("Please sign in again to continue.");
  return data.session.access_token;
}

export async function listLeads() {
  if (!supabase) throw new Error("Connect Supabase to manage and save leads.");
  const { data, error } = await supabase.from("leads").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Lead[];
}

export async function saveLead(input: LeadInput, id?: string) {
  if (!supabase) throw new Error("Connect Supabase to save leads.");
  const values = {
    name: input.name.trim(),
    email: input.email.trim(),
    company: nullable(input.company),
    service: nullable(input.service),
    budget: nullable(input.budget),
    requirements: nullable(input.requirements),
    purchase_intent: nullable(input.purchase_intent),
    summary: nullable(input.summary),
    priority: input.priority,
    status: input.status,
  };
  const query = id
    ? supabase.from("leads").update(values).eq("id", id).select().single()
    : supabase.from("leads").insert(values).select().single();
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as Lead;
}

export async function removeLead(id: string) {
  if (!supabase) throw new Error("Connect Supabase to delete leads.");
  const { error } = await supabase.from("leads").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listConversations() {
  if (!supabase) throw new Error("Connect Supabase to view conversations.");
  const { data, error } = await supabase.from("conversations").select("*").order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Conversation[];
}

export async function listMessages(conversationId: string) {
  if (!supabase) throw new Error("Connect Supabase to view messages.");
  const { data, error } = await supabase.from("messages").select("*")
    .eq("conversation_id", conversationId).order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Message[];
}

export async function createConversation(customerName: string) {
  if (!supabase) throw new Error("Connect Supabase to start a conversation.");
  const { data, error } = await supabase.from("conversations")
    .insert({ customer_name: customerName, channel: "Web chat" }).select().single();
  if (error) throw new Error(error.message);
  return data as Conversation;
}

export async function saveMessage(conversationId: string, role: Message["role"], content: string) {
  if (!supabase) throw new Error("Connect Supabase to save messages.");
  const { error } = await supabase.from("messages").insert({ conversation_id: conversationId, role, content });
  if (error) throw new Error(error.message);
}

export async function saveConversationSummary(id: string, summary: string) {
  if (!supabase) throw new Error("Connect Supabase to save summaries.");
  const { error } = await supabase.from("conversations").update({ summary }).eq("id", id);
  if (error) throw new Error(error.message);
}

function nullable(value: string) {
  return value.trim() || null;
}
