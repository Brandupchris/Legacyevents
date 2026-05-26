import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

interface BackLinkProps {
  to?: string;
  label?: string;
  className?: string;
}

export const BackLink = ({ to = "/start", label = "Back", className = "" }: BackLinkProps) => (
  <Link
    to={to}
    className={`group inline-flex items-center gap-2 text-ink/60 hover:text-ink transition-colors ${className}`}
  >
    <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
    <span className="eyebrow">{label}</span>
  </Link>
);
