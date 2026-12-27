import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowDownUp, ArrowRight, ChevronDown, Eye, Pencil, Plus, Search, Sparkles, Trash2, Users, X } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { PriorityBadge, StatusBadge } from "../components/Badges";
import { qualifyEnquiry } from "../lib/api";
import { listLeads, removeLead, saveLead } from "../lib/api";
import type { Lead, LeadInput, LeadPriority, LeadStatus } from "../lib/types";

const blankLead: LeadInput = {
  name: "", email: "", company: "", service: "", budget: "",
  requirements: "", purchase_intent: "", summary: "",
  priority: "Medium", status: "New",
};

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All priorities");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [editing, setEditing] = useState<Lead | null>(null);

  async function refresh() {
    setLoading(true);
    try {
      setLeads(await listLeads());
      setError("");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Leads could not be loaded.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void refresh(); }, []);

  const filtered = useMemo(() => leads.filter((lead) => {
    const matchesText = `${lead.name} ${lead.email} ${lead.company ?? ""} ${lead.service ?? ""}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesPriority = priorityFilter === "All priorities" || lead.priority === priorityFilter;
    const matchesStatus = statusFilter === "All statuses" || lead.status === statusFilter;
    return matchesText && matchesPriority && matchesStatus;
  }), [leads, query, priorityFilter, statusFilter]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  async function deleteSelected(lead: Lead) {
    if (!window.confirm(`Delete ${lead.name}'s lead record? This cannot be undone.`)) return;
    try {
      await removeLead(lead.id);
      setLeads((current) => current.filter((item) => item.id !== lead.id));
      setSelected(null);
      setError("");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "This lead could not be deleted.");
    }
  }

  return (
    <>
      <PageHeader eyebrow="CUSTOMER RELATIONSHIPS" title="Leads" description="Keep customer needs, intent, and the next follow-up in one clear place." action={<button className="button button-lime button-small" onClick={openCreate}><Plus size={16} /> Add lead</button>} />
      {error && <Notice>{error}</Notice>}
      <section className="panel leads-panel">
        <div className="leads-toolbar"><div className="lead-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, company, service…" aria-label="Search leads" /></div><div className="filter-controls"><label><span className="sr-only">Filter by priority</span><select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option>All priorities</option><option>High</option><option>Medium</option><option>Low</option></select><ChevronDown size={14} /></label><label><span className="sr-only">Filter by status</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option><option>New</option><option>Contacted</option><option>Qualified</option><option>Converted</option></select><ChevronDown size={14} /></label><span className="lead-count">{filtered.length} leads</span></div></div>
        {loading ? <div className="table-loading"><span className="spinner" /> Loading leads…</div> : filtered.length ? <div className="table-scroll"><table className="leads-table"><thead><tr><th>LEAD <ArrowDownUp size={12} /></th><th>SERVICE</th><th>PRIORITY</th><th>STATUS</th><th>ADDED</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.map((lead) => <tr key={lead.id} onClick={() => setSelected(lead)} tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter") setSelected(lead); }}><td><span className="lead-table-avatar">{lead.name.slice(0, 1).toUpperCase()}</span><span className="lead-name-cell"><b>{lead.name}</b><small>{lead.email}</small></span></td><td>{lead.service || <span className="muted">Not specified</span>}</td><td><PriorityBadge priority={lead.priority} /></td><td><StatusBadge status={lead.status} /></td><td>{new Date(lead.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td><td><button className="row-action" aria-label={`View ${lead.name}`} onClick={(event) => { event.stopPropagation(); setSelected(lead); }}><Eye size={16} /></button></td></tr>)}</tbody></table></div> : <EmptyState icon={Users} title={leads.length ? "No leads match those filters" : "Your lead list is ready"} description={leads.length ? "Try broadening your search or clearing one of the filters." : "Add a customer enquiry to start organizing your pipeline."} action={!leads.length ? <button className="button button-lime button-small" onClick={openCreate}><Plus size={15} /> Add your first lead</button> : undefined} />}
      </section>
      {formOpen && <LeadForm initial={editing ? toInput(editing) : blankLead} editing={Boolean(editing)} onClose={() => setFormOpen(false)} onSave={async (values) => { const result = await saveLead(values, editing?.id); setLeads((current) => editing ? current.map((item) => item.id === result.id ? result : item) : [result, ...current]); setFormOpen(false); setError(""); }} />}
      {selected && <LeadDetails lead={selected} onClose={() => setSelected(null)} onEdit={() => { setEditing(selected); setSelected(null); setFormOpen(true); }} onDelete={() => void deleteSelected(selected)} />}
    </>
  );
}

function LeadForm({ initial, editing, onClose, onSave }: { initial: LeadInput; editing: boolean; onClose: () => void; onSave: (values: LeadInput) => Promise<void> }) {
  const [values, setValues] = useState<LeadInput>(initial);
  const [busy, setBusy] = useState(false);
  const [qualifying, setQualifying] = useState(false);
  const [error, setError] = useState("");
  const [emailInvalid, setEmailInvalid] = useState(false);

  function update<K extends keyof LeadInput>(key: K, value: LeadInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function qualify() {
    setError("");
    setQualifying(true);
    try {
      const result = await qualifyEnquiry(values.requirements);
      setValues((current) => ({
        ...current,
        requirements: result.requirements ?? current.requirements,
        service: result.service ?? current.service,
        budget: result.budget ?? current.budget,
        purchase_intent: result.purchaseIntent ?? current.purchase_intent,
        priority: result.priority,
        summary: result.summary || current.summary,
      }));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "The enquiry could not be qualified.");
    } finally {
      setQualifying(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (values.name.trim().length < 2) { setError("Enter the customer’s name (at least 2 characters)."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) { setEmailInvalid(true); setError("Enter a valid email address."); return; }
    setEmailInvalid(false);
    setBusy(true);
    try {
      await onSave(values);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "This lead could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return <Modal title={editing ? "Edit lead" : "Add a lead"} onClose={onClose}><form className="lead-form" onSubmit={(event) => void submit(event)} noValidate>
    {error && <Notice>{error}</Notice>}
    <div className="form-grid"><label>Customer name *<input value={values.name} onChange={(event) => update("name", event.target.value)} placeholder="Alex Morgan" autoFocus /></label><label>Email address *<input type="email" value={values.email} onChange={(event) => { update("email", event.target.value); setEmailInvalid(false); }} placeholder="alex@company.com" aria-invalid={emailInvalid} /></label><label>Company<input value={values.company} onChange={(event) => update("company", event.target.value)} placeholder="Company name" /></label><label>Interested service<input value={values.service} onChange={(event) => update("service", event.target.value)} placeholder="e.g. Brand strategy" /></label><label>Budget range<input value={values.budget} onChange={(event) => update("budget", event.target.value)} placeholder="Only if the customer shared it" /></label><label>Purchase intent<select value={values.purchase_intent} onChange={(event) => update("purchase_intent", event.target.value)}><option value="">Not specified</option><option>High</option><option>Medium</option><option>Low</option></select></label><label>Priority<select value={values.priority} onChange={(event) => update("priority", event.target.value as LeadPriority)}><option>High</option><option>Medium</option><option>Low</option></select></label><label>Status<select value={values.status} onChange={(event) => update("status", event.target.value as LeadStatus)}><option>New</option><option>Contacted</option><option>Qualified</option><option>Converted</option></select></label></div>
    <label>Customer enquiry / requirements<textarea value={values.requirements} onChange={(event) => update("requirements", event.target.value)} rows={4} placeholder="Paste the customer’s actual enquiry here. AI won’t fill in unstated details." /></label>
    <div className="form-ai-row"><button type="button" className="button button-outline button-small" onClick={() => void qualify()} disabled={qualifying || values.requirements.trim().length < 10}><Sparkles size={15} />{qualifying ? "Analyzing enquiry…" : "Qualify with AI"}</button><span>Review and edit AI-generated details before saving.</span></div>
    <label>Conversation summary<textarea value={values.summary} onChange={(event) => update("summary", event.target.value)} rows={2} placeholder="A short summary of the customer’s needs" /></label>
    <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-lime" disabled={busy}>{busy ? <><span className="spinner" /> Saving…</> : <>{editing ? "Save changes" : "Save lead"} <ArrowRight size={16} /></>}</button></div>
  </form></Modal>;
}

function LeadDetails({ lead, onClose, onEdit, onDelete }: { lead: Lead; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  const details = [
    ["Email", lead.email], ["Company", lead.company], ["Interested service", lead.service],
    ["Budget", lead.budget], ["Purchase intent", lead.purchase_intent],
    ["Requirements", lead.requirements], ["Summary", lead.summary],
  ];
  return <Modal title="Lead details" onClose={onClose}><div className="lead-detail-hero"><span className="lead-detail-avatar">{lead.name.slice(0, 1).toUpperCase()}</span><div><h3>{lead.name}</h3><span>{lead.company || "Customer"}</span></div><PriorityBadge priority={lead.priority} /></div><div className="lead-detail-badges"><StatusBadge status={lead.status} /><span>Added {new Date(lead.created_at).toLocaleDateString()}</span></div><dl className="lead-detail-list">{details.map(([label, value]) => value ? <div key={label}><dt>{label}</dt><dd>{value}</dd></div> : null)}</dl><div className="modal-actions"><button className="button button-quiet delete-button" onClick={onDelete}><Trash2 size={15} /> Delete</button><button className="button button-lime" onClick={onEdit}><Pencil size={15} /> Edit lead</button></div></Modal>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header className="modal-header"><h2 id="modal-title">{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></header>{children}</section></div>;
}

function toInput(lead: Lead): LeadInput {
  return { name: lead.name, email: lead.email, company: lead.company ?? "", service: lead.service ?? "", budget: lead.budget ?? "", requirements: lead.requirements ?? "", purchase_intent: lead.purchase_intent ?? "", summary: lead.summary ?? "", priority: lead.priority, status: lead.status };
}
