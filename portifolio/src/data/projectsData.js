import landingPageImage from "../../assets/landingpage.jpeg";

export const projectsData = [
  {
    id: "portfolio",
    title: "Portfólio Pessoal",
    description:
      "Portfólio pessoal com abertura 3D, animações de rolagem, apresentação profissional, projetos interativos e contato.",
    stack: ["React", "Vite", "Three.js", "Motion"],
    demo: "https://portfolio-roan-delta-23.vercel.app/",
    image: null,
  },
  {
    id: "ser-caminho-landing",
    title: "Landing Page Clínica Ser Caminho",
    description:
      "Landing page institucional da Clínica Ser Caminho, com layout responsivo, seções de serviços e conversão para agendamento.",
    stack: ["React", "TypeScript", "Next.js"],
    demo: "https://clinica-ser-caminho-msgi.vercel.app/",
    image: landingPageImage,
  },
  {
    id: "ser-caminho-agendamento",
    title: "Agendamento de Consultas — Ser Caminho",
    description:
      "Sistema de agendamento de consultas com autenticação, fluxo de login e dashboard, integrado ao Firebase.",
    stack: ["React", "TypeScript", "Firebase"],
    demo: "https://sercaminho-b508c.web.app/login",
    image: "/projects/agendamento.jpeg",
  },
  {
    id: "freittas",
    title: "Freittas — Produtor Musical",
    description:
      "Site para apresentar os serviços de beats, produção e finalização de faixas do produtor musical Freittas, com atendimento online.",
    stack: ["Vite"],
    demo: "https://freittas.vercel.app/",
    image: "/projects/freitas.png",
  },
];
