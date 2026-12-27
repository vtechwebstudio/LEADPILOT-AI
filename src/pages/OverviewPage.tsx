import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Bot, MessageSquareText, Plus, Sparkles, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "../components/EmptyState";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/Badges";
import { listConversations, listLeads } from "../lib/api";
import type { Conversation, Lead } from "../lib/types";
import { useAuth } from "../lib/useAuth";

type Activity = { title: string; detail: string; time: string; kind: "lead" | "conversation"; date: number };

function buildChart(leads: Lead[], conversations: Conversation[]) {
  return Array.from({ length: 6 }, (_value, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    return {
      month: date.toLocaleDateString("en-US", { month: "short" }),
      leads: leads.filter((lead) => {
        const created = new Date(lead.created_at);
        return `${created.getFullYear()}-${created.getMonth()}` === key;
      }).length,
      conversations: conversations.filter((conversation) => {
        const created = new Date(conversation.created_at);
        return `${created.getFullYear()}-${created.getMonth()}` === key;
      }).length,
    };
  });
}

export default function OverviewPage() {
  const { profile, user } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listLeads(), listConversations()])
      .then(([nextLeads, nextConversations]) => {
        setLeads(nextLeads);
        setConversations(nextConversations);
      })
      .catch((issue: unknown) => setError(issue instanceof Error ? issue.message : "Workspace data could not be loaded."))
      .finally(() => setLoading(false));
  }, []);

  const chart = useMemo(() => buildChart(leads, conversations), [leads, conversations]);
  const activities = useMemo<Activity[]>(() => [
    ...leads.map((lead) => ({ title: "Lead added", detail: `${lead.name}${lead.company ? ` · ${lead.company}` : ""}`, time: lead.created_at, kind: "lead" as const, date: new Date(lead.created_at).getTime() })),
    ...conversations.map((conversation) => ({ title: "New conversation", detail: conversation.customer_name, time: conversation.created_at, kind: "conversation" as const, date: new Date(conversation.created_at).getTime() })),
  ].sort((a, b) => b.date - a.date).slice(0, 5), [leads, conversations]);
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const newConversations = conversations.filter((item) => new Date(item.created_at) >= startOfMonth).length;
  const qualified = leads.filter((lead) => lead.status === "Qualified").length;
  const highPriority = leads.filter((lead) => lead.priority === "High").length;

  return (
    <>
      <PageHeader eyebrow="YOUR BUSINESS, AT A GLANCE" title={`Good ${getGreeting()}, ${profile?.full_name?.split(" ")[0] || user?.user_metadata?.full_name?.split(" ")[0] || "there"}.`} description="Here’s what’s happening across your customer conversations." action={<Link to="/app/leads" className="button button-lime button-small"><Plus size={16} /> Add a lead</Link>} />
      {error && <Notice>{error}</Notice>}
      <section className="stat-grid" aria-label="Workspace metrics">
        <Stat icon={Users} label="Total leads" value={loading ? "—" : leads.length.toString()} note={loading ? "Loading" : `${highPriority} high priority`} direction="up" />
        <Stat icon={MessageSquareText} label="New conversations" value={loading ? "—" : newConversations.toString()} note="This month" direction="up" />
        <Stat icon={Sparkles} label="Qualified leads" value={loading ? "—" : qualified.toString()} note="Ready for follow-up" direction="up" />
        <Stat icon={Bot} label="AI conversations" value={loading ? "—" : conversations.length.toString()} note="Saved in your workspace" direction="up" />
      </section>
      <div className="overview-grid">
        <section className="panel chart-panel"><div className="panel-heading"><div><h2>Activity over time</h2><p>Leads and conversations by month</p></div><span className="data-caption">Your workspace data</span></div>
          {loading ? <div className="chart-placeholder"><span className="spinner" /></div> : leads.length + conversations.length === 0 ? <EmptyState icon={Users} title="Your activity starts here" description="As you add leads and start conversations, your real activity will appear in this chart." /> :
            <div className="chart-wrap"><ResponsiveContainer width="100%" height={260}><LineChart data={chart} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#303A32" strokeDasharray="4 5" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#929B93", fontSize: 12 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#929B93", fontSize: 12 }} /><Tooltip contentStyle={{ background: "#1E2520", border: "1px solid #303A32", borderRadius: 12, color: "#F5F7F3" }} /><Line type="monotone" dataKey="leads" name="Leads" stroke="#B7F36B" strokeWidth={2.5} dot={{ fill: "#B7F36B", r: 3 }} activeDot={{ r: 5 }} /><Line type="monotone" dataKey="conversations" name="Conversations" stroke="#8C9CFF" strokeWidth={2} dot={{ fill: "#8C9CFF", r: 3 }} /></LineChart></ResponsiveContainer><div className="chart-legend"><span><i className="legend-lime" /> Leads</span><span><i className="legend-lavender" /> Conversations</span></div></div>}
        </section>
        <section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest workspace updates</p></div><Link to="/app/conversations" className="panel-link">View all <ArrowRight size={14} /></Link></div>
          {loading ? <div className="chart-placeholder"><span className="spinner" /></div> : activities.length === 0 ? <EmptyState icon={MessageSquareText} title="It’s quiet for now" description="Add a lead or start an AI conversation to see updates here." /> :
            <div className="activity-list">{activities.map((activity, index) => <div className="activity-item" key={`${activity.kind}-${activity.time}-${index}`}><span className={`activity-icon ${activity.kind}`} aria-hidden="true">{activity.kind === "lead" ? <Users size={15} /> : <MessageSquareText size={15} />}</span><span className="activity-copy"><b>{activity.title}</b><small>{activity.detail}</small></span><time>{timeAgo(activity.time)}</time></div>)}</div>}
        </section>
      </div>
      <div className="overview-bottom">
        <section className="panel followup-panel"><div className="panel-heading"><div><h2>Lead pipeline</h2><p>See where your follow-ups stand</p></div><Link to="/app/leads" className="panel-link">All leads <ArrowRight size={14} /></Link></div>
          {loading ? <p className="muted">Loading leads…</p> : leads.length === 0 ? <EmptyState icon={Users} title="No leads yet" description="Add your first customer enquiry to begin organizing follow-ups." action={<Link className="text-link" to="/app/leads">Add your first lead <ArrowRight size={15} /></Link>} /> :
            <div className="pipeline-list">{(["New", "Contacted", "Qualified", "Converted"] as const).map((status) => { const count = leads.filter((lead) => lead.status === status).length; return <div key={status} className="pipeline-row"><StatusBadge status={status} /><div className="pipeline-meter"><i style={{ width: `${leads.length ? Math.max(count / leads.length * 100, count ? 5 : 0) : 0}%` }} /></div><b>{count}</b><span>{leads.length ? `${Math.round(count / leads.length * 100)}%` : "0%"}</span></div>; })}</div>}
        </section>
        <section className="tip-card"><div className="tip-top"><span><Sparkles size={17} /></span><small>A MOMENT OF CLARITY</small></div><h3>Good follow-up starts with listening.</h3><p>Try qualifying a customer enquiry with your AI assistant, then review the details before saving a lead.</p><Link to="/app/assistant">Open AI assistant <ArrowRight size={15} /></Link></section>
      </div>
    </>
  );
}

function Stat({ icon: Icon, label, value, note, direction }: { icon: typeof Users; label: string; value: string; note: string; direction: "up" | "down" }) {
  return <article className="stat-card"><div className="stat-top"><span className="stat-icon"><Icon size={18} /></span><span className="stat-caption">ALL TIME</span></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div><div className="stat-note">{direction === "up" ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{note}</div></article>;
}

function getGreeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
}

function timeAgo(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

