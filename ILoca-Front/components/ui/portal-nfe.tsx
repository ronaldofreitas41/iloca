import { ExternalLink } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

const PORTAL_NFE = "https://www.nfe.fazenda.gov.br/portal/principal.aspx";

/** Atalho para o Portal Nacional da NF-e, em nova aba. */
export function PortalNfe() {
  return (
    <a
      href={PORTAL_NFE}
      target="_blank"
      rel="noopener noreferrer"
      title="Abrir o Portal Nacional da NF-e"
      aria-label="Abrir o Portal Nacional da NF-e"
      className={buttonVariants({ variant: "outline", size: "sm", className: "text-xs" })}
    >
      <ExternalLink className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Portal NF-e</span>
    </a>
  );
}
