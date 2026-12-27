import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className={`brand${compact ? " brand-compact" : ""}`} aria-label="LeadPilot AI home">
      <span className="brand-mark"><ArrowUpRight size={17} strokeWidth={2.8} /></span>
      {!compact && <span>leadpilot<span className="brand-ai">.ai</span></span>}
    </Link>
  );
}
