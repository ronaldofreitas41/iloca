import { Toaster } from "@/components/ui/sonner";

/** Área onde aparecem os avisos do sistema (ver `lib/avisos.ts`). */
export function AvisosProvider() {
  return <Toaster position="top-center" richColors closeButton />;
}
