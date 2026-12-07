import landingPageImage from "../../assets/landingpage.jpeg";

// type / category viram as etiquetas do card (como "Landing page" · "Saúde").
// pages: o que abre na prévia ao vivo. Mais de uma página vira abas no modal.
export const projectsData = [
  {
    id: "cruz-e-rodrigues",
    title: "Cruz e Rodrigues",
    description:
      "Escritório de advocacia criminal e cível, com atendimento 24 horas e o caminho inteiro levando o cliente até o contato.",
    type: "Site institucional",
    category: "Belo Horizonte – MG",
    stack: ["Vite", "JavaScript"],
    demo: "https://cruz-e-rodrigues.vercel.app/",
    pages: [{ label: "Site", url: "https://cruz-e-rodrigues.vercel.app/" }],
    image: "/projects/cruz-e-rodrigues.jpg",
  },
  {
    id: "portfolio",
    title: "Portfólio Pessoal",
    description:
      "Portfólio com abertura 3D, animações de rolagem, projetos interativos e contato direto pelo WhatsApp.",
    type: "Site pessoal",
    category: "Belo Horizonte – MG",
    stack: ["React", "Vite", "Three.js", "Motion"],
    demo: "https://portfolio-roan-delta-23.vercel.app/",
    pages: [{ label: "Site", url: "https://portfolio-roan-delta-23.vercel.app/" }],
    image: null,
  },
  {
    id: "ser-caminho-landing",
    title: "Clínica Ser Caminho",
    description:
      "Landing page institucional da clínica, com seções de serviços e o caminho inteiro pensado pra virar agendamento.",
    type: "Landing page",
    category: "Saúde",
    stack: ["React", "TypeScript", "Next.js"],
    demo: "https://clinica-ser-caminho-msgi.vercel.app/",
    pages: [
      { label: "Site", url: "https://clinica-ser-caminho-msgi.vercel.app/" },
    ],
    image: landingPageImage,
  },
  {
    id: "ser-caminho-agendamento",
    title: "Agendamento Ser Caminho",
    description:
      "Sistema de agendamento de consultas com login, autenticação e painel, integrado ao Firebase.",
    type: "Sistema web",
    category: "Agendamento",
    stack: ["React", "TypeScript", "Firebase"],
    demo: "https://sercaminho-b508c.web.app/login",
    pages: [{ label: "Sistema", url: "https://sercaminho-b508c.web.app/login" }],
    image: "/projects/agendamento.jpeg",
  },
  {
    id: "freittas",
    title: "Freittas",
    description:
      "Produtor musical: beats, produção e finalização de faixas, com atendimento online.",
    type: "Landing page",
    category: "Música",
    stack: ["Vite"],
    demo: "https://freittas.vercel.app/",
    pages: [{ label: "Site", url: "https://freittas.vercel.app/" }],
    image: "/projects/freitas.png",
  },
];
