import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bot, MessageSquareText, Sparkles, Users } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { listConversations, listLeads } from "../lib/api";
import type { Conversation, Lead } from "../lib/types";

const colors = ["#B7F36B", "#8C9CFF", "#64C9A6", "#E1A976"];

export default function AnalyticsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([listLeads(), listConversations()]).then(([leadRows, conversationRows]) => {
      setLeads(leadRows);
      setConversations(conversationRows);
    }).catch((issue: unknown) => setError(issue instanceof Error ? issue.message : "Analytics could not be loaded."))
      .finally(() => setLoading(false));
  }, []);

  const growth = useMemo(() => Array.from({ length: 6 }, (_value, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    const inMonth = (value: string) => {
      const current = new Date(value);
      return current.getFullYear() === date.getFullYear() && current.getMonth() === date.getMonth();
    };
    return {
      month: date.toLocaleDateString("en-US", { month: "short" }),
      leads: leads.filter((lead) => inMonth(lead.created_at)).length,
      conversations: conversations.filter((conversation) => inMonth(conversation.created_at)).length,
    };
  }), [leads, conversations]);
  const statusData = useMemo(() => (["New", "Contacted", "Qualified", "Converted"] as const)
    .map((status) => ({ name: status, value: leads.filter((lead) => lead.status === status).length }))
    .filter((item) => item.value > 0), [leads]);
  const totalThisMonth = growth[growth.length - 1].leads;
  const conversionRate = leads.length ? Math.round(leads.filter((lead) => lead.status === "Converted").length / leads.length * 100) : 0;

  return (
    <>
      <PageHeader eyebrow="MEASURE WHAT MATTERS" title="Analytics" description="A clear picture of the customer activity in your workspace." />
      {error && <Notice>{error}</Notice>}
      <section className="stat-grid analytics-stat-grid"><Metric icon={Users} label="Total leads" value={loading ? "—" : `${leads.length}`} note={`${totalThisMonth} added this month`} /><Metric icon={MessageSquareText} label="Conversations" value={loading ? "—" : `${conversations.length}`} note="Saved in your workspace" /><Metric icon={Sparkles} label="Conversion rate" value={loading ? "—" : `${conversionRate}%`} note="Converted leads / total leads" /><Metric icon={Bot} label="AI assistant usage" value={loading ? "—" : `${conversations.length}`} note="AI conversations started" /></section>
      {loading ? <div className="analytics-loading"><span className="spinner" /> Loading workspace analytics…</div> : leads.length + conversations.length === 0 ? <section className="panel analytics-empty"><EmptyState icon={Sparkles} title="Your analytics will grow with you" description="As your team adds leads and starts AI conversations, your real activity and pipeline distribution will appear here." /></section> :
        <div className="analytics-grid">
          <section className="panel analytics-chart wide"><div className="panel-heading"><div><h2>Lead & conversation growth</h2><p>New records created in your workspace · last 6 months</p></div><span className="data-caption">Live data</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height={280}><LineChart data={growth} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#303A32" strokeDasharray="4 5" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#929B93", fontSize: 12 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#929B93", fontSize: 12 }} /><Tooltip contentStyle={{ background: "#1E2520", border: "1px solid #303A32", borderRadius: 12, color: "#F5F7F3" }} /><Line type="monotone" dataKey="leads" name="Leads" stroke="#B7F36B" strokeWidth={2.5} dot={{ fill: "#B7F36B", r: 3 }} /><Line type="monotone" dataKey="conversations" name="Conversations" stroke="#8C9CFF" strokeWidth={2.5} dot={{ fill: "#8C9CFF", r: 3 }} /></LineChart></ResponsiveContainer></div></section>
          <section className="panel analytics-chart"><div className="panel-heading"><div><h2>Lead pipeline</h2><p>Distribution by status</p></div></div>{statusData.length ? <div className="pie-chart-wrap"><ResponsiveContainer width="100%" height={230}><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={5} stroke="none">{statusData.map((item, index) => <Cell key={item.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip contentStyle={{ background: "#1E2520", border: "1px solid #303A32", borderRadius: 12, color: "#F5F7F3" }} /></PieChart></ResponsiveContainer><div className="pie-legend">{statusData.map((item, index) => <div key={item.name}><span><i style={{ background: colors[index % colors.length] }} />{item.name}</span><b>{item.value}</b></div>)}</div></div> : <EmptyState icon={Users} title="No pipeline activity" description="Add a lead to see your status distribution." />}</section>
          <section className="panel analytics-chart wide"><div className="panel-heading"><div><h2>Conversation activity</h2><p>Customer conversations started each month</p></div><span className="data-caption">Your workspace data</span></div><div className="chart-wrap"><ResponsiveContainer width="100%" height={240}><BarChart data={growth} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}><CartesianGrid stroke="#303A32" strokeDasharray="4 5" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#929B93", fontSize: 12 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#929B93", fontSize: 12 }} /><Tooltip contentStyle={{ background: "#1E2520", border: "1px solid #303A32", borderRadius: 12, color: "#F5F7F3" }} /><Bar dataKey="conversations" name="Conversations" fill="#8C9CFF" radius={[5, 5, 0, 0]} maxBarSize={38} /></BarChart></ResponsiveContainer></div></section>
          <section className="analytics-note"><span><Bot size={17} /></span><div><b>AI assistant usage</b><p>{conversations.length} saved conversation{conversations.length === 1 ? "" : "s"} in your workspace. AI usage here reflects saved conversation records.</p></div></section>
        </div>}
    </>
  );
}

function Metric({ icon: Icon, label, value, note }: { icon: typeof Users; label: string; value: string; note: string }) {
  return <article className="stat-card"><div className="stat-top"><span className="stat-icon"><Icon size={18} /></span><span className="stat-caption">WORKSPACE</span></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div><div className="stat-note">{note}</div></article>;
}
