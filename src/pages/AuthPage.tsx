import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, LockKeyhole, Mail, Sparkles } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Brand } from "../components/Brand";
import { Notice } from "../components/Notice";
import { useAuth } from "../lib/useAuth";
import { setupMessage } from "../lib/supabase";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const { user, configured, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  if (user) return <Navigate to="/app" replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (isSignup && name.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      if (isSignup) {
        await signUp(email.trim(), password, name.trim());
        setMessage("Account created. Check your email for a confirmation link, then sign in.");
      } else {
        await signIn(email.trim(), password);
        navigate("/app", { replace: true });
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Brand />
        <div className="auth-visual-copy"><span className="section-kicker">MAKE EVERY HELLO COUNT</span><h1>Good conversations<br />move <span>business forward.</span></h1><p>A calmer space for your customer conversations, your team, and what comes next.</p><div className="auth-visual-card"><div className="auth-card-icon"><Sparkles size={18} /></div><span>THE LITTLE THINGS ADD UP</span><p>Know what a customer needs.<br />Remember what matters.<br /><b>Follow through with confidence.</b></p><div className="auth-card-lines"><i /><i /><i /></div></div></div>
        <div className="auth-visual-footer"><span>Built for small teams with big care.</span><span>Private by design <LockKeyhole size={13} /></span></div>
      </section>
      <section className="auth-panel"><div className="auth-mobile-brand"><Brand /></div><div className="auth-form-wrap"><Link to="/" className="back-link"><ArrowLeft size={15} /> Back to home</Link><span className="section-kicker">{isSignup ? "YOUR NEXT CHAPTER" : "WELCOME BACK"}</span><h2>{isSignup ? "Create your account" : "Welcome back"}</h2><p>{isSignup ? "Start building stronger customer relationships." : "Sign in to pick up right where you left off."}</p>
        {!configured && <Notice>{setupMessage}</Notice>}
        {error && <Notice>{error}</Notice>}{message && <Notice success>{message}</Notice>}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {isSignup && <label>Your name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Jordan Davis" required /></label>}
          <label>Email address<span className="field-with-icon"><Mail size={16} /><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" required /></span></label>
          <label>Password<span className="field-with-icon"><LockKeyhole size={16} /><input type="password" autoComplete={isSignup ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? "At least 8 characters" : "Your password"} minLength={8} required /></span></label>
          <button className="button button-lime auth-submit" type="submit" disabled={busy || !configured}>{busy ? <><span className="spinner" /> {isSignup ? "Creating account…" : "Signing in…"}</> : <>{isSignup ? "Create account" : "Log in"} <ArrowRight size={17} /></>}</button>
        </form>
        <div className="auth-switch">{isSignup ? "Already have an account?" : "New to LeadPilot?"} <Link to={isSignup ? "/login" : "/signup"}>{isSignup ? "Log in" : "Create an account"} <ArrowUpRight size={14} /></Link></div>
        <div className="auth-footnote"><LockKeyhole size={13} /> Your workspace is private and protected by Supabase.</div>
      </div></section>
    </main>
  );
}
