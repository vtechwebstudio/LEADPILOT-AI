import { Component, Suspense, lazy, type ErrorInfo, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Brand } from "./components/Brand";
import DashboardLayout from "./components/DashboardLayout";
import AuthPage from "./pages/AuthPage";
import Landing from "./pages/Landing";
import { useAuth } from "./lib/useAuth";

const OverviewPage = lazy(() => import("./pages/OverviewPage"));
const AssistantPage = lazy(() => import("./pages/AssistantPage"));
const ConversationsPage = lazy(() => import("./pages/ConversationsPage"));
const LeadsPage = lazy(() => import("./pages/LeadsPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

class AppErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Application rendering error:", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <main className="error-screen"><Brand /><span className="section-kicker">SOMETHING DIDN’T GO AS PLANNED</span><h1>Let’s get you back on track.</h1><p>The page ran into an unexpected problem. Your saved workspace data has not been changed.</p><button className="button button-lime" onClick={() => window.location.assign("/")}>Return home</button></main>;
    }
    return this.props.children;
  }
}

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="loading-screen"><span className="spinner" /><span>Loading your workspace…</span></div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return (
    <Suspense fallback={<div className="loading-screen"><span className="spinner" /><span>Loading your workspace…</span></div>}>
      <DashboardLayout />
    </Suspense>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/app" element={<ProtectedRoutes />}>
          <Route index element={<OverviewPage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="conversations" element={<ConversationsPage />} />
          <Route path="leads" element={<LeadsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppErrorBoundary>
  );
}
