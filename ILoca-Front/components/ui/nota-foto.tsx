import { useState } from "react";

/** Foto da nota anexada a um item: abre e fecha no próprio lugar. */
export function FotoDaNota({ foto }: { foto: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <div className="mt-1">
      <button type="button" className="text-xs font-medium text-blue-600 hover:text-blue-700" onClick={() => setAberta((v) => !v)}>
        {aberta ? "Ocultar nota" : "Ver foto da nota"}
      </button>
      {aberta && <img src={foto} alt="Foto da nota" className="mt-2 max-h-96 w-full max-w-md rounded-md border border-border object-contain" />}
    </div>
  );
}
