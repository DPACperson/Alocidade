// ============================================================
//  Constantes compartilhadas por várias rotas
// ============================================================

// Status possíveis de um problema, em ordem de progresso.
export const STATUS = ["reportado", "analise", "andamento", "resolvido"];
// Níveis de prioridade.
export const PRIORIDADES = ["baixa", "media", "alta", "urgente"];
// Categorias de problema aceitas.
export const CATEGORIAS = ["buraco", "lampada", "lixo", "calcada", "esgoto", "outros"];

// Quantos dias o morador precisa ter residência cadastrada antes de poder
// entrar num grupo do próprio bairro (regra das "2 semanas").
export const JOIN_DAYS = 14;

// Chave do Google Maps JS — é uma chave de NAVEGADOR (sempre exposta ao cliente).
// Restrinja-a por referrer/HTTP no Google Cloud Console. Sobrescreva via env GOOGLE_MAPS_KEY.
export const GOOGLE_MAPS_KEY = process.env.GOOGLE_MAPS_KEY || "AIzaSyCV9XEi9-24B8gRE0byGT9fRLjMkcOaMAk";
