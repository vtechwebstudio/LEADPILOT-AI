import { useEffect, useState, type FormEvent } from "react";
import { Bot, BriefcaseBusiness, Check, Save, ShieldCheck, UserRound } from "lucide-react";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { useAuth } from "../lib/useAuth";
import { isSupabaseConfigured, setupMessage, supabase } from "../lib/supabase";

interface SettingsValues {
  full_name: string;
  business_name: string;
  business_description: string;
  business_services: string;
  assistant_instructions: string;
}

const emptyValues: SettingsValues = {
  full_name: "", business_name: "", business_description: "",
  business_services: "", assistant_instructions: "",
};

export default function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [values, setValues] = useState<SettingsValues>(emptyValues);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValues({
      full_name: profile?.full_name ?? String(user?.user_metadata?.full_name ?? ""),
      business_name: profile?.business_name ?? "",
      business_description: profile?.business_description ?? "",
      business_services: profile?.business_services?.join(", ") ?? "",
      assistant_instructions: profile?.assistant_instructions ?? "",
    });
  }, [profile, user]);

  function update<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaved(false);
    if (!values.full_name.trim()) { setError("Enter your name before saving."); return; }
    if (!supabase || !user) { setError(setupMessage); return; }
    setBusy(true);
    try {
      const { error: saveError } = await supabase.from("profiles").upsert({
        id: user.id,
        full_name: values.full_name.trim(),
        business_name: values.business_name.trim() || null,
        business_description: values.business_description.trim() || null,
        business_services: values.business_services.split(",").map((service) => service.trim()).filter(Boolean),
        assistant_instructions: values.assistant_instructions.trim() || null,
        updated_at: new Date().toISOString(),
      });
      if (saveError) throw new Error(saveError.message);
      await refreshProfile();
      setSaved(true);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Settings could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="YOUR WORKSPACE, YOUR WAY" title="Settings" description="Tell your assistant how to represent your business and help customers." action={<button className="button button-lime button-small" form="settings-form" type="submit" disabled={busy || !isSupabaseConfigured}>{busy ? "Saving…" : <><Save size={15} /> Save changes</>}</button>} />
      {error && <Notice>{error}</Notice>}{saved && <Notice success>Your workspace settings have been saved.</Notice>}
      <form id="settings-form" className="settings-layout" onSubmit={(event) => void submit(event)} noValidate>
        <div className="settings-main">
          <section className="panel settings-card"><div className="settings-section-head"><span className="settings-section-icon"><UserRound size={17} /></span><div><h2>Profile</h2><p>Your account information and contact details.</p></div></div><div className="settings-form-grid"><label>Full name<input value={values.full_name} onChange={(event) => update("full_name", event.target.value)} placeholder="Your name" /></label><label>Email address<input value={user?.email ?? ""} readOnly aria-readonly="true" /><small>Your sign-in email is managed by Supabase Authentication.</small></label></div></section>
          <section className="panel settings-card"><div className="settings-section-head"><span className="settings-section-icon"><BriefcaseBusiness size={17} /></span><div><h2>Business profile</h2><p>Help LeadPilot understand what you do and who you help.</p></div></div><div className="settings-form-grid"><label className="settings-full">Business name<input value={values.business_name} onChange={(event) => update("business_name", event.target.value)} placeholder="e.g. Northstar Studio" /></label><label className="settings-full">Business description<textarea value={values.business_description} onChange={(event) => update("business_description", event.target.value)} rows={4} maxLength={1200} placeholder="What does your business do? Who do you serve?" /><small>{values.business_description.length}/1200 characters</small></label><label className="settings-full">Services you offer<input value={values.business_services} onChange={(event) => update("business_services", event.target.value)} placeholder="Brand strategy, web design, consulting" /><small>Separate services with commas.</small></label></div></section>
          <section className="panel settings-card"><div className="settings-section-head"><span className="settings-section-icon"><Bot size={17} /></span><div><h2>AI assistant</h2><p>Set a few helpful guardrails for customer responses.</p></div></div><div className="settings-form-grid"><label className="settings-full">Assistant instructions<textarea value={values.assistant_instructions} onChange={(event) => update("assistant_instructions", event.target.value)} rows={5} maxLength={2000} placeholder="e.g. Use a warm, concise tone. Don’t promise a delivery date unless it’s confirmed." /><small>{values.assistant_instructions.length}/2000 characters · Your assistant will not invent missing information.</small></label></div></section>
        </div>
        <aside className="settings-side"><div className="panel settings-security"><span><ShieldCheck size={18} /></span><h3>Your data, under your control.</h3><p>Your customer records are stored in your Supabase project and protected with row-level security.</p><div><Check size={14} /> Private workspace data</div><div><Check size={14} /> Server-side AI credentials</div></div><div className="settings-help"><b>Want to adjust your setup?</b><p>Update your Supabase credentials and Gemini API key in your server environment.</p><a href="mailto:hello@leadpilot.ai?subject=LeadPilot%20setup%20help">Ask for setup help <Check size={13} /></a></div></aside>
      </form>
    </>
  );
}
