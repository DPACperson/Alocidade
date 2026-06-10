// ============================================================
//  Rotas de CONFIG (lidas pelo app na inicialização)
// ============================================================
import { Router } from "express";
import { BAIRROS_VR, VR_CENTER, VR_BOUNDS } from "../db.js";
import { GOOGLE_MAPS_KEY, JOIN_DAYS } from "../lib/constants.js";

export const configRouter = Router();

// Config pública: chave do mapa, centro/limites de Volta Redonda e lista de bairros.
configRouter.get("/api/config", (_req, res) => {
  res.json({ googleMapsKey: GOOGLE_MAPS_KEY, center: VR_CENTER, bounds: VR_BOUNDS, bairros: BAIRROS_VR, join_dias: JOIN_DAYS });
});
