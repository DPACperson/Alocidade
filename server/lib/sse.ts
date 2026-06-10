// ============================================================
//  Tempo real (SSE) — empurra eventos para todos os navegadores conectados
//  Usado para o mapa atualizar na hora quando um problema é criado/atualizado.
// ============================================================
import { Router, type Response } from "express";

const sseClients = new Set<Response>();

// Envia um evento ("problem:new", etc.) para todos os clientes conectados.
export function broadcast(event: string, data: any) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of sseClients) { try { c.write(payload); } catch { /* cliente desconectado */ } }
}

// Rota que mantém a conexão aberta (Server-Sent Events).
export const sseRouter = Router();
sseRouter.get("/api/events", (req, res) => {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  res.write("retry: 3000\n\n");
  sseClients.add(res);
  const ping = setInterval(() => { try { res.write(": ping\n\n"); } catch { /* */ } }, 25000);
  req.on("close", () => { clearInterval(ping); sseClients.delete(res); });
});
