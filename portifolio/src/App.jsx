import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { FaGithub, FaLinkedin } from "react-icons/fa";
import { FiArrowRight, FiDownload } from "react-icons/fi";
import { projectsData } from "./data/projectsData";
import { servicesData } from "./data/servicesData";
import { RESUME_URL, RESUME_FILENAME } from "./data/siteLinks";
import { Opening } from "./components/Opening";
import { WorksShowcase } from "./components/WorksShowcase";
import { ServicesWheel } from "./components/ServicesWheel";
import { usePortfolioEffects } from "./lib/usePortfolioEffects";

const whatsapp = "https://wa.me/5531991059695";
const linkedin = "https://www.linkedin.com/in/hebert-freitas-775093175/";
const github = "https://github.com/HebertFreitas";
// primeiro trabalho na área foi em 2021
const yearsCoding = new Date().getFullYear() - 2021;

function Reveal({ children, className = "", as = "div", delay = 0 }) {
  const reduced = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={`revelar ${className}`}
      initial={reduced ? false : { opacity: 0, y: 35 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: reduced ? 0 : 0.95,
        ease: [0.16, 1, 0.3, 1],
        delay,
      }}
    >
      {children}
    </Tag>
  );
}
function Title({ children, className = "" }) {
  const reduced = useReducedMotion();
  return (
    <motion.h2
      className={`display ${className}`}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.2 }}
      transition={{ staggerChildren: 0.045 }}
    >
      {children.map((part, i) => (
        <span key={i} className="title-part">
          {part.text.split(" ").map((word, j) => (
            <span className={`pal ${part.em ? "em" : ""}`} key={j}>
              <motion.i
                variants={{
                  hidden: { y: reduced ? 0 : "110%" },
                  visible: { y: 0 },
                }}
                transition={{
                  duration: reduced ? 0 : 1.1,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {word}
              </motion.i>{" "}
            </span>
          ))}{" "}
        </span>
      ))}
    </motion.h2>
  );
}
function Brand() {
  return (
    <a
      className="marca"
      href="#inicio"
      aria-label="Hebert Freitas, ir ao início"
    >
      <span className="hf-mark" aria-hidden="true">
        HF
        <span />
      </span>
      <span className="marca-nome">
        Hebert<span className="marca-dev">Freitas</span>
      </span>
    </a>
  );
}
export default function App() {
  const [entered, setEntered] = useState(() => Boolean(window.location.hash));
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("inicio");
  const portrait = useRef(null);
  const origin = useRef(null);
  const destination = useRef(null);
  usePortfolioEffects({ entered, portrait, origin, destination, setActive });
  useEffect(() => {
    if (!menu) return;
    const close = (event) => {
      if (event.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);
  return (
    <>
      <a className="skip-link" href="#sobre">
        Pular para o conteúdo
      </a>
      {!entered && <Opening onEnter={() => setEntered(true)} />}
      <canvas id="textura" aria-hidden="true" />
      <div className="cursor" aria-hidden="true" />
      <div className="cursor-anel" aria-hidden="true" />
      <header className="cabeca" inert={!entered ? true : undefined}>
        <Brand />
        <nav className={`menu ${menu ? "menu-open" : ""}`} aria-label="Seções">
          {[
            ["sobre", "Sobre"],
            ["trabalhos", "Trabalhos"],
            ["servicos", "Serviços"],
          ].map(([id, label], i) => (
            <a
              key={id}
              className={active === id ? "ativo" : ""}
              href={`#${id}`}
              onClick={() => setMenu(false)}
            >
              <span className="menu-n">0{i + 1}</span> {label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <a
            className="botao botao--solido cabeca-cta"
            href={whatsapp}
            target="_blank"
            rel="noreferrer"
          >
            <span>Entrar em contato</span>
            <FiArrowRight className="seta" />
          </a>
          <button
            className={`menu-toggle ${menu ? "is-open" : ""}`}
            aria-expanded={menu}
            aria-label={menu ? "Fechar menu" : "Abrir menu"}
            onClick={() => setMenu(!menu)}
          >
            <span />
            <span />
          </button>
        </div>
      </header>
      <main inert={!entered ? true : undefined}>
        <section className="secao secao--liso inicio" id="inicio">
          <div className="rosto-slot rosto-slot--inicio" ref={origin} />
          <div className="envelope inicio-texto">
            <Reveal as="p" className="rotulo">
              Hebert Freitas · Belo Horizonte – MG
            </Reveal>
            <motion.h1
              className="display inicio-tese"
              initial={false}
              animate={{ opacity: entered ? 1 : 0, y: entered ? 0 : 28 }}
              transition={{ duration: 1, delay: 0.15 }}
            >
              Não é apenas um projeto <em>“bonitinho”</em>.
            </motion.h1>
            <Reveal as="p" className="inicio-ponte" delay={0.15}>
              Tecnologia que entrega
            </Reveal>
            <ul className="inicio-lista">
              {["experiência.", "performance.", "resultado."].map((word, i) => (
                <Reveal
                  as="li"
                  className="display dentro"
                  key={word}
                  delay={0.2 + i * 0.1}
                >
                  {word}
                </Reveal>
              ))}
            </ul>
            <Reveal>
              <a className="inicio-desce" href="#sobre">
                <span className="rotulo">Quem eu sou</span>
                <span className="inicio-desce-fio" />
              </a>
            </Reveal>
          </div>
        </section>
        <section className="secao secao--textura sobre" id="sobre">
          <div className="envelope">
            <Reveal as="p" className="rotulo">
              <i>01</i> Sobre mim
            </Reveal>
            <Title className="sobre-tese">
              {[
                { text: "Eu crio sites, sistemas e apps que fazem o negócio" },
                { text: "vender mais", em: true },
                { text: "— da interface ao banco de dados." },
              ]}
            </Title>
            <div className="sobre-corpo">
              <figure className="sobre-foto">
                <div
                  className="rosto-slot rosto-slot--destino"
                  ref={destination}
                />
                <Reveal as="ul" className="numeros">
                  <li>
                    <b>{yearsCoding}+</b>
                    <span className="rotulo">anos de código</span>
                  </li>
                  <li>
                    <b>{projectsData.length}</b>
                    <span className="rotulo">projetos no ar</span>
                  </li>
                  <li>
                    <b>3</b>
                    <span className="rotulo">web, mobile e API</span>
                  </li>
                </Reveal>
              </figure>
              <div className="sobre-texto">
                <Reveal as="p" className="lead">
                  Prazer, Hebert Freitas. Sou desenvolvedor Full Stack em Belo
                  Horizonte e construo aplicações web e mobile — interface, API
                  e banco de dados, do protótipo à entrega em produção.
                </Reveal>
                <Reveal as="p">
                  Escuto o que o negócio precisa, entrego o que prometo e
                  prefiro mostrar resultado a prometer. Cada projeto é pensado
                  pra funcionar bem no celular, carregar rápido e ser fácil de
                  manter.
                </Reveal>
                <Reveal as="p">
                  Quem me contrata não quer só “um site” ou “um app”. Quer mais
                  clientes, mais tempo e menos dor de cabeça. Sou formado em
                  Análise e Desenvolvimento de Sistemas pela UNA Belo Horizonte.
                </Reveal>
                <Reveal className="about-links">
                  
                  <a
                    className="social-icon"
                    href={github}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub de Hebert"
                  >
                    <FaGithub />
                  </a>
                  <a
                    className="social-icon"
                    href={linkedin}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn de Hebert"
                  >
                    <FaLinkedin />
                  </a>
                </Reveal>
              </div>
            </div>
          </div>
        </section>
        <section className="secao secao--liso trabalhos" id="trabalhos">
          <div className="envelope">
            <Reveal as="header" className="cabeca-secao">
              <p className="rotulo">
                <i>02</i> Trabalhos
              </p>
              <p className="cabeca-secao-nota">
                Seleção · {String(projectsData.length).padStart(2, "0")} projetos
              </p>
            </Reveal>
            <Title className="secao-titulo">
              {[{ text: "Trabalhos" }, { text: "entregues.", em: true }]}
            </Title>
            <Reveal as="p" className="vitrine-nota">
              Toque num projeto e role o site de verdade, sem sair daqui.
            </Reveal>
          </div>
          <WorksShowcase projects={projectsData} />
        </section>
        <section className="secao secao--textura servicos" id="servicos">
          <div className="envelope">
            <Reveal as="p" className="rotulo">
              <i>03</i> Serviços
            </Reveal>
            <Title className="secao-titulo">
              {[
                { text: "O site é a porta de entrada." },
                { text: "O resto entra conforme você cresce.", em: true },
              ]}
            </Title>
          </div>
          <ServicesWheel services={servicesData} />
        </section>
        <footer className="secao secao--liso rodape" id="contato">
          <div className="envelope">
            <div className="rodape-topo">
              <div className="rodape-chamada">
                <Title className="rodape-titulo">
                  {[{ text: "Tem um projeto?" }]}
                </Title>
                <Reveal as="p" className="rodape-lead">
                  Me conta o que o seu negócio precisa. Se eu não for a pessoa
                  certa pra isso, eu falo na hora.
                </Reveal>
              </div>
              <Reveal>
                <a
                  className="fogo"
                  id="fogo"
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                >
                  <canvas className="fogo-tela" aria-hidden="true" />
                  <span className="fogo-anel" />
                  <span className="fogo-miolo">
                    <span className="fogo-texto">Chamar no WhatsApp</span>
                    <FiArrowRight className="fogo-seta" />
                  </span>
                </a>
              </Reveal>
            </div>
            <Reveal className="rodape-grade">
              <div>
                <p className="rotulo">Contato</p>
                <a
                  className="link-fio"
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                >
                  (31) 99105-9695
                </a>
              </div>
              <div>
                <p className="rotulo">Onde</p>
                <p>Belo Horizonte – MG, Brasil</p>
              </div>
              <div>
                <p className="rotulo">O que</p>
                <p>Sites, sistemas e aplicativos</p>
              </div>
              <div>
                <p className="rotulo">Conecte-se</p>
                <div className="footer-social">
                  <a
                    className="link-fio"
                    href={linkedin}
                    target="_blank"
                    rel="noreferrer"
                  >
                    LinkedIn
                  </a>
                  <a
                    className="link-fio"
                    href={github}
                    target="_blank"
                    rel="noreferrer"
                  >
                    GitHub
                  </a>
                </div>
              </div>
            </Reveal>
            <div className="rodape-fim">
              <Brand />
              <p className="rotulo">
                © {new Date().getFullYear()} Hebert Freitas · Desenvolvedor Full
                Stack
              </p>
              <a className="link-fio back-top" href="#inicio">
                Voltar ao topo ↑
              </a>
            </div>
          </div>
        </footer>
      </main>
      <div className="rosto rosto--voando" ref={portrait} aria-hidden="true">
        <img src="/uploads/hebert-portrait-gray.png" alt="" fetchPriority="high" />
        <span className="rosto-fusao" />
      </div>
    </>
  );
}
