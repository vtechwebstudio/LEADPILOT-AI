import { AlertCircle, CheckCircle2 } from "lucide-react";

export function Notice({ children, success = false }: { children: string; success?: boolean }) {
  const Icon = success ? CheckCircle2 : AlertCircle;
  return (
    <div className={`notice${success ? " notice-success" : ""}`} role={success ? "status" : "alert"}>
      <Icon size={17} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
