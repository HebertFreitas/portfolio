import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const isDesktop = () => window.matchMedia("(min-width: 861px)").matches;

// Opens a project's live site in an iframe, inside a browser window
// (or a phone frame), without leaving the portfolio.
export function SitePreviewModal({ project, number, onClose }) {
  const open = Boolean(project);
  const [shown, setShown] = useState(null);
  const [page, setPage] = useState(0);
  const [device, setDevice] = useState("computador");
  const [ready, setReady] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const closeRef = useRef(null);
  const returnFocus = useRef(null);
  const closeHandler = useRef(onClose);

  useEffect(() => {
    closeHandler.current = onClose;
  });

  // Keep the last project around while the fade-out plays.
  if (project && project !== shown) {
    setShown(project);
    setPage(0);
    setReady(false);
    setDevice(isDesktop() ? "computador" : "celular");
  }

  useEffect(() => {
    if (!open) return undefined;
    returnFocus.current = document.activeElement;
    const root = document.documentElement;
    const main = document.querySelector("main");
    const header = document.querySelector(".cabeca");
    root.classList.add("vitrine-aberta");
    main?.setAttribute("inert", "");
    header?.setAttribute("inert", "");
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape") closeHandler.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.classList.remove("vitrine-aberta");
      main?.removeAttribute("inert");
      header?.removeAttribute("inert");
      returnFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  // If the site never fires load (blocked or slow), stop showing the loader.
  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => setReady(true), 12000);
    return () => clearTimeout(timer);
  }, [open, page, reloadKey]);

  const current = shown?.pages?.[page] ?? (shown ? { label: "Site", url: shown.demo } : null);
  const url = current?.url ?? "";
  const pretty = url.replace(/^https?:\/\//, "").replace(/\/$/, "");

  return createPortal(
    <div
      className={`vitrine-modal ${open ? "aberta" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="vm-nome"
      inert={!open ? true : undefined}
    >
      <div className="vm-fundo" onClick={onClose} />

      <div className="vm-topo">
        <div className="vm-id">
          <span className="vm-n rotulo">{number}</span>
          <span className="vm-nome" id="vm-nome">
            {shown?.title}
          </span>
        </div>
        <div className="vm-acoes">
          {shown?.pages?.length > 1 && (
            <div className="vm-troca vm-abas" role="group" aria-label="Página">
              {shown.pages.map((p, i) => (
                <button
                  key={p.url}
                  type="button"
                  aria-pressed={i === page}
                  onClick={() => {
                    setPage(i);
                    setReady(false);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <div className="vm-troca vm-aparelhos" role="group" aria-label="Aparelho">
            {["computador", "celular"].map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
              >
                {d}
              </button>
            ))}
          </div>
          <a className="vm-externo rotulo link-fio" href={url} target="_blank" rel="noreferrer">
            Abrir em nova aba ↗
          </a>
          <button
            className="vm-fechar"
            type="button"
            aria-label="Fechar prévia"
            onClick={onClose}
            ref={closeRef}
          >
            <i />
            <i />
          </button>
        </div>
      </div>

      <div className="vm-palco">
        <div className="vm-janela" data-aparelho={device}>
          <div className="janela-barra">
            <span className="janela-pontos" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="janela-url">{pretty}</span>
            <button
              className="vm-denovo"
              type="button"
              aria-label="Recarregar"
              onClick={() => {
                setReady(false);
                setReloadKey((k) => k + 1);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
              </svg>
            </button>
          </div>
          <div className={`vm-tela ${ready ? "pronta" : ""}`}>
            <p className="vm-espera rotulo">
              <i />
              Carregando o site
            </p>
            {open && (
              <iframe
                key={`${url}-${reloadKey}`}
                className="vm-quadro"
                title={`${shown?.title}: site ao vivo`}
                src={url}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                onLoad={() => setReady(true)}
              />
            )}
          </div>
        </div>
      </div>

      <p className="vm-dica">
        Role o site <i>de verdade</i>
        <span> · Esc pra fechar</span>
      </p>
    </div>,
    document.body,
  );
}
