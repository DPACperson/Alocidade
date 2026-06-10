// ============================================================
//  core.ts — FUNDAÇÃO COMPARTILHADA do app (a "biblioteca" comum)
//  Aqui ficam: tipos, ícones, estado, chamada de API, mapas, anti-erro,
//  cabeçalho/menu (shell), componentes e modais reaproveitados por várias abas.
//  CADA ABA tem seu próprio arquivo em client/views/.
// ============================================================
import { render } from "./nav";
import { openA11y } from "./a11y";

declare const L: any;       // Leaflet (CDN no index.html) — usado como fallback do mapa
declare const google: any;  // Google Maps (carregado sob demanda quando há chave)

// ---------- Tipos ----------
export interface User { id: number; username: string; email: string; phone?: string; foto_url?: string; role: string; is_super?: number; setor?: string | null; username_changed?: number; data_cadastro?: string; bairro_residencia?: string | null; endereco_residencia?: string | null; residencia_lat?: number | null; residencia_lng?: number | null; residencia_data?: string | null; }
export interface Problem {
  id: number; titulo: string; descricao: string; categoria: string; status: string; prioridade: string;
  endereco: string; bairro: string; latitude?: number; longitude?: number; foto_url?: string;
  email_relator: string; usuario_id?: number; data_criacao: string;
  contagem_confirmacoes: number; confirmado_por_mim?: boolean;
}
export interface Update { id: number; problema_id: number; status_novo: string; descricao_acao: string; secretaria_responsavel: string; data_hora: string; }
export interface Bairro { nome: string; lat: number; lng: number; regiao: string; }

// ============================================================
//  ÍCONES (SVG estilo Lucide — substitui emojis)
// ============================================================
const SVG: Record<string, string> = {
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5C17.7 10.2 18 9 18 8a6 6 0 0 0-12 0c0 1 .2 2.2 1.5 3.5.8.8 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
  droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  cone: '<path d="M9.3 6.2a4.55 4.55 0 0 0 5.4 0"/><path d="M7.9 10.7c.9.8 2.4 1.3 4.1 1.3s3.2-.5 4.1-1.3"/><path d="M13.9 3.5a1.93 1.93 0 0 0-3.8 0L6.3 17a3 3 0 0 0-.7 3.8 3 3 0 0 0 3.8.7c.6-.3 5.6-.3 6.2 0a3 3 0 0 0 3.8-.7 3 3 0 0 0-.7-3.8Z"/><path d="M2 21h20"/>',
  bricks: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
  trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
  search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  thumb: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
  bars: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  flag: '<path d="M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v10s-1 1-4 1-5-2-8-2-4 1-4 1"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 6 10 7L22 6"/>',
  sort: '<path d="M11 5h10"/><path d="M11 9h7"/><path d="M11 13h4"/><path d="m3 17 3 3 3-3"/><path d="M6 20V4"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  locate: '<line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><circle cx="12" cy="12" r="6"/>',
  alert: '<path d="m21.7 18-9-15a1 1 0 0 0-1.7 0l-9 15a1 1 0 0 0 .9 1.5h18a1 1 0 0 0 .9-1.5Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  shieldAlert: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
  cloud: '<path d="M17.5 19a4.5 4.5 0 0 0 0-9 6 6 0 0 0-11.6 1.5A4 4 0 0 0 6 19Z"/>',
  rain: '<path d="M16 14a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.3A3.5 3.5 0 0 0 6 14"/><line x1="8" y1="18" x2="8" y2="21"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="16" y1="18" x2="16" y2="21"/>',
  wave: '<path d="M2 12c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/><path d="M2 17c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/><path d="M2 7c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/>',
  heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 12 5 5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
  life: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="4.9" y1="4.9" x2="9.2" y2="9.2"/><line x1="14.8" y1="14.8" x2="19.1" y2="19.1"/><line x1="14.8" y1="9.2" x2="19.1" y2="4.9"/><line x1="4.9" y1="19.1" x2="9.2" y2="14.8"/>',
  star: '<path d="m12 2 3 6.5 7 .9-5 4.8 1.3 7L12 18l-6.6 3.2L6.7 14l-5-4.8 7-.9Z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-4.5-4.5L5 21"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
  ban: '<circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/>',
};
export function ic(name: string, size = 18, stroke = 2) { return `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${SVG[name] || ""}</svg>`; }

// ---------- Categorias / status / prioridade ----------
export const CAT: Record<string, { nome: string; color: string; ic: string }> = {
  buraco:  { nome: "Buraco",             color: "#e74c3c", ic: "cone" },
  lampada: { nome: "Lâmpada Queimada",   color: "#f5c043", ic: "bulb" },
  lixo:    { nome: "Lixo Acumulado",     color: "#2ecc71", ic: "trash" },
  calcada: { nome: "Calçada Danificada", color: "#8e8e9e", ic: "bricks" },
  esgoto:  { nome: "Esgoto",             color: "#3498db", ic: "droplet" },
  outros:  { nome: "Outros",             color: "#7a869c", ic: "dots" },
};
export const STATUS_LABEL: Record<string, string> = { reportado: "Reportado", analise: "Em Análise", andamento: "Em Andamento", resolvido: "Resolvido" };
export const PRIO_LABEL: Record<string, string> = { urgente: "Urgente", alta: "Alta", media: "Média", baixa: "Baixa" };
export const STATUS_COLOR: Record<string, string> = { reportado: "#f5a623", analise: "#3aa0ff", andamento: "#8e6bff", resolvido: "#2ecc71" };
export function catInfo(c: string) { return CAT[c] || CAT.outros; }
export function catGlyph(cat: string, size = 18) { const c = catInfo(cat); return `<span class="cg" style="color:${c.color}">${ic(c.ic, size)}</span>`; }
export function catIcon(cat: string, size = 34) { const c = catInfo(cat); return `<div class="cat-icon" style="background:${c.color}22;color:${c.color};width:${size}px;height:${size}px">${ic(c.ic, Math.round(size * 0.52))}</div>`; }

// ---------- Estado global do app ----------
export const state = {
  token: localStorage.getItem("alo_token") as string | null,
  user: JSON.parse(localStorage.getItem("alo_user") || "null") as User | null,
  theme: localStorage.getItem("alo_theme") || "dark",
  view: "dashboard",
  drawerOpen: false,
  notifCount: 0,
};
// Estado de navegação auxiliar (ex.: abrir um problema ao chegar na aba Problemas).
export const ui = { pendingDetailId: null as number | null };
export const filters = { q: "", categoria: "", status: "", prioridade: "", sort: "recentes" };
document.documentElement.setAttribute("data-theme", state.theme);
export function isStaff() { return state.user?.role === "admin" || state.user?.role === "secretaria"; }
export function setToken(token: string, user: User) { state.token = token; state.user = user; localStorage.setItem("alo_token", token); localStorage.setItem("alo_user", JSON.stringify(user)); }
export function logout() { try { api("/auth/logout", { method: "POST" }).catch(() => {}); } catch { /* registro de logout é best-effort */ } state.token = null; state.user = null; localStorage.removeItem("alo_token"); localStorage.removeItem("alo_user"); closeRealtime(); render(); }

// ---------- Base da API ----------
// No navegador/PC fica vazio (usa caminho relativo "/api").
// No app Android (Capacitor) o front é servido localmente, então as chamadas
// precisam apontar para o servidor. Defina window.ALO_API_BASE no index.html
// (ex.: "http://10.0.2.2:3000" no emulador, ou o IP do PC no celular físico).
export const API_BASE: string = (window as any).ALO_API_BASE || localStorage.getItem("alo_api_base") || "";
export function apiUrl(path: string) { return `${API_BASE}/api${path}`; }

// ---------- Chamada de API (adiciona o token automaticamente) ----------
export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(opts.headers as any) };
  if (state.token) headers["Authorization"] = `Bearer ${state.token}`;
  const res = await fetch(apiUrl(path), { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).error || "Erro na requisição");
  return data as T;
}

// ---------- Config vinda do servidor (chave do mapa, bairros de VR) ----------
export let cfg: { googleMapsKey: string; center: { lat: number; lng: number }; bounds: any; bairros: Bairro[]; join_dias: number } = {
  googleMapsKey: "", center: { lat: -22.5232, lng: -44.1041 },
  bounds: { south: -22.575, west: -44.165, north: -22.465, east: -44.050 }, bairros: [], join_dias: 14,
};
export async function loadConfig() { try { cfg = await api("/config"); } catch { /* usa defaults */ } }

// ============================================================
//  MAPA UNIFICADO — Google Maps (se houver chave) com fallback Leaflet
//  Tudo travado nos limites de Volta Redonda.
// ============================================================
let mapsReady: Promise<"google" | "leaflet"> | null = null;
function loadScript(src: string) { return new Promise<void>((ok, err) => { const s = document.createElement("script"); s.src = src; s.async = true; s.onload = () => ok(); s.onerror = () => err(new Error("script")); document.head.appendChild(s); }); }
function ensureMaps(): Promise<"google" | "leaflet"> {
  if (mapsReady) return mapsReady;
  mapsReady = (async () => {
    if (cfg.googleMapsKey) {
      try { await loadScript(`https://maps.googleapis.com/maps/api/js?key=${cfg.googleMapsKey}&v=weekly`); if ((window as any).google?.maps) return "google"; } catch { /* cai no fallback */ }
    }
    return "leaflet";
  })();
  return mapsReady;
}
const GMAP_DARK = [
  { elementType: "geometry", stylers: [{ color: "#1a2236" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9aa4b8" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#10162400" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#2a3650" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0e1626" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
];
function gPinUrl(color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="38" viewBox="0 0 30 38"><path d="M15 0C7 0 1 6 1 14c0 9 14 24 14 24s14-15 14-24C29 6 23 0 15 0Z" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="15" cy="14" r="5" fill="#fff"/></svg>`;
  return "data:image/svg+xml;base64," + btoa(svg);
}
export interface GeoMap { addCatMarker(p: Problem, onClick: () => void): void; addMarker(lat: number, lng: number, color: string, onClick?: () => void): any; onClick(cb: (lat: number, lng: number) => void): void; setView(lat: number, lng: number, zoom?: number): void; clear(): void; invalidate(): void; destroy(): void; }
export async function makeMap(el: HTMLElement, opts: { center?: { lat: number; lng: number }; zoom?: number; restrict?: boolean } = {}): Promise<GeoMap> {
  const engine = await ensureMaps();
  const c = opts.center ?? cfg.center; const zoom = opts.zoom ?? 13;
  if (engine === "google") {
    const g = google.maps;
    const map = new g.Map(el, {
      center: c, zoom, disableDefaultUI: false, clickableIcons: false, mapTypeControl: false, streetViewControl: false, fullscreenControl: false,
      styles: state.theme === "dark" ? GMAP_DARK : undefined,
      restriction: opts.restrict !== false ? { latLngBounds: cfg.bounds, strictBounds: false } : undefined,
    });
    let markers: any[] = [];
    return {
      addCatMarker(p, onClick) { const m = new g.Marker({ position: { lat: p.latitude!, lng: p.longitude! }, map, icon: { url: gPinUrl(catInfo(p.categoria).color), scaledSize: new g.Size(30, 38), anchor: new g.Point(15, 38) } }); m.addListener("click", onClick); markers.push(m); },
      addMarker(lat, lng, color, onClick) { const m = new g.Marker({ position: { lat, lng }, map, icon: { url: gPinUrl(color), scaledSize: new g.Size(30, 38), anchor: new g.Point(15, 38) } }); if (onClick) m.addListener("click", onClick); markers.push(m); return m; },
      onClick(cb) { map.addListener("click", (e: any) => cb(e.latLng.lat(), e.latLng.lng())); },
      setView(lat, lng, z) { map.setCenter({ lat, lng }); if (z) map.setZoom(z); },
      clear() { markers.forEach((m) => m.setMap(null)); markers = []; },
      invalidate() { g.event.trigger(map, "resize"); },
      destroy() { markers.forEach((m) => m.setMap(null)); markers = []; el.innerHTML = ""; },
    };
  }
  // ---- Fallback Leaflet ----
  const map = L.map(el, { attributionControl: false }).setView([c.lat, c.lng], zoom);
  const tiles = state.theme === "dark" ? "dark_all" : "light_all";
  L.tileLayer(`https://{s}.basemaps.cartocdn.com/${tiles}/{z}/{x}/{y}{r}.png`, { maxZoom: 19 }).addTo(map);
  if (opts.restrict !== false) map.setMaxBounds([[cfg.bounds.south, cfg.bounds.west], [cfg.bounds.north, cfg.bounds.east]]);
  let markers: any[] = [];
  setTimeout(() => map.invalidateSize(), 60);
  return {
    addCatMarker(p, onClick) { const m = L.marker([p.latitude!, p.longitude!], { icon: pinIcon(p.categoria) }).addTo(map); m.on("click", onClick); markers.push(m); },
    addMarker(lat, lng, color, onClick) { const m = L.marker([lat, lng], { icon: L.divIcon({ className: "", html: `<div class="map-pin" style="--pc:${color}"></div>`, iconSize: [30, 38], iconAnchor: [15, 38] }) }).addTo(map); if (onClick) m.on("click", onClick); markers.push(m); return m; },
    onClick(cb) { map.on("click", (e: any) => cb(e.latlng.lat, e.latlng.lng)); },
    setView(lat, lng, z) { map.setView([lat, lng], z ?? map.getZoom()); },
    clear() { markers.forEach((m) => map.removeLayer(m)); markers = []; },
    invalidate() { map.invalidateSize(); },
    destroy() { try { map.remove(); } catch { /* */ } },
  };
}
export function pinIcon(cat: string, selected = false) {
  const c = catInfo(cat);
  return L.divIcon({ className: "", html: `<div class="map-pin ${selected ? "sel" : ""}" style="--pc:${c.color}"><span>${ic(c.ic, 14)}</span></div>`, iconSize: [30, 38], iconAnchor: [15, 38] });
}

// ============================================================
//  ANTI-ERRO (recall) — captura falhas, registra no servidor e recupera
// ============================================================
export function reportError(contexto: string, mensagem: string, stack?: string) {
  try { fetch(apiUrl("/errors"), { method: "POST", headers: { "Content-Type": "application/json", ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}) }, body: JSON.stringify({ contexto, mensagem, stack }) }).catch(() => {}); } catch { /* */ }
}
window.addEventListener("error", (e) => reportError("window.error", e.message, e.error?.stack));
window.addEventListener("unhandledrejection", (e: any) => reportError("unhandledrejection", String(e.reason?.message ?? e.reason), e.reason?.stack));
// Envolve uma view assíncrona: se falhar, registra e mostra UI de recuperação ("Tentar novamente").
export async function safeView(name: string, fn: () => Promise<void>) {
  try { await fn(); }
  catch (e: any) {
    reportError(`view:${name}`, e?.message ?? "erro na tela", e?.stack);
    const scr = document.getElementById("screen") || app();
    scr.innerHTML = `<div class="recall-box"><div class="big">${ic("alert", 40)}</div>
      <div class="recall-title">Algo deu errado nesta tela</div>
      <div class="recall-msg">${esc(e?.message || "Tente novamente em instantes.")}</div>
      <button class="btn btn-primary" id="recall-retry">Tentar novamente</button></div>`;
    const b = document.getElementById("recall-retry"); if (b) b.onclick = () => render();
  }
}

// ---------- Helpers de tela ----------
export const $ = (sel: string) => document.querySelector(sel) as HTMLElement;
export const app = () => document.getElementById("app")!;
export function esc(s: string) { return (s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!)); }
export function fmtDate(iso: string) { const d = new Date(iso.replace(" ", "T")); return isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }); }
export function fmtDateTime(iso: string) { const d = new Date(iso.replace(" ", "T")); return isNaN(d.getTime()) ? iso : d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
export function toast(msg: string) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; $("#phone").appendChild(t); setTimeout(() => t.remove(), 2400); }
export function statusBadge(s: string) { return `<span class="badge badge-status" data-s="${s}">${STATUS_LABEL[s] || s}</span>`; }
export function prioBadge(p: string) { return `<span class="badge badge-prio" data-p="${p}">${PRIO_LABEL[p] || p}</span>`; }
export function pctBadge(pct: number) { const up = pct >= 50; const arrow = pct === 0 ? "" : up ? "↗" : "↘"; return `<span class="pct ${up ? "pct-up" : "pct-down"}">${arrow} ${pct}% resolvido</span>`; }

// ---------- Scroll: dedo (touch nativo), roda do mouse (nativo) e arrasto do mouse ----------
export function enableDragScroll(el: HTMLElement | null) {
  if (!el || (el as any)._drag) return; (el as any)._drag = true;
  let down = false, sy = 0, st = 0, moved = false;
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    if ((e.target as HTMLElement).closest("input,textarea,select,.leaflet-container")) return;
    down = true; sy = e.clientY; st = el.scrollTop; moved = false;
  });
  el.addEventListener("pointermove", (e) => { if (!down) return; const dy = e.clientY - sy; if (Math.abs(dy) > 5) moved = true; el.scrollTop = st - dy; });
  const up = () => { down = false; }; el.addEventListener("pointerup", up); el.addEventListener("pointerleave", up);
  el.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}

// ============================================================
//  TEMPO REAL (SSE)
// ============================================================
let es: EventSource | null = null;
let realtimeHandler: ((event: string, data: any) => void) | null = null;
// As abas chamam setRealtimeHandler() para reagir a eventos do servidor.
export function setRealtimeHandler(fn: ((event: string, data: any) => void) | null) { realtimeHandler = fn; }
export function openRealtime() {
  if (es) return;
  es = new EventSource(apiUrl("/events"));
  const on = (name: string) => es!.addEventListener(name, (e: MessageEvent) => { let d: any = {}; try { d = JSON.parse(e.data); } catch {} realtimeHandler?.(name, d); });
  ["problem:new", "problem:update", "problem:confirm", "problem:delete"].forEach(on);
  es.onerror = () => {};
}
export function closeRealtime() { es?.close(); es = null; }

// ============================================================
//  PERMISSÕES DO CELULAR
//  Pede as permissões usadas pelo app. Funciona tanto no navegador
//  (APIs Web) quanto no app nativo via Capacitor (se os plugins existirem).
//  Chamado uma vez por sessão (a partir do app.ts).
// ============================================================
export async function requestDevicePermissions() {
  if (sessionStorage.getItem("alo_perms_asked")) return;
  sessionStorage.setItem("alo_perms_asked", "1");
  const Cap = (window as any).Capacitor;

  // 1) Notificações (sino do app / avisos da prefeitura)
  try {
    const Local = Cap?.Plugins?.LocalNotifications;
    if (Local?.requestPermissions) await Local.requestPermissions();
    else if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
  } catch { /* usuário pode negar — o app continua funcionando */ }

  // 2) Localização (marcar problemas/denúncias no mapa)
  try {
    const Geo = Cap?.Plugins?.Geolocation;
    if (Geo?.requestPermissions) await Geo.requestPermissions();
    else if (navigator.geolocation) navigator.geolocation.getCurrentPosition(() => {}, () => {}, { timeout: 1 });
  } catch { /* opcional */ }

  // 3) Câmera (fotos das denúncias) — no nativo via Capacitor; no navegador é pedida ao usar.
  try {
    const Cam = Cap?.Plugins?.Camera;
    if (Cam?.requestPermissions) await Cam.requestPermissions();
  } catch { /* opcional */ }
}

// ============================================================
//  AUTENTICAÇÃO (telas de login/cadastro)
// ============================================================
export function renderAuth(mode: "login" | "register" = "login") {
  const brand = `<div class="brand"><div class="mark">${ic("pin", 30)}</div><h1>Alô Cidade</h1><p>Sua voz, nossa cidade</p></div>`;
  if (mode === "register") {
    app().innerHTML = `<div class="auth-wrap">${brand}<div class="auth-card">
      <h2>Criar Conta</h2><div id="err"></div>
      <div class="field"><label>Nome Completo</label><input id="r-name" placeholder="Seu nome completo" /></div>
      <div class="field"><label>Email</label><input id="r-email" type="email" placeholder="seu@email.com" /></div>
      <div class="field"><label>Telefone</label><input id="r-phone" placeholder="(00) 00000-0000" /></div>
      <div class="field"><label>Senha</label><div class="pw-wrap"><input id="r-pass" type="password" placeholder="Mínimo 8 caracteres" /><button class="toggle" data-tg="r-pass">👁</button></div></div>
      <div class="field"><label>Confirmar Senha</label><div class="pw-wrap"><input id="r-pass2" type="password" placeholder="Repita a senha" /><button class="toggle" data-tg="r-pass2">👁</button></div></div>
      <button class="btn btn-primary btn-block" id="r-submit">Criar Conta</button>
      <div class="auth-link">Já tem uma conta? <a id="go-login">Entrar</a></div></div></div>`;
    $("#go-login").onclick = () => renderAuth("login"); bindPwToggles();
    $("#r-submit").onclick = async () => {
      if (val("r-pass") !== val("r-pass2")) return showErr("As senhas não coincidem");
      try { const r = await api<{ token: string; user: User }>("/auth/register", { method: "POST", body: JSON.stringify({ username: val("r-name"), email: val("r-email"), phone: val("r-phone"), password: val("r-pass") }) }); setToken(r.token, r.user); state.view = "dashboard"; render(); } catch (e: any) { showErr(e.message); }
    };
    return;
  }
  app().innerHTML = `<div class="auth-wrap">${brand}<div class="auth-card">
    <h2>Entrar</h2><div id="err"></div>
    <div class="field"><label>Email</label><input id="l-email" type="email" value="miguelfutebol@gmail.com" /></div>
    <div class="field"><label>Senha</label><div class="pw-wrap"><input id="l-pass" type="password" value="12345678" /><button class="toggle" data-tg="l-pass">👁</button></div></div>
    <button class="btn btn-primary btn-block" id="l-submit">Entrar</button>
    <div class="auth-link">Não tem uma conta? <a id="go-reg">Cadastre-se</a></div></div></div>`;
  $("#go-reg").onclick = () => renderAuth("register"); bindPwToggles();
  $("#l-submit").onclick = async () => { try { const r = await api<{ token: string; user: User }>("/auth/login", { method: "POST", body: JSON.stringify({ email: val("l-email"), password: val("l-pass") }) }); setToken(r.token, r.user); state.view = "dashboard"; render(); } catch (e: any) { showErr(e.message); } };
}
function bindPwToggles() { document.querySelectorAll(".toggle").forEach((b) => (b as HTMLElement).onclick = () => { const inp = document.getElementById((b as HTMLElement).dataset.tg!) as HTMLInputElement; inp.type = inp.type === "password" ? "text" : "password"; }); }
function val(id: string) { return (document.getElementById(id) as HTMLInputElement).value.trim(); }
function showErr(m: string) { const e = $("#err"); if (e) e.innerHTML = `<div class="error-msg">${esc(m)}</div>`; }

// ============================================================
//  SHELL (cabeçalho + menu lateral). O menu (NAV) lista as abas.
// ============================================================
export function shell(inner: string) { return `${header()}<div class="screen" id="screen">${inner}</div>${drawer()}<div class="overlay ${state.drawerOpen ? "open" : ""}" id="overlay"></div>`; }
function header() {
  return `<div class="header">
    <div class="logo" id="h-logo"><span class="pin">${ic("pin", 20)}</span> Alô Cidade</div>
    <div class="spacer"></div>
    <div class="bell-wrap"><button class="icon-btn" id="h-bell">${ic("bell", 19)}</button>${state.notifCount > 0 ? `<span class="bell-badge">${state.notifCount}</span>` : ""}</div>
    <button class="icon-btn" id="h-theme">${ic(state.theme === "dark" ? "sun" : "moon", 19)}</button>
    <button class="icon-btn" id="h-menu">${ic("menu", 20)}</button>
  </div>`;
}
// LISTA DE ABAS: para adicionar uma aba nova, acrescente um item aqui,
// crie o arquivo em client/views/ e registre no router (client/router.ts).
// Menu organizado por categorias (seções) para não ficar confuso.
const NAV_SECTIONS = [
  { title: "Principal", items: [
    { id: "dashboard", icon: "grid", label: "Dashboard" },
    { id: "problemas", icon: "list", label: "Problemas" },
    { id: "mapa", icon: "map", label: "Mapa" },
  ] },
  { title: "Comunidade", items: [
    { id: "comunidade", icon: "users", label: "Comunidade" },
    { id: "mensagens", icon: "send", label: "Mensagens" },
    { id: "casos", icon: "checkCircle", label: "Casos Resolvidos" },
  ] },
  { title: "Cidade", items: [
    { id: "bairros", icon: "home", label: "Bairros" },
    { id: "seguranca", icon: "shield", label: "Segurança" },
    { id: "transparencia", icon: "building", label: "Transparência" },
    { id: "estatisticas", icon: "bars", label: "Estatísticas" },
    { id: "rankings", icon: "trophy", label: "Rankings" },
  ] },
  { title: "Conta", items: [
    { id: "perfil", icon: "user", label: "Perfil" },
    { id: "suporte", icon: "life", label: "Ajuda & Suporte" },
  ] },
];
function navItem(n: { id: string; icon: string; label: string }) {
  return `<div class="nav-item ${state.view === n.id ? "active" : ""}" data-nav="${n.id}"><span class="nico">${ic(n.icon, 18)}</span> ${n.label}</div>`;
}
function drawer() {
  const roleLabel = state.user?.role === "admin" ? "Prefeitura" : state.user?.role === "secretaria" ? `Secretaria (${state.user?.setor})` : "Cidadão";
  return `<div class="drawer ${state.drawerOpen ? "open" : ""}" id="drawer">
    <div class="drawer-head"><span class="pin" style="color:#e74c3c">${ic("pin", 20)}</span> Alô Cidade</div>
    ${NAV_SECTIONS.map((s) => `<div class="nav-section">${s.title}</div>${s.items.map(navItem).join("")}`).join("")}
    ${isStaff() ? `<div class="nav-section">Prefeitura</div>
      <div class="nav-item ${state.view === "prefeitura" ? "active" : ""}" data-nav="prefeitura"><span class="nico">${ic("building", 18)}</span> Painel da Prefeitura</div>
      <div class="nav-item ${state.view === "moderacao" ? "active" : ""}" data-nav="moderacao"><span class="nico">${ic("ban", 18)}</span> Moderação</div>` : ""}
    <div class="drawer-foot">
      <div class="drawer-tools"><button class="icon-btn" id="d-bell">${ic("bell", 18)}</button><button class="icon-btn" id="d-theme">${ic(state.theme === "dark" ? "sun" : "moon", 18)}</button><button class="icon-btn" id="d-a11y" title="Acessibilidade">${ic("life", 18)}</button></div>
      <div class="cta-card"><b>Ajude sua cidade!</b><br/>Reporte problemas e acompanhe o progresso da sua comunidade.</div>
      ${state.user ? `<div class="nav-item" id="d-logout"><span class="nico">${ic("logout", 18)}</span> Sair · ${esc(state.user.username)} <span style="color:var(--text-dim);font-size:11px">(${roleLabel})</span></div>` : ""}
    </div></div>`;
}
export function bindShell() {
  const close = () => { state.drawerOpen = false; render(); };
  const m = document.getElementById("h-menu"); if (m) m.onclick = () => { state.drawerOpen = true; render(); };
  const lg = document.getElementById("h-logo"); if (lg) lg.onclick = () => { state.view = "dashboard"; state.drawerOpen = false; render(); };
  const ov = document.getElementById("overlay"); if (ov) ov.onclick = close;
  document.querySelectorAll("[data-nav]").forEach((el) => (el as HTMLElement).onclick = () => { state.view = (el as HTMLElement).dataset.nav!; state.drawerOpen = false; render(); });
  const themeFn = () => { state.theme = state.theme === "dark" ? "light" : "dark"; localStorage.setItem("alo_theme", state.theme); document.documentElement.setAttribute("data-theme", state.theme); render(); };
  ["h-theme", "d-theme"].forEach((id) => { const e = document.getElementById(id); if (e) e.onclick = themeFn; });
  ["h-bell", "d-bell"].forEach((id) => { const e = document.getElementById(id); if (e) e.onclick = () => { state.view = "notificacoes"; state.drawerOpen = false; render(); }; });
  const lo = document.getElementById("d-logout"); if (lo) lo.onclick = logout;
  const a11yBtn = document.getElementById("d-a11y"); if (a11yBtn) a11yBtn.onclick = () => { state.drawerOpen = false; render(); openA11y(); };
  enableDragScroll(document.getElementById("screen"));
}

// ============================================================
//  COMPONENTE: card de problema (usado em várias abas)
// ============================================================
export function problemCard(p: Problem) {
  return `<div class="card" data-pid="${p.id}">
    <div class="card-top">${catIcon(p.categoria)}<div style="flex:1">
      <div class="card-title">${esc(p.titulo)}</div><div class="card-subtitle">${esc(catInfo(p.categoria).nome)}</div></div></div>
    <div class="card-meta"><span>${ic("pin", 13)} ${esc(p.endereco)}${p.bairro ? " — " + esc(p.bairro) : ""}</span><span>${ic("clock", 13)} ${fmtDate(p.data_criacao)}</span></div>
    <div class="card-foot">${statusBadge(p.status)} ${prioBadge(p.prioridade)}<span class="spacer"></span><span class="confirm-count">${ic("thumb", 13)} ${p.contagem_confirmacoes}</span></div>
  </div>`;
}
export function bindCards() { document.querySelectorAll("[data-pid]").forEach((el) => (el as HTMLElement).onclick = () => openDetail(Number((el as HTMLElement).dataset.pid))); }

// ============================================================
//  HELPERS de formulário em tela cheia (reaproveitados por várias abas)
// ============================================================
export function fullScreen(title: string, build: (body: HTMLElement, close: () => void) => void) {
  const ov = document.createElement("div"); ov.className = "fullscreen";
  ov.innerHTML = `<div class="fs-header"><button class="icon-btn" id="fx">${ic("back", 20)}</button><div class="fs-title">${esc(title)}</div></div><div class="fs-body" id="fsb"></div>`;
  const close = () => ov.remove();
  ov.querySelector("#fx")!.addEventListener("click", close);
  const body = ov.querySelector("#fsb") as HTMLElement; enableDragScroll(body);
  $("#phone").appendChild(ov); build(body, close);
  return { body, close };
}
export function pickPhoto(onPick: (dataUrl: string) => void) {
  const i = document.createElement("input"); i.type = "file"; i.accept = "image/*";
  i.onchange = () => { const f = i.files?.[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => onPick(rd.result as string); rd.readAsDataURL(f); }; i.click();
}
export function bairroSelect(id: string, selected = "") {
  return `<select id="${id}"><option value="">Selecione o bairro…</option>${cfg.bairros.map((b) => `<option value="${esc(b.nome)}" ${b.nome === selected ? "selected" : ""}>${esc(b.nome)}</option>`).join("")}</select>`;
}
export function papelBadge(p?: string | null) {
  if (p === "adm") return `<span class="papel adm">${ic("shield", 11)} ADM</span>`;
  if (p === "exemplar") return `<span class="papel exemplar">${ic("star", 11)} Exemplar</span>`;
  return "";
}
export function miniAvatar(u: { username: string; foto_url?: string }) {
  return u.foto_url ? `<div class="mav"><img src="${u.foto_url}"/></div>` : `<div class="mav">${esc((u.username || "?")[0].toUpperCase())}</div>`;
}

// ============================================================
//  MODAL: detalhe do problema (+ painel da equipe) — usado por várias abas
// ============================================================
export async function openDetail(id: number, onClose?: () => void) {
  const r = await api<{ problem: Problem; updates: Update[] }>(`/problems/${id}`);
  const p = r.problem; const info = catInfo(p.categoria); let tab: "info" | "hist" = "info";
  const canManage = state.user && (state.user.role === "admin" || (state.user.role === "secretaria" && state.user.setor === p.categoria));
  const canDelete = state.user && (p.usuario_id === state.user.id || state.user.role === "admin");
  const sheet = document.createElement("div"); sheet.className = "sheet-overlay";
  const reload = async () => { const rr = await api<{ problem: Problem; updates: Update[] }>(`/problems/${id}`); Object.assign(p, rr.problem); r.updates = rr.updates; draw(); };
  const draw = () => {
    sheet.innerHTML = `<div class="sheet">
      <div class="sheet-head">${statusBadge(p.status)} ${prioBadge(p.prioridade)}<span style="flex:1"></span><button class="icon-btn" id="x">${ic("close", 18)}</button></div>
      <div class="sheet-body">
        <h2>${esc(p.titulo)}</h2>
        <div class="info-box"><div class="info-row">${catGlyph(p.categoria, 18)} <div><b>${info.nome}</b><br/><span>${esc(p.bairro)}</span></div></div></div>
        <div class="descr">${esc(p.descricao)}</div>
        ${p.foto_url ? `<img src="${p.foto_url}" class="detail-foto" />` : ""}
        ${p.latitude ? `<div class="leaflet-box" id="d-map" style="height:160px;margin-bottom:10px"></div>` : ""}
        <div class="tabs"><div class="tab ${tab === "info" ? "active" : ""}" data-tab="info">Informações</div><div class="tab ${tab === "hist" ? "active" : ""}" data-tab="hist">Histórico</div></div>
        ${tab === "info" ? `
          <div class="info-row">${ic("pin", 15)} ${esc(p.endereco)}</div>
          <div class="info-row">${ic("clock", 15)} ${fmtDateTime(p.data_criacao)}</div>
          <div class="info-row">${ic("mail", 15)} ${esc(p.email_relator)}</div>
        ` : `<div class="timeline">${r.updates.map((u) => `
          <div class="tl-item"><div class="tl-dot" style="background:${STATUS_COLOR[u.status_novo]}"></div>
          <div class="tl-date">${statusBadge(u.status_novo)} · ${fmtDateTime(u.data_hora)}</div>
          <div class="tl-desc">${esc(u.descricao_acao)}</div><div class="tl-sec">por ${esc(u.secretaria_responsavel)}</div></div>`).join("")}</div>`}
        ${canManage ? staffPanel(p) : ""}
        ${canDelete ? `<button class="btn btn-danger btn-block" id="del-problem" style="margin-top:12px">${ic("trash", 16)} Excluir denúncia</button>
          <div class="panel-sub" style="text-align:center;margin-top:4px">${p.usuario_id === state.user!.id ? "Você reportou isto — pode excluir caso tenha sido um engano." : "Exclusão pela prefeitura."}</div>` : ""}
      </div>
      <div class="sheet-foot">${confirmButton(p)}</div></div>`;
    enableDragScroll(sheet.querySelector(".sheet-body"));
    sheet.querySelector("#x")!.addEventListener("click", () => { sheet.remove(); onClose?.(); });
    sheet.querySelectorAll("[data-tab]").forEach((el) => (el as HTMLElement).onclick = () => { tab = (el as HTMLElement).dataset.tab as any; draw(); });
    if (p.latitude) { const el = sheet.querySelector("#d-map") as HTMLElement; makeMap(el, { center: { lat: p.latitude, lng: p.longitude! }, zoom: 15, restrict: false }).then((gm) => gm.addCatMarker(p, () => {})); }
    const cb = sheet.querySelector("#confirm-btn") as HTMLButtonElement | null;
    if (cb) cb.onclick = async () => { if (!state.user) { sheet.remove(); renderAuth("login"); return; } try { const res = await api<{ contagem_confirmacoes: number; confirmado_por_mim: boolean }>(`/problems/${p.id}/confirm`, { method: "POST" }); p.contagem_confirmacoes = res.contagem_confirmacoes; p.confirmado_por_mim = res.confirmado_por_mim; draw(); } catch (e: any) { toast(e.message); } };
    const del = sheet.querySelector("#del-problem") as HTMLButtonElement | null;
    if (del) del.onclick = async () => {
      if (!confirm("Tem certeza que deseja excluir esta denúncia? Esta ação não pode ser desfeita.")) return;
      try { await api(`/problems/${p.id}`, { method: "DELETE" }); toast("Denúncia excluída"); sheet.remove(); onClose ? onClose() : render(); } catch (e: any) { toast(e.message); }
    };
    const sb = sheet.querySelector("#staff-save") as HTMLButtonElement | null;
    if (sb) sb.onclick = async () => {
      const status_novo = (sheet.querySelector("#staff-status") as HTMLSelectElement).value;
      const descricao_acao = (sheet.querySelector("#staff-desc") as HTMLTextAreaElement).value.trim();
      const prioSel = sheet.querySelector("#staff-prio") as HTMLSelectElement | null;
      if (!descricao_acao) return toast("Descreva a ação oficial");
      try { await api(`/problems/${p.id}/updates`, { method: "POST", body: JSON.stringify({ status_novo, descricao_acao, prioridade: prioSel?.value }) }); toast("Atualização registrada"); await reload(); } catch (e: any) { toast(e.message); }
    };
  };
  sheet.addEventListener("click", (e) => { if (e.target === sheet) { sheet.remove(); onClose?.(); } });
  draw(); $("#phone").appendChild(sheet);
}
function staffPanel(p: Problem) {
  const isAdmin = state.user?.role === "admin";
  return `<div class="staff-panel"><div class="staff-title">${ic("building", 16)} Painel da Equipe ${isAdmin ? "(Prefeitura)" : "(" + esc(state.user!.setor!) + ")"}</div>
    <div class="field"><label>Novo status</label><select id="staff-status">${["reportado", "analise", "andamento", "resolvido"].map((s) => `<option value="${s}" ${p.status === s ? "selected" : ""}>${STATUS_LABEL[s]}</option>`).join("")}</select></div>
    ${isAdmin ? `<div class="field"><label>Reclassificar prioridade</label><select id="staff-prio">${["baixa", "media", "alta", "urgente"].map((x) => `<option value="${x}" ${p.prioridade === x ? "selected" : ""}>${PRIO_LABEL[x]}</option>`).join("")}</select></div>` : ""}
    <div class="field"><label>Descrição da ação oficial</label><textarea id="staff-desc" placeholder="Ex: Equipe técnica realizou vistoria no local."></textarea></div>
    <button class="btn btn-primary btn-block" id="staff-save">Registrar atualização</button></div>`;
}
function confirmButton(p: Problem) {
  if (state.user && p.usuario_id === state.user.id) return `<button class="btn btn-secondary btn-block" disabled>Você reportou este problema</button>`;
  return p.confirmado_por_mim
    ? `<button class="btn btn-secondary btn-block" id="confirm-btn">${ic("thumb", 16)} Confirmado (${p.contagem_confirmacoes})</button>`
    : `<button class="btn btn-primary btn-block" id="confirm-btn">${ic("thumb", 16)} Confirmar Problema (${p.contagem_confirmacoes})</button>`;
}

// ============================================================
//  MODAL: wizard de Reportar problema (3 etapas) — usado por várias abas
// ============================================================
export function openWizard() {
  if (!state.user) { renderAuth("login"); return; }
  let step = 1;
  const form: any = { categoria: "", titulo: "", descricao: "", bairro: "", endereco: "", prioridade: "media", latitude: null, longitude: null, foto_url: null };
  let miniMap: any = null;
  const sheet = document.createElement("div"); sheet.className = "sheet-overlay";
  const nextLabel = () => step === 1 ? `Próximo — Marcar no Mapa` : step === 2 ? `Próximo — Foto` : `Registrar Problema`;
  const draw = () => {
    sheet.innerHTML = `<div class="sheet">
      <div class="sheet-head"><h2 style="flex:1;margin:6px 0">Reportar Problema</h2><button class="icon-btn" id="x">${ic("close", 18)}</button></div>
      <div class="sheet-body"><div class="wizard-steps">${[1, 2, 3].map((s) => `<div class="wstep ${s <= step ? "done" : ""}"></div>`).join("")}</div>${stepContent()}</div>
      <div class="sheet-foot" style="display:flex;gap:10px">
        ${step > 1 ? `<button class="btn btn-secondary" id="prev" style="flex:1">Voltar</button>` : ""}
        <button class="btn btn-primary" id="next" style="flex:2">${nextLabel()}</button></div></div>`;
    enableDragScroll(sheet.querySelector(".sheet-body"));
    bindStep();
  };
  const stepContent = () => {
    if (step === 1) return `
      <div class="field"><label>Categoria *</label></div>
      <div class="cat-grid">${Object.entries(CAT).map(([k, c]) => `<div class="cat-opt ${form.categoria === k ? "sel" : ""}" data-cat="${k}"><span style="color:${c.color}">${ic(c.ic, 18)}</span> ${c.nome}</div>`).join("")}</div>
      <div class="field"><label>Título *</label><input id="w-titulo" value="${esc(form.titulo)}" placeholder="Ex: Buraco enorme na Rua das Flores" /></div>
      <div class="field"><label>Descrição *</label><textarea id="w-desc" placeholder="Descreva o problema com mais detalhes…">${esc(form.descricao)}</textarea></div>
      <div class="row2"><div class="field"><label>Bairro *</label><input id="w-bairro" value="${esc(form.bairro)}" placeholder="Nome do bairro" /></div>
      <div class="field"><label>Prioridade</label><select id="w-prio">${["baixa", "media", "alta", "urgente"].map((p) => `<option value="${p}" ${form.prioridade === p ? "selected" : ""}>${PRIO_LABEL[p]}</option>`).join("")}</select></div></div>
      <div class="field"><label>Endereço *</label><input id="w-end" value="${esc(form.endereco)}" placeholder="Rua, número, referência…" /></div>`;
    if (step === 2) return `<div class="field"><label>Marcar no Mapa</label><div class="panel-sub" style="margin-bottom:8px">Clique no mapa para marcar a localização do problema.</div></div>
      <button class="btn btn-secondary btn-block" id="w-gps" style="margin-bottom:10px">${ic("locate", 16)} Usar minha localização</button>
      <div id="w-map" class="leaflet-box"></div>
      <div class="panel-sub" id="w-coord" style="margin-top:8px">${form.latitude ? `Local: ${form.latitude.toFixed(4)}, ${form.longitude.toFixed(4)}` : "Nenhum local marcado ainda."}</div>`;
    return `<div class="field"><label>Foto do Problema</label></div>
      <label class="photo-drop" id="w-drop">${form.foto_url ? `<img src="${form.foto_url}" />` : `<div>${ic("camera", 30)}</div><div>Clique para tirar foto ou enviar</div>`}</label>
      <input type="file" id="w-file" accept="image/png,image/jpeg,image/webp" hidden />
      <div class="panel-sub" style="margin-top:10px;text-align:center">A foto é opcional, mas ajuda muito na resolução!</div>`;
  };
  const bindStep = () => {
    sheet.querySelector("#x")!.addEventListener("click", () => { miniMap?.destroy(); sheet.remove(); });
    const prev = sheet.querySelector("#prev") as HTMLElement | null;
    if (prev) prev.onclick = () => { saveStep(); miniMap?.destroy(); miniMap = null; step--; draw(); };
    (sheet.querySelector("#next") as HTMLElement).onclick = async () => {
      saveStep();
      if (step === 1 && !validateStep1()) return;
      if (step < 3) { miniMap?.destroy(); miniMap = null; step++; draw(); } else await submit();
    };
    if (step === 1) sheet.querySelectorAll("[data-cat]").forEach((el) => (el as HTMLElement).onclick = () => { saveStep(); form.categoria = (el as HTMLElement).dataset.cat!; draw(); });
    if (step === 2) {
      const el = sheet.querySelector("#w-map") as HTMLElement;
      makeMap(el, { center: { lat: form.latitude ?? cfg.center.lat, lng: form.longitude ?? cfg.center.lng }, zoom: 14 }).then((gm) => {
        miniMap = gm;
        const setPt = (lat: number, lng: number) => { form.latitude = lat; form.longitude = lng; gm.clear(); gm.addMarker(lat, lng, "#f5a623"); const cc = sheet.querySelector("#w-coord") as HTMLElement; if (cc) cc.textContent = `Local: ${lat.toFixed(4)}, ${lng.toFixed(4)}`; };
        if (form.latitude) gm.addMarker(form.latitude, form.longitude, "#f5a623");
        gm.onClick(setPt);
        const gps = sheet.querySelector("#w-gps") as HTMLElement; if (gps) gps.onclick = () => navigator.geolocation?.getCurrentPosition((pos) => { setPt(pos.coords.latitude, pos.coords.longitude); gm.setView(pos.coords.latitude, pos.coords.longitude, 16); }, () => toast("Não foi possível obter sua localização"));
      });
    }
    if (step === 3) { const file = sheet.querySelector("#w-file") as HTMLInputElement; (sheet.querySelector("#w-drop") as HTMLElement).onclick = () => file.click(); file.onchange = () => { const f = file.files?.[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { form.foto_url = rd.result as string; draw(); }; rd.readAsDataURL(f); }; }
  };
  const saveStep = (): boolean => {
    if (step === 1) {
      const g = (id: string) => { const el = sheet.querySelector("#" + id) as HTMLInputElement; return el ? el.value.trim() : ""; };
      form.titulo = g("w-titulo"); form.descricao = g("w-desc"); form.bairro = g("w-bairro"); form.endereco = g("w-end");
      const ps = sheet.querySelector("#w-prio") as HTMLSelectElement | null; if (ps) form.prioridade = ps.value;
    }
    return true;
  };
  const validateStep1 = () => { if (!form.categoria) { toast("Selecione uma categoria"); return false; } if (!form.titulo || !form.descricao || !form.bairro || !form.endereco) { toast("Preencha os campos obrigatórios"); return false; } return true; };
  const submit = async () => { try { await api("/problems", { method: "POST", body: JSON.stringify(form) }); miniMap?.destroy(); sheet.remove(); toast("✅ Problema registrado!"); render(); } catch (e: any) { toast(e.message); } };
  draw();
  sheet.addEventListener("click", (e) => { if (e.target === sheet) { miniMap?.destroy(); sheet.remove(); } });
  $("#phone").appendChild(sheet);
}

// ============================================================
//  MODAL: formulário de Residência (base da Comunidade)
// ============================================================
export function openResidencia(after?: () => void) {
  if (!state.user) { renderAuth("login"); return; }
  const u = state.user; let lat = u.residencia_lat ?? null, lng = u.residencia_lng ?? null;
  fullScreen("Minha Residência", (body) => {
    body.innerHTML = `
      <div class="info-box" style="margin-top:0">${ic("home", 16)} Informe onde você mora em <b>Volta Redonda</b>. Isso libera os grupos do seu bairro na Comunidade (após 2 semanas, por segurança).</div>
      <div class="fs-field"><div class="fs-cap">BAIRRO</div>${bairroSelect("res-bairro", u.bairro_residencia || "")}</div>
      <div class="fs-field"><div class="fs-cap">ENDEREÇO (opcional)</div><input id="res-end" value="${esc(u.endereco_residencia || "")}" placeholder="Rua, número…" /></div>
      <div class="fs-cap">LOCALIZAÇÃO NO MAPA (opcional)</div>
      <div id="res-map" class="leaflet-box" style="height:200px;margin-bottom:8px"></div>
      <div class="panel-sub" id="res-coord">${lat ? `Marcado: ${lat.toFixed(4)}, ${lng!.toFixed(4)}` : "Toque no mapa para marcar."}</div>
      <button class="btn btn-primary btn-block" id="res-save" style="margin-top:14px">Salvar Residência</button>`;
    makeMap(body.querySelector("#res-map") as HTMLElement, { center: lat ? { lat, lng: lng! } : cfg.center, zoom: lat ? 15 : 13 }).then((gm) => {
      if (lat) gm.addMarker(lat, lng!, "#f5a623");
      gm.onClick((a, b) => { lat = a; lng = b; gm.clear(); gm.addMarker(a, b, "#f5a623"); (body.querySelector("#res-coord") as HTMLElement).textContent = `Marcado: ${a.toFixed(4)}, ${b.toFixed(4)}`; });
    });
    body.querySelector("#res-save")!.addEventListener("click", async () => {
      const bairro = (body.querySelector("#res-bairro") as HTMLSelectElement).value;
      if (!bairro) return toast("Selecione o bairro");
      try {
        const r = await api<{ token: string; user: User }>("/auth/residencia", { method: "PUT", body: JSON.stringify({ bairro, endereco: (body.querySelector("#res-end") as HTMLInputElement).value.trim(), latitude: lat, longitude: lng }) });
        setToken(r.token, r.user); toast("Residência salva!"); (body.closest(".fullscreen") as HTMLElement).remove(); after ? after() : render();
      } catch (e: any) { toast(e.message); }
    });
  });
}
