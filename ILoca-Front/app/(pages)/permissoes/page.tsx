import { redirect } from "next/navigation";

/** As permissões agora são editadas em Usuários. */
export default function PermissoesPage() {
  redirect("/usuarios");
}
