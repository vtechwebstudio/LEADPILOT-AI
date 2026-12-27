import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Bot, Check, ChevronDown, MessageCircle, ShieldCheck, Sparkles, Target, TrendingUp, Users, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Brand } from "../components/Brand";

const features = [
  { icon: Bot, title: "AI that gets your business", text: "Give every customer a thoughtful, on-brand response in seconds, grounded in your own services and guidance." },
  { icon: Target, title: "Know which leads to call", text: "Turn real conversations into clear requirements, purchase intent, and a priority your team can act on." },
  { icon: MessageCircle, title: "Every conversation, in context", text: "Keep customer messages, useful summaries, and next steps connected in one straightforward workspace." },
  { icon: TrendingUp, title: "See what moves the needle", text: "Follow lead growth and conversation activity with practical analytics built for your daily decisions." },
];

const steps = [
  ["01", "Set up your business", "Add your services and a little business context so your assistant knows how to help."],
  ["02", "Start a conversation", "Chat with your AI assistant or capture the enquiries your team is already receiving."],
  ["03", "Follow up with clarity", "Review qualified leads, customer needs, and conversation history from one place."],
];

const plans = [
  { name: "Starter", price: "$0", detail: "For teams getting organized", bullets: ["Lead and conversation workspace", "AI assistant setup", "Simple analytics"], action: "Get started", featured: false },
  { name: "Growth", price: "$29", detail: "For teams ready to move faster", bullets: ["Everything in Starter", "AI lead qualification", "Conversation summaries", "Priority insights"], action: "Start with Growth", featured: true },
  { name: "Scale", price: "$79", detail: "For growing support teams", bullets: ["Everything in Growth", "More team capacity", "Advanced reporting", "Dedicated onboarding"], action: "Talk to our team", featured: false },
];

const faqs = [
  ["What is LeadPilot AI?", "LeadPilot AI is a customer support and lead management workspace that helps small businesses respond thoughtfully, understand customer needs, and organize follow-ups."],
  ["Do I need an AI key to use the app?", "Yes. A Gemini API key configured on the server enables AI replies and lead qualification. The app will explain what is missing rather than pretending AI is available."],
  ["Where is my customer data stored?", "Your data is stored in your own Supabase project. Row Level Security policies ensure signed-in users can access only their own records."],
  ["Can I change AI responses before sending?", "The assistant workspace is designed for your team to review and use responses in context. Configure your business details and assistant instructions in Settings."],
];

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <main className="landing">
      <header className="marketing-nav">
        <div className="nav-inner">
          <Brand />
          <button className="mobile-menu-toggle" aria-label="Toggle navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
            <span /><span /><span />
          </button>
          <nav className={`marketing-links${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
            <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
            <a href="#pricing" onClick={() => setMenuOpen(false)}>Pricing</a>
            <div className="nav-actions">
              <Link className="nav-login" to="/login">Log in</Link>
              <Link className="button button-lime button-small" to="/signup">Get started <ArrowUpRight size={15} /></Link>
            </div>
          </nav>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> CUSTOMER CONVERSATIONS, MADE CLEARER</div>
          <h1>Turn conversations<br />into <span>customers.</span></h1>
          <p>Meet the support workspace that helps you respond with care, uncover what customers need, and move every good lead forward.</p>
          <div className="hero-actions">
            <Link to="/signup" className="button button-lime">Get started for free <ArrowRight size={17} /></Link>
            <a href="#features" className="button button-quiet">Explore features <ArrowDown size={16} /></a>
          </div>
          <div className="hero-proof"><span className="proof-avatars"><i>J</i><i>A</i><i>M</i></span><span>Made for the people behind small businesses</span></div>
        </div>
        <div className="hero-preview" aria-label="Product dashboard preview">
          <div className="preview-window">
            <div className="preview-topbar"><div className="preview-dots"><i /><i /><i /></div><span>YOUR WORKSPACE <b>·</b> OVERVIEW</span><span className="preview-avatar">JD</span></div>
            <div className="preview-body">
              <aside className="preview-sidebar"><div className="preview-mini-brand"><span className="brand-mark"><ArrowUpRight size={12} /></span> leadpilot</div><div className="preview-nav active"><TrendingUp size={12} /> Overview</div><div className="preview-nav"><Bot size={12} /> AI Assistant</div><div className="preview-nav"><MessageCircle size={12} /> Conversations</div><div className="preview-nav"><Users size={12} /> Leads</div></aside>
              <div className="preview-dashboard">
                <div className="preview-heading"><div><small>MONDAY, OCTOBER 21</small><h3>Good morning, Jordan <span>✳</span></h3></div><span className="preview-badge">Preview · sample data</span></div>
                <div className="preview-stats"><div><small>Total leads</small><b>248</b><em>↗ 12.8%</em></div><div><small>Conversations</small><b>86</b><em>↗ 8.2%</em></div><div><small>Qualified</small><b>64</b><em>↗ 16.4%</em></div></div>
                <div className="preview-chart">
                  <div className="preview-chart-head"><span>Lead activity</span><small>Last 7 days⌄</small></div>
                  <div className="preview-chart-lines"><i /><i /><i /><i /></div>
                  <svg viewBox="0 0 500 112" preserveAspectRatio="none" role="img" aria-label="Illustrative rising lead activity chart"><path d="M0 94 C35 88 47 76 72 80 S115 90 143 66 S188 71 215 54 S264 71 290 49 S335 62 366 28 S415 44 438 26 S475 19 500 8" fill="none" stroke="#B7F36B" strokeWidth="3" /><path d="M0 94 C35 88 47 76 72 80 S115 90 143 66 S188 71 215 54 S264 71 290 49 S335 62 366 28 S415 44 438 26 S475 19 500 8 V112 H0Z" fill="url(#chartfade)" opacity=".15" /><defs><linearGradient id="chartfade" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#B7F36B" /><stop offset="1" stopColor="#B7F36B" stopOpacity="0" /></linearGradient></defs></svg>
                  <div className="preview-chart-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
                </div>
                <div className="preview-bottom"><div><span className="preview-icon"><MessageCircle size={13} /></span><span><b>New conversation</b><small>Pricing enquiry · 2 min ago</small></span><span className="preview-status">New</span></div><div><span className="preview-icon"><Sparkles size={13} /></span><span><b>Lead qualified</b><small>Northstar Studio · 18 min ago</small></span><span className="preview-status qualified">High intent</span></div></div>
              </div>
            </div>
          </div>
          <div className="preview-floating"><span><Zap size={15} /></span><div><b>A little more time for people</b><small>Less admin, more meaningful follow-up.</small></div></div>
        </div>
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
      </section>

      <section className="trust-strip"><span>BUILT FOR THE EVERYDAY WORK OF</span><div><b>Independent teams</b><i /> <b>Service businesses</b><i /> <b>Growing companies</b><i /> <b>Customer-first people</b></div></section>

      <section className="section features-section" id="features">
        <div className="section-heading"><span className="section-kicker">LESS BUSYWORK. BETTER FOLLOW-THROUGH.</span><h2>Small details make<br />a <span>big difference.</span></h2><p>The tools to turn a scattered inbox into a clearer, more personal customer experience.</p></div>
        <div className="feature-grid">{features.map(({ icon: Icon, title, text }, index) => <article className="feature-card" key={title}><span className="feature-icon">{index === 0 ? <Sparkles size={20} /> : <Icon size={20} />}</span><span className="feature-number">0{index + 1}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
      </section>

      <section className="section how-section" id="how-it-works">
        <div className="how-left"><span className="section-kicker">A CLEARER WAY TO WORK</span><h2>From first hello<br />to <span>next step.</span></h2><p>No complicated setup. Just a more considered way to handle your customer conversations and the opportunities in them.</p><Link className="text-link" to="/signup">Make it yours <ArrowRight size={16} /></Link></div>
        <div className="steps-list">{steps.map(([number, title, text]) => <article className="step-card" key={number}><span className="step-number">{number}</span><div><h3>{title}</h3><p>{text}</p></div><Check size={17} /></article>)}</div>
      </section>

      <section className="pricing-section section" id="pricing">
        <div className="section-heading"><span className="section-kicker">SIMPLE, STRAIGHTFORWARD PRICING</span><h2>Room to <span>grow.</span></h2><p>Start with the essentials. Move up when the time is right.</p></div>
        <div className="pricing-grid">{plans.map((plan) => <article className={`price-card${plan.featured ? " price-featured" : ""}`} key={plan.name}>{plan.featured && <div className="popular-tag">MOST POPULAR</div>}<div className="price-title"><h3>{plan.name}</h3><p>{plan.detail}</p></div><div className="price-amount"><strong>{plan.price}</strong><span>/ month</span></div><Link to="/signup" className={`button ${plan.featured ? "button-lime" : "button-outline"}`}>{plan.action}<ArrowRight size={16} /></Link><div className="price-divider" /><span className="plan-includes">INCLUDES</span><ul>{plan.bullets.map((bullet) => <li key={bullet}><Check size={15} />{bullet}</li>)}</ul></article>)}</div>
        <p className="pricing-note"><ShieldCheck size={14} /> Plan descriptions are illustrative. Configure your own billing before offering paid plans.</p>
      </section>

      <section className="section faq-section" id="faq">
        <div><span className="section-kicker">GOOD QUESTIONS</span><h2>Still curious?</h2><p>Here are a few things people usually want to know.</p></div>
        <div className="faq-list">{faqs.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={17} /></summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="closing-cta"><div className="cta-mark"><ArrowUpRight size={20} /></div><span className="section-kicker">A BETTER CONVERSATION STARTS HERE</span><h2>Ready to make every<br />conversation count?</h2><p>Give your team a little more clarity, and your customers a lot more care.</p><Link to="/signup" className="button button-lime">Get started for free <ArrowRight size={17} /></Link></section>

      <footer className="site-footer"><div className="footer-main"><Brand /><p>Thoughtful customer conversations.<br />Better follow-through for growing teams.</p><div className="footer-links"><a href="#features">Features</a><a href="#how-it-works">How it works</a><a href="#pricing">Pricing</a><Link to="/login">Log in</Link><Link to="/signup">Get started</Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} LeadPilot AI. Made for better conversations.</span><span><a href="mailto:hello@leadpilot.ai">Contact</a><a href="#faq">FAQs</a></span></div></footer>
    </main>
  );
}
