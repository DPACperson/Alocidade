// ============================================================
//  Moderação — filtro de palavras banidas (só o ADM cadastra)
// ============================================================
import { db } from "../db.js";

// Lista (em minúsculas) das palavras banidas cadastradas pelo admin.
export function bannedList(): string[] {
  return (db.prepare("SELECT palavra FROM banned_words").all() as any[]).map((r) => String(r.palavra).toLowerCase());
}

// Lança um erro 400 se algum dos textos contiver uma palavra banida.
// Use em qualquer texto público (posts, comentários, denúncias, suporte).
export function assertClean(...texts: (string | null | undefined)[]) {
  const words = bannedList();
  if (!words.length) return;
  const hay = texts.filter(Boolean).join(" ").toLowerCase();
  const hit = words.find((w) => w && hay.includes(w));
  if (hit) {
    const e: any = new Error(`Mensagem bloqueada: contém uma palavra não permitida ("${hit}").`);
    e.status = 400;
    throw e;
  }
}
