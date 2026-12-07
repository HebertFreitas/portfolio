import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createWheelRenderer } from "../lib/wheelRenderer";
import {
  prefersReducedMotion,
  steppedProgress,
  useEasedValue,
  useScrollTrack,
} from "../lib/scrollTrack";

const HOLD = 0.4;
const pad = (n) => String(n).padStart(2, "0");

// O enfeite que fica junto do número, no meio do cartão.
function Detail({ kind, labels }) {
  switch (kind) {
    case "regua":
      return (
        <span className="rc-regua">
          <span className="rc-regua-linha">
            <i className="rc-regua-ponto rc-regua-ponto--inicio" />
            <i className="rc-regua-ponto rc-regua-ponto--fim" />
          </span>
          <span className="rc-regua-rotulos">
            <span>{labels?.[0]}</span>
            <span>{labels?.[1]}</span>
          </span>
        </span>
      );
    case "mira":
      return (
        <svg
          className="rc-arte rc-arte--mira"
          viewBox="0 0 200 200"
          aria-hidden="true"
        >
          <path d="M100 0v200M0 100h200" />
        </svg>
      );
    case "onda":
      return (
        <svg
          className="rc-arte rc-arte--onda"
          viewBox="0 0 240 120"
          aria-hidden="true"
        >
          <path d="M0 60c20-40 40-40 60 0s40 40 60 0 40-40 60 0 40 40 60 0" />
          <path
            d="M0 75c20-40 40-40 60 0s40 40 60 0 40-40 60 0 40 40 60 0"
            opacity=".45"
          />
        </svg>
      );
    case "anel":
      return (
        <svg
          className="rc-arte rc-arte--anel"
          viewBox="0 0 200 200"
          aria-hidden="true"
        >
          <circle cx="100" cy="100" r="92" />
          <circle cx="100" cy="100" r="70" opacity=".4" />
          <circle cx="170" cy="40" r="5" className="rc-cheio" />
        </svg>
      );
    case "alvo":
      return (
        <svg
          className="rc-arte rc-arte--alvo"
          viewBox="0 0 200 200"
          aria-hidden="true"
        >
          <path d="M20 30c90 0 150 30 150 70s-60 70-150 70" />
          <path d="M20 50c70 0 120 22 120 50s-50 50-120 50" opacity=".7" />
          <path d="M20 70c50 0 90 14 90 30s-40 30-90 30" opacity=".45" />
          <circle cx="132" cy="44" r="6" className="rc-cheio" />
        </svg>
      );
    default:
      return (
        <svg
          className="rc-arte rc-arte--grade"
          viewBox="0 0 200 200"
          aria-hidden="true"
        >
          {Array.from({ length: 25 }, (_, i) => (
            <circle
              key={i}
              cx={20 + (i % 5) * 40}
              cy={20 + Math.floor(i / 5) * 40}
              r="2.2"
              className="rc-cheio"
            />
          ))}
        </svg>
      );
  }
}

// Distância (em cartões) entre o cartão k e a posição atual, dando a volta:
// com 6 cartões, o último fica à esquerda do primeiro.
function offset(k, pos, count) {
  let d = (k - pos) % count;
  if (d > count / 2) d -= count;
  if (d < -count / 2) d += count;
  return d;
}

export function ServicesWheel({ services }) {
  const count = services.length;
  const [pinned] = useState(
    () => !prefersReducedMotion() && CSS.supports("position", "sticky"),
  );
  const [active, setActive] = useState(0);
  const [glFailed, setGlFailed] = useState(false);

  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const trackRef = useRef(null);
  const pinRef = useRef(null);
  const stageRef = useRef(null);
  const cardsRef = useRef([]);
  const size = useRef({ w: 300 });
  const activeRef = useRef(0);

  const draw = (pos) => {
    // o marcador acompanha o cartão que está na frente de verdade, não o alvo
    const shown = ((Math.round(pos) % count) + count) % count;
    if (shown !== activeRef.current) {
      activeRef.current = shown;
      setActive(shown);
    }
    if (rendererRef.current) {
      rendererRef.current.render(pos);
      return;
    }
    const { w } = size.current;
    cardsRef.current.forEach((card, k) => {
      if (!card) return;
      const d = offset(k, pos, count);
      const a = Math.abs(d);
      const near = Math.min(a, 1);
      const far = Math.max(a - 1, 0);
      // o cartão da frente fica de frente; os vizinhos vão pras bordas com a
      // borda de fora vindo na direção de quem olha (o "côncavo" da roda)
      const x = Math.sign(d) * (near * 1.42 + far * 0.5) * w;
      const z = -(near * 0.95 + far * 0.6) * w;
      const angle = -Math.max(-1.6, Math.min(1.6, d)) * 38;
      const opacity = a <= 1.25 ? 1 : Math.max(0, 1 - (a - 1.25) / 0.6);
      card.style.transform = `translate3d(${x}px, 0, ${z}px) rotateY(${angle}deg)`;
      card.style.opacity = String(opacity);
      card.style.visibility = opacity > 0 ? "visible" : "hidden";
      card.style.zIndex = String(100 - Math.round(a * 10));
      card.style.setProperty("--sombra", (near * 0.2).toFixed(3));
      card.style.setProperty("--ab", Math.min(1, a).toFixed(3));
    });
  };
  const eased = useEasedValue(draw, 7);

  const follow = (pos) => {
    eased.set(pos, { immediate: !pinned });
  };

  const track = useScrollTrack({
    trackRef,
    pinRef,
    enabled: pinned,
    onProgress: (p) => follow(steppedProgress(p, count, HOLD)),
  });

  const goTo = (index) => {
    const i = Math.max(0, Math.min(count - 1, index));
    if (pinned) track.current.scrollTo(i / (count - 1));
    else follow(i);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;
    let renderer = null;
    try {
      renderer = createWheelRenderer(canvas, services, {
        font: getComputedStyle(document.body).fontFamily,
      });
    } catch (error) {
      console.warn("roda de serviços:", error);
    }
    if (!renderer) {
      setGlFailed(true);
      return undefined;
    }
    rendererRef.current = renderer;
    renderer.resize();
    eased.redraw();
    const observer = new ResizeObserver(() => renderer.resize());
    observer.observe(stage);
    let alive = true;
    document.fonts?.ready.then(() => alive && renderer.refreshTextures());
    return () => {
      alive = false;
      observer.disconnect();
      renderer.destroy();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;
    const layout = () => {
      const h = stage.clientHeight;
      const w = stage.clientWidth;
      if (!h || !w) return;
      const cardH = Math.min(h * 0.74, (w * 0.56) / 0.8);
      const cardW = cardH * 0.8;
      size.current.w = cardW;
      stage.style.setProperty("--rc-w", `${cardW}px`);
      stage.style.setProperty("--rc-h", `${cardH}px`);
      stage.style.perspective = `${cardW * 2.4}px`;
      eased.redraw();
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(stage);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // clicar num cartão do lado leva até ele
  const onStageClick = (event) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const x = renderer.hitOffset(event.clientX);
    if (Math.abs(x) < 150) return;
    const step = x > 0 ? 1 : -1;
    goTo((activeRef.current + step + count) % count);
  };

  const onKeyDown = (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    goTo(activeRef.current + (event.key === "ArrowRight" ? 1 : -1));
  };

  return (
    <div
      className={`trilho ${pinned ? "trilho--preso" : ""}`}
      ref={trackRef}
      style={{ "--passos": count - 1 }}
    >
      <div className="trilho-preso" ref={pinRef}>
        <div className="trilho-miolo">
          <div
            className="roda"
            ref={stageRef}
            tabIndex={0}
            role="group"
            aria-roledescription="carrossel"
            aria-label={
              pinned
                ? "Serviços. Role a página ou use as setas pra trocar."
                : "Serviços. Use as setas pra trocar."
            }
            onKeyDown={onKeyDown}
            onClick={onStageClick}
          >
            <canvas
              className="roda-tela"
              ref={canvasRef}
              aria-hidden="true"
              hidden={glFailed}
            />
            {glFailed && (
              <>
                <span className="roda-luz roda-luz--topo" aria-hidden="true" />
                <span className="roda-luz roda-luz--base" aria-hidden="true" />
                <div className="roda-anel">
                  {services.map((service, k) => {
                    const [base, mid, light] = service.palette;
                    return (
                      <div
                        key={service.title}
                        className={`roda-cartao ${k === active ? "frente" : ""}`}
                        ref={(el) => {
                          cardsRef.current[k] = el;
                        }}
                        style={{
                          "--c-base": base,
                          "--c-meio": mid,
                          "--c-luz": light,
                        }}
                        onClick={() => k !== activeRef.current && goTo(k)}
                        aria-hidden="true"
                      >
                        <strong className="rc-titulo">
                          {service.card[0]}
                          <br />
                          {service.card[1]}
                        </strong>
                        <span
                          className={`rc-centro rc-centro--${service.detail}`}
                        >
                          <span className="rc-num">{pad(k + 1)}</span>
                          <Detail
                            kind={service.detail}
                            labels={service.labels}
                          />
                        </span>
                        <span className="rc-pe">{service.footer}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div className="envelope">
            <div className="servicos-legenda">
              <div
                className="roda-nav"
                role="group"
                aria-label="Escolher serviço"
              >
                {services.map((service, k) => (
                  <button
                    key={service.title}
                    type="button"
                    className="roda-marca"
                    aria-label={service.title}
                    aria-pressed={k === active}
                    onClick={() => goTo(k)}
                  >
                    {pad(k + 1)}
                  </button>
                ))}
              </div>
              <ol className="lista-servicos">
                {services.map((service, k) => (
                  <li
                    className={`servico ${k === active ? "ativo" : ""}`}
                    key={service.title}
                  >
                    <h3 className="servico-titulo">{service.title}</h3>
                    <p className="servico-texto">{service.description}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
