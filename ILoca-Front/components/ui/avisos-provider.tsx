import { Toaster } from "@/components/ui/sonner";

/** Área onde aparecem os avisos do sistema (ver os avisos em `lib/utils.ts`). */
export function AvisosProvider() {
  return <Toaster position="top-center" richColors closeButton />;
}
