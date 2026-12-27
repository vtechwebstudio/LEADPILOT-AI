export type LeadStatus = "New" | "Contacted" | "Qualified" | "Converted";
export type LeadPriority = "High" | "Medium" | "Low";

export interface Lead {
  id: string;
  user_id: string;
  name: string;
  email: string;
  company: string | null;
  service: string | null;
  budget: string | null;
  requirements: string | null;
  purchase_intent: string | null;
  summary: string | null;
  priority: LeadPriority;
  status: LeadStatus;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  lead_id: string | null;
  customer_name: string;
  customer_email: string | null;
  summary: string | null;
  channel: string;
  created_at: string;
  updated_at: string;
  messages?: Message[];
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string | null;
  business_name: string | null;
  business_description: string | null;
  business_services: string[] | null;
  assistant_instructions: string | null;
  updated_at: string;
}

export interface LeadInput {
  name: string;
  email: string;
  company: string;
  service: string;
  budget: string;
  requirements: string;
  purchase_intent: string;
  summary: string;
  priority: LeadPriority;
  status: LeadStatus;
}
