import { useLayoutEffect, useRef, useState } from "react";
import {
  clamp01,
  prefersReducedMotion,
  steppedProgress,
  useEasedValue,
  useScrollTrack,
} from "../lib/scrollTrack";
import { SitePreviewModal } from "./SitePreviewModal";

const RATIO = 1.78;
const DEPTH = 5;
const HOLD = 0.34;

// --- the deck math ------------------------------------------------------
// A card that has "passed" (pos > k) tips backwards onto the floor around its
// bottom edge. The ones still waiting line up behind the front card, each a
// little further back.
function fallAngle(r) {
  const t = clamp01(r);
  const split = 0.78;
  if (t <= split) {
    const e = t / split;
    return -90 * e * e * e;
  }
  const b = (t - split) / (1 - split);
  return -90 + 6 * Math.sin(Math.PI * b) * (1 - b);
}

function settled(pos) {
  const base = Math.floor(pos);
  const n = clamp01((pos - base - 0.28) / 0.6);
  return base + n * n * (3 - 2 * n);
}

function cardState(k, pos) {
  const r = pos - k;
  const lift = (k - Math.floor(pos) + 3) * 0.6;
  if (r >= 1) return { angle: -90, z: 0, lift, opacity: r < 3 ? 1 : 0, behind: 0, floor: true };
  if (r > 0) return { angle: fallAngle(r), z: 0, lift, opacity: 1, behind: 0, floor: false };
  const behind = Math.max(k - settled(pos), 0);
  return { angle: 0, z: -behind, lift: 0, opacity: clamp01(DEPTH + 1 - behind), behind, floor: false };
}

function PortfolioCover() {
  return (
    <div className="portfolio-preview">
      <span className="rotulo">HEBERT FREITAS · FULL STACK</span>
      <strong>
        Ideias que viram
        <br />
        <em>experiências.</em>
      </strong>
      <img src="/uploads/hebert-portrait-gray.png" alt="" loading="lazy" />
      <span className="preview-foot">REACT / FLUTTER / .NET</span>
    </div>
  );
}

const pad = (n) => String(n).padStart(2, "0");

export function WorksShowcase({ projects }) {
  const count = projects.length;
  const [pinned] = useState(() => !prefersReducedMotion() && CSS.supports("position", "sticky"));
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState(null);

  const trackRef = useRef(null);
  const pinRef = useRef(null);
  const deckRef = useRef(null);
  const sceneRef = useRef(null);
  const cardsRef = useRef([]);
  const geometry = useRef({ zStep: 44 });
  const activeRef = useRef(0);

  const draw = (pos) => {
    const { zStep } = geometry.current;
    cardsRef.current.forEach((card, k) => {
      if (!card) return;
      const s = cardState(k, pos);
      card.style.transform = `translate3d(0, ${-s.lift}px, ${s.z * zStep}px) rotateX(${s.angle}deg)`;
      card.style.opacity = String(s.opacity);
      card.style.visibility = s.opacity > 0 ? "visible" : "hidden";
      const shade = s.floor ? 0.34 : Math.min(0.62, s.behind * 0.13) + (-s.angle / 90) * 0.34;
      card.style.setProperty("--sombra", shade.toFixed(3));
    });
  };
  const eased = useEasedValue(draw);

  const follow = (pos, opts) => {
    const target = Math.max(0, Math.min(count - 1, pos));
    const index = Math.round(target);
    if (index !== activeRef.current) {
      activeRef.current = index;
      setActive(index);
    }
    eased.set(target, { immediate: !pinned || opts?.immediate });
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

  // Size the deck to its box: card height, top, perspective.
  useLayoutEffect(() => {
    const deck = deckRef.current;
    const scene = sceneRef.current;
    if (!deck || !scene) return undefined;
    const layout = () => {
      const w = deck.clientWidth;
      const h = deck.clientHeight;
      if (!w || !h) return;
      const factor = w < 420 ? 0.8 : w < 700 ? 0.9 : 0.94;
      const cardH = Math.max(60, Math.min((w * factor) / RATIO, h * 0.6, 640));
      const cardW = cardH * RATIO;
      const top = h / 2 - 0.62 * cardH;
      geometry.current.zStep = 0.24 * cardH;
      scene.style.perspective = `${6 * cardH}px`;
      scene.style.perspectiveOrigin = `50% ${top - 1.66 * cardH}px`;
      deck.style.setProperty("--b-w", `${cardW}px`);
      deck.style.setProperty("--b-h", `${cardH}px`);
      deck.style.setProperty("--b-topo", `${top}px`);
      eased.redraw();
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(deck);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onCardClick = (k) => {
    if (k === activeRef.current) setPreview(k);
    else goTo(k);
  };

  const total = pad(count);

  return (
    <>
      <div
        className={`trilho ${pinned ? "trilho--preso" : ""}`}
        ref={trackRef}
        style={{ "--passos": count - 1 }}
      >
        <div className="trilho-preso" ref={pinRef}>
          <div className="trilho-miolo">
            <div className="envelope">
              <div className="vitrine">
                <button
                  className="ver"
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setPreview(active)}
                >
                  <span className="ver-dedo" aria-hidden="true">
                    <i />
                  </span>
                  <span className="ver-texto">
                    <span className="ver-toque">Toque pra ver</span>
                    <span className="ver-clique">Clique pra ver</span>
                    <span className="ver-sub rotulo">o site ao vivo</span>
                  </span>
                  <svg className="ver-seta" viewBox="0 0 180 80" aria-hidden="true">
                    <path pathLength="1" d="M6 30C40 70 88 74 96 46 102 24 74 18 70 38 66 62 118 66 172 34" />
                    <path pathLength="1" d="M150 30l23 3-13 20" />
                  </svg>
                </button>

                <div className="baralho" ref={deckRef} aria-hidden="true">
                  <div className="baralho-cena" ref={sceneRef}>
                    {projects.map((project, k) => (
                      <div
                        key={project.id}
                        className={`baralho-carta ${k === active ? "frente" : ""}`}
                        ref={(el) => {
                          cardsRef.current[k] = el;
                        }}
                        onClick={() => onCardClick(k)}
                      >
                        {project.image ? (
                          <img src={project.image} alt="" draggable={false} decoding="async" />
                        ) : (
                          <PortfolioCover />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="obras">
                  {projects.map((project, k) => (
                    <article className={`obra ${k === active ? "ativa" : ""}`} key={project.id}>
                      <button
                        className="obra-abrir"
                        type="button"
                        aria-haspopup="dialog"
                        tabIndex={k === active ? 0 : -1}
                        onClick={() => setPreview(k)}
                      >
                        <span className="obra-n rotulo">
                          <i>{pad(k + 1)}</i> / {total}
                        </span>
                        <span className="obra-nome">{project.title}</span>
                        <span className="obra-oque">{project.description}</span>
                        <span className="obra-tags">
                          <span className="caso-tag rotulo">{project.type}</span>
                          <span className="caso-tag rotulo">{project.category}</span>
                          {project.stack.slice(0, 2).map((tag) => (
                            <span className="caso-tag caso-tag--acento rotulo" key={tag}>
                              {tag}
                            </span>
                          ))}
                        </span>
                      </button>
                    </article>
                  ))}
                  {!pinned && (
                    <div className="obras-passos">
                      <button
                        type="button"
                        className="obras-passo"
                        aria-label="Trabalho anterior"
                        disabled={active === 0}
                        onClick={() => goTo(active - 1)}
                      >
                        <Arrow />
                      </button>
                      <button
                        type="button"
                        className="obras-passo"
                        aria-label="Próximo trabalho"
                        disabled={active === count - 1}
                        onClick={() => goTo(active + 1)}
                      >
                        <Arrow />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <SitePreviewModal
        project={preview === null ? null : projects[preview]}
        number={preview === null ? "" : pad(preview + 1)}
        onClose={() => setPreview(null)}
      />
    </>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="seta">
      <path d="M5 12h13M12 5l7 7-7 7" />
    </svg>
  );
}
