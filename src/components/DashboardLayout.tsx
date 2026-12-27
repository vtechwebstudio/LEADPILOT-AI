import { useState } from "react";
import {
  BarChart3, Bot, ChevronDown, Command, LayoutDashboard, LogOut, Menu, MessageSquareText,
  Settings2, Users, X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Brand } from "./Brand";
import { useAuth } from "../lib/useAuth";

const navigation = [
  { label: "Overview", path: "/app", icon: LayoutDashboard, end: true },
  { label: "AI Assistant", path: "/app/assistant", icon: Bot },
  { label: "Conversations", path: "/app/conversations", icon: MessageSquareText },
  { label: "Leads", path: "/app/leads", icon: Users },
  { label: "Analytics", path: "/app/analytics", icon: BarChart3 },
];

const labels: Record<string, string> = {
  "/app": "Overview",
  "/app/assistant": "AI Assistant",
  "/app/conversations": "Conversations",
  "/app/leads": "Leads",
  "/app/analytics": "Analytics",
  "/app/settings": "Settings",
};

export default function DashboardLayout() {
  const { user, profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const title = labels[location.pathname] ?? "Workspace";
  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Your workspace";

  async function handleSignOut() {
    setSigningOut(true);
    setError("");
    try {
      await signOut();
      navigate("/login");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Could not log out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="dashboard-shell">
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar${sidebarOpen ? " sidebar-open" : ""}`}>
        <div className="sidebar-brand-row"><Brand /><button className="sidebar-close" aria-label="Close navigation" onClick={() => setSidebarOpen(false)}><X size={19} /></button></div>
        <div className="workspace-switcher"><span className="workspace-avatar">{(profile?.business_name || displayName).slice(0, 1).toUpperCase()}</span><span className="workspace-meta"><b>{profile?.business_name || "Your workspace"}</b><small>Workspace</small></span><ChevronDown size={15} /></div>
        <span className="side-label">WORKSPACE</span>
        <nav className="side-nav" aria-label="Workspace navigation">
          {navigation.map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `side-link${isActive ? " active" : ""}`}><Icon size={18} /><span>{label}</span>{label === "AI Assistant" && <span className="side-link-spark">AI</span>}</NavLink>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><div className="help-icon"><Command size={17} /></div><div><b>Need a hand?</b><small>Get set up in a few steps</small></div><Link to="/app/settings" aria-label="Open settings" onClick={() => setSidebarOpen(false)}>↗</Link></div>
          <NavLink to="/app/settings" className={({ isActive }) => `side-link${isActive ? " active" : ""}`} onClick={() => setSidebarOpen(false)}><Settings2 size={18} /><span>Settings</span></NavLink>
          <div className="account-row"><div className="account-avatar">{displayName.slice(0, 1).toUpperCase()}</div><div className="account-meta"><b>{displayName}</b><small>{user?.email}</small></div><button className="icon-button logout-button" title="Log out" aria-label="Log out" onClick={() => void handleSignOut()} disabled={signingOut}><LogOut size={17} /></button></div>
          {error && <p className="sidebar-error" role="alert">{error}</p>}
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar"><button className="mobile-nav-button" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>Workspace</span><i>/</i><b>{title}</b></div><div className="topbar-actions"><span className="topbar-status"><i /> Secure workspace</span><Link to="/app/settings" className="topbar-avatar" aria-label="Open settings">{displayName.slice(0, 1).toUpperCase()}</Link></div></header>
        <main className="dashboard-content"><Outlet /></main>
      </div>
    </div>
  );
}
