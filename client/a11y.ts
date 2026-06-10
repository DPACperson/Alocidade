// ============================================================
//  a11y.ts — ACESSIBILIDADE
//  Guarda as preferências no localStorage e aplica como data-attributes
//  no <html> (o CSS em styles.css reage a eles). Inclui um painel.
// ============================================================
import { fullScreen, ic, toast } from "./core";

type A11y = { font: "normal" | "grande" | "enorme"; contrast: "off" | "on"; motion: "normal" | "reduzido"; focus: "off" | "on"; scrollbar: "on" | "off" };

const KEY = "alo_a11y";
const DEFAULTS: A11y = { font: "normal", contrast: "off", motion: "normal", focus: "off", scrollbar: "on" };

export function getA11y(): A11y {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { ...DEFAULTS }; }
}

// Aplica as preferências no documento. Chamado no boot e ao salvar.
export function applyA11y() {
  const a = getA11y();
  const h = document.documentElement;
  h.setAttribute("data-a11y-font", a.font);
  h.setAttribute("data-a11y-contrast", a.contrast);
  h.setAttribute("data-a11y-motion", a.motion);
  h.setAttribute("data-a11y-focus", a.focus);
  h.setAttribute("data-a11y-scrollbar", a.scrollbar);
}

function save(patch: Partial<A11y>) {
  const a = { ...getA11y(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(a));
  applyA11y();
}

// Painel de acessibilidade (tela cheia)
export function openA11y() {
  fullScreen("Acessibilidade", (body) => {
    const draw = () => {
      const a = getA11y();
      body.innerHTML = `
        <div class="info-box" style="text-align:left">${ic("life", 16)} Ajuste o app para a sua necessidade. As escolhas ficam salvas no aparelho.</div>

        <div class="a11y-group">
          <div class="fs-cap">TAMANHO DO CONTEÚDO</div>
          <div class="a11y-opts">
            ${[["normal", "A"], ["grande", "A+"], ["enorme", "A++"]].map(([v, l]) =>
              `<button class="a11y-opt ${a.font === v ? "active" : ""}" data-font="${v}">${l}</button>`).join("")}
          </div>
        </div>

        <div class="a11y-group">
          <div class="fs-cap">PREFERÊNCIAS</div>
          <div class="a11y-toggle" data-toggle="contrast">
            <div><div class="at-label">Alto contraste</div><div class="at-desc">Cores mais fortes e bordas marcadas</div></div>
            <div class="a11y-switch ${a.contrast === "on" ? "on" : ""}"></div>
          </div>
          <div class="a11y-toggle" data-toggle="motion">
            <div><div class="at-label">Reduzir animações</div><div class="at-desc">Menos movimento na tela</div></div>
            <div class="a11y-switch ${a.motion === "reduzido" ? "on" : ""}"></div>
          </div>
          <div class="a11y-toggle" data-toggle="focus">
            <div><div class="at-label">Destacar foco</div><div class="at-desc">Contorno visível ao navegar por teclado</div></div>
            <div class="a11y-switch ${a.focus === "on" ? "on" : ""}"></div>
          </div>
          <div class="a11y-toggle" data-toggle="scrollbar">
            <div><div class="at-label">Barra de rolagem</div><div class="at-desc">Barrinha lateral para clicar e arrastar</div></div>
            <div class="a11y-switch ${a.scrollbar === "on" ? "on" : ""}"></div>
          </div>
        </div>`;

      body.querySelectorAll<HTMLElement>("[data-font]").forEach((b) => b.onclick = () => { save({ font: b.dataset.font as A11y["font"] }); draw(); });
      body.querySelectorAll<HTMLElement>("[data-toggle]").forEach((row) => row.onclick = () => {
        const k = row.dataset.toggle!;
        const a2 = getA11y();
        if (k === "contrast") save({ contrast: a2.contrast === "on" ? "off" : "on" });
        else if (k === "motion") save({ motion: a2.motion === "reduzido" ? "normal" : "reduzido" });
        else if (k === "focus") save({ focus: a2.focus === "on" ? "off" : "on" });
        else if (k === "scrollbar") save({ scrollbar: a2.scrollbar === "on" ? "off" : "on" });
        toast("Preferência salva");
        draw();
      });
    };
    draw();
  });
}
