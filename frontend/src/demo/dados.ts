/**
 * Protótipo de demonstração: dados 100% fictícios e motor de pontuação simplificado (mesmos critérios e pesos do
 * Score v2 real, mas calculado no navegador). Nada aqui chama o backend nem guarda dado de pessoa real.
 */
import type { ModeloTrabalho, StatusMatch } from "@/lib/types";

export type Papel = "publico" | "admin" | "ong" | "empresa";

export interface Cand {
  id: string; nome: string; idade: number; bairro: string; km: number; modelo: ModeloTrabalho;
  escolaridade: "FUND" | "MEDIO" | "TECNICO" | "SUPERIOR"; skills: string[]; regime: "CLT" | "PJ";
  /** Autodeclaração: fica só com a ONG; a empresa nunca a recebe. */
  grupos: string[];
}
export type CodigoCargo =
  | "APRENDIZ" | "ESTAGIARIO" | "TRAINEE" | "ASSISTENTE" | "ANALISTA" | "COORDENADOR" | "GERENTE" | "DIRETOR" | "CEO";
/** Template do cardápio: ao escolher o cargo, carrega responsabilidades e faixa salarial de referência (R$/mês). */
export interface ModeloCargo { rotulo: string; responsabilidades: string[]; salarioMin: number; salarioMax: number }
export type SenioridadeDemo = "JUNIOR" | "PLENO" | "SENIOR";
export const ROTULO_SENIORIDADE: Record<SenioridadeDemo, string> = { JUNIOR: "Júnior", PLENO: "Pleno", SENIOR: "Sênior" };
export interface CargoDemo {
  codigo: CodigoCargo; rotulo: string; responsabilidades: string[]; salarioMin: number; salarioMax: number;
  /** Só Analista: um template por senioridade. */
  senioridades?: Record<SenioridadeDemo, { responsabilidades: string[]; salarioMin: number; salarioMax: number }>;
}
export interface VagaDemo {
  id: string; cargo: CodigoCargo; senioridade?: SenioridadeDemo; titulo: string;
  responsabilidades: string[]; salarioMin: number; salarioMax: number;
  modelo: ModeloTrabalho; cep: string; escolaridadeMin: Cand["escolaridade"] | "";
  skills: string[]; afirmativa: boolean; grupos: string[]; justificativa: string;
}
export interface Motivo { criterio: string; pontos: number; maximo: number; nota: string }
export interface MatchDemo {
  id: string; vagaId: string; candId: string; status: StatusMatch; score: number; motivos: Motivo[]; posicao: number;
  /** Escrita pela ONG no envio (referência técnica e comportamental). */
  chancela?: { tecnica: string; comportamental: string };
}
export interface Estado {
  consultaFeita: boolean; ongVerificada: boolean;
  candidatos: Cand[]; vagas: VagaDemo[]; matches: MatchDemo[]; visitouImpacto: boolean;
}

export const ROTULO_ESC = { FUND: "Fundamental", MEDIO: "Ensino médio", TECNICO: "Técnico", SUPERIOR: "Superior" } as const;
const NIVEL = { FUND: 0, MEDIO: 1, TECNICO: 2, SUPERIOR: 3 } as const;

/** Cardápio de cargos (cópia reduzida do catálogo real: 3 responsabilidades por cargo). */
export const CARGOS: CargoDemo[] = [
  { codigo: "APRENDIZ", rotulo: "Jovem Aprendiz", salarioMin: 800, salarioMax: 1600, responsabilidades: [
    "Acompanhar e apoiar as rotinas da área sob orientação de um tutor",
    "Aprender os processos e ferramentas da empresa durante a formação",
    "Executar tarefas administrativas ou operacionais simples"] },
  { codigo: "ESTAGIARIO", rotulo: "Estagiário", salarioMin: 1000, salarioMax: 2500, responsabilidades: [
    "Apoiar a equipe nas atividades relacionadas ao curso (técnico ou superior)",
    "Executar tarefas definidas pelo supervisor de estágio",
    "Registrar e organizar informações e documentos da área"] },
  { codigo: "TRAINEE", rotulo: "Trainee", salarioMin: 2500, salarioMax: 4500, responsabilidades: [
    "Rodar o programa de rodízio entre áreas para conhecer o negócio",
    "Conduzir projetos de melhoria com acompanhamento de um mentor",
    "Apresentar resultados e aprendizados à liderança"] },
  { codigo: "ASSISTENTE", rotulo: "Assistente", salarioMin: 1800, salarioMax: 3200, responsabilidades: [
    "Executar as rotinas operacionais e administrativas da área",
    "Atender clientes, fornecedores ou colegas e registrar as demandas",
    "Manter cadastros, planilhas e documentos atualizados",
    "Apoiar analistas e coordenadores nas entregas do dia a dia"] },
  { codigo: "ANALISTA", rotulo: "Analista", salarioMin: 4000, salarioMax: 6500, responsabilidades: [
    "Analisar dados e processos da área e propor melhorias",
    "Produzir relatórios e indicadores para a tomada de decisão",
    "Conduzir projetos e rotinas com autonomia"],
    senioridades: {
      JUNIOR: { salarioMin: 2500, salarioMax: 4000, responsabilidades: [
        "Executar análises e rotinas da área com apoio de um analista mais experiente",
        "Preparar planilhas, relatórios e bases de dados",
        "Aprender as ferramentas e o negócio com acompanhamento"] },
      PLENO: { salarioMin: 4000, salarioMax: 6500, responsabilidades: [
        "Analisar dados e processos da área e propor melhorias",
        "Produzir relatórios e indicadores para a tomada de decisão",
        "Conduzir projetos e rotinas com autonomia"] },
      SENIOR: { salarioMin: 6500, salarioMax: 10000, responsabilidades: [
        "Liderar análises e projetos complexos de ponta a ponta",
        "Definir indicadores e propor melhorias estruturais nos processos",
        "Orientar analistas júnior e pleno e revisar as entregas"] },
    } },
  { codigo: "COORDENADOR", rotulo: "Coordenador / Supervisor", salarioMin: 6000, salarioMax: 11000, responsabilidades: [
    "Coordenar a rotina e a distribuição de tarefas da equipe",
    "Acompanhar metas, prazos e qualidade das entregas",
    "Dar feedback e desenvolver as pessoas da equipe"] },
  { codigo: "GERENTE", rotulo: "Gerente", salarioMin: 9000, salarioMax: 18000, responsabilidades: [
    "Definir o planejamento e as metas da área",
    "Gerir orçamento, indicadores e resultados",
    "Liderar coordenadores e a equipe, com foco em retenção e sucessão"] },
  { codigo: "DIRETOR", rotulo: "Diretor", salarioMin: 15000, salarioMax: 35000, responsabilidades: [
    "Definir a estratégia e os resultados da diretoria",
    "Responder pelo orçamento e pelos indicadores globais da área",
    "Liderar gerentes e construir o pipeline de liderança"] },
  { codigo: "CEO", rotulo: "CEO", salarioMin: 25000, salarioMax: 80000, responsabilidades: [
    "Responder pelos resultados e pela estratégia da empresa",
    "Liderar a diretoria e a cultura organizacional",
    "Decidir sobre investimentos, parcerias e expansão"] },
];

export const cargoDe = (c: CodigoCargo) => CARGOS.find((x) => x.codigo === c)!;

/** Template em vigor: o do cargo ou, no Analista, o da senioridade escolhida (Pleno por padrão). */
export function modeloDe(c: CodigoCargo, sen: SenioridadeDemo = "PLENO"): ModeloCargo {
  const t = cargoDe(c);
  const n = t.senioridades?.[sen];
  return n ? { ...n, rotulo: `${t.rotulo} ${ROTULO_SENIORIDADE[sen]}` } : t;
}

/** Campos da vaga que dependem do cargo escolhido (template completo: todas as responsabilidades e a faixa de referência). */
export function paraCargo(c: CodigoCargo, sen: SenioridadeDemo = "PLENO") {
  const t = modeloDe(c, sen);
  return {
    cargo: c, senioridade: cargoDe(c).senioridades ? sen : undefined, titulo: t.rotulo,
    responsabilidades: [...t.responsabilidades], salarioMin: t.salarioMin, salarioMax: t.salarioMax,
  };
}

/**
 * Visão da ONG sobre a vaga. A empresa do protótipo é ME: Diretor e CEO aparecem como "Coordenador/Gerente", com o
 * template e o teto salarial de Gerente (Matriz de Complexidade).
 */
export function visaoOng(v: VagaDemo) {
  if (v.cargo === "DIRETOR" || v.cargo === "CEO") {
    const g = cargoDe("GERENTE");
    return { titulo: "Coordenador/Gerente", responsabilidades: g.responsabilidades,
      salarioMin: Math.min(v.salarioMin, g.salarioMax), salarioMax: Math.min(v.salarioMax, g.salarioMax) };
  }
  return { titulo: v.titulo, responsabilidades: v.responsabilidades, salarioMin: v.salarioMin, salarioMax: v.salarioMax };
}

export const GRUPOS = ["Mulheres", "Pessoas negras", "50+", "PCD", "Egressos do sistema prisional"];

export const EMPRESA = {
  razao: "Padaria Pão Nosso LTDA", cnpj: "12.345.678/0001-95", porte: "ME", cnae: "Fabricação de produtos de panificação (1091-1/02)",
  cidade: "Campinas/SP",
};
export const ONG = {
  razao: "Instituto Girassol", cnpj: "98.765.432/0001-10", cnae: "Atividades de associações de defesa de direitos sociais (9430-8/00)",
  cidade: "Campinas/SP", areas: ["Alimentação", "Comércio"],
};

export const SKILLS_SUGERIDAS = ["Atendimento", "Caixa", "Panificação", "Excel", "Manipulação de alimentos", "CNH B", "Estoque"];

const base: Cand[] = [
  { id: "c1", nome: "Marina Souza", idade: 29, bairro: "Taquaral", km: 3, modelo: "PRESENCIAL", escolaridade: "MEDIO", skills: ["Atendimento", "Caixa"], regime: "CLT", grupos: ["Mulheres"] },
  { id: "c2", nome: "Carlos Eduardo Lima", idade: 52, bairro: "Barão Geraldo", km: 9, modelo: "PRESENCIAL", escolaridade: "TECNICO", skills: ["Panificação", "Manipulação de alimentos", "Estoque"], regime: "CLT", grupos: ["50+", "Pessoas negras"] },
  { id: "c3", nome: "Juliana Ferreira", idade: 24, bairro: "Cambuí", km: 5, modelo: "HIBRIDO", escolaridade: "SUPERIOR", skills: ["Excel", "Atendimento"], regime: "CLT", grupos: [] },
  { id: "c4", nome: "Rafael Nogueira", idade: 34, bairro: "Jardim Eulina", km: 14, modelo: "PRESENCIAL", escolaridade: "MEDIO", skills: ["Panificação", "CNH B"], regime: "PJ", grupos: ["Egressos do sistema prisional"] },
  { id: "c5", nome: "Aline Barbosa", idade: 41, bairro: "Vila Industrial", km: 22, modelo: "PRESENCIAL", escolaridade: "FUND", skills: ["Caixa", "Estoque"], regime: "CLT", grupos: ["Mulheres", "PCD"] },
];

/** Estado inicial da demonstração (ONG ainda pendente, sem vagas). */
export function estadoInicial(): Estado {
  return { consultaFeita: false, ongVerificada: false, candidatos: base.map((c) => ({ ...c })), vagas: [], matches: [], visitouImpacto: false };
}

/** Candidato que o apresentador cadastra no passo 2 (botão "Preencher exemplo"). */
export const EXEMPLO_CANDIDATO: Omit<Cand, "id"> = {
  nome: "Davi Martins", idade: 31, bairro: "Centro", km: 2, modelo: "PRESENCIAL", escolaridade: "MEDIO",
  skills: ["Panificação", "Atendimento", "Caixa"], regime: "CLT", grupos: ["Pessoas negras"],
};

/** Vaga de exemplo do passo 3. */
export const EXEMPLO_VAGA: Omit<VagaDemo, "id"> = {
  ...paraCargo("ASSISTENTE"), salarioMin: 2000, salarioMax: 3000, modelo: "PRESENCIAL", cep: "13015-904", escolaridadeMin: "MEDIO",
  skills: ["Panificação", "Atendimento", "Caixa"], afirmativa: true, grupos: ["Pessoas negras", "50+"],
  justificativa: "Ampliar a presença de pessoas negras e 50+ na equipe de produção.",
};

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Score v2 simplificado: Território 30 · Modelo 10 · Setor 15 · Formação 15 · Habilidades 15 · Regime 5 · Prioridade 10. */
export function pontuar(c: Cand, v: VagaDemo): { score: number; motivos: Motivo[] } {
  const km = c.km;
  const terr = v.modelo === "REMOTO" ? 30 : Math.max(0, Math.round(30 * (1 - km / 20)));
  const modelo = c.modelo === v.modelo ? 10 : c.modelo === "HIBRIDO" || v.modelo === "HIBRIDO" ? 5 : 0;
  const setor = 15;   // a ONG atua em Alimentação e a empresa é uma padaria
  const form = !v.escolaridadeMin ? 15 : NIVEL[c.escolaridade] >= NIVEL[v.escolaridadeMin] ? 15 : NIVEL[c.escolaridade] === NIVEL[v.escolaridadeMin] - 1 ? 5 : 0;
  const tem = v.skills.filter((s) => c.skills.some((x) => norm(x) === norm(s))).length;
  const skills = v.skills.length ? Math.round((15 * tem) / v.skills.length) : 15;
  const regime = c.regime === "CLT" ? 5 : 2;
  const prio = !v.afirmativa ? 10 : c.grupos.some((g) => v.grupos.includes(g)) ? 10 : 0;
  const motivos: Motivo[] = [
    { criterio: "Proximidade", pontos: terr, maximo: 30, nota: v.modelo === "REMOTO" ? "Vaga remota" : `A cerca de ${km} km` },
    { criterio: "Modelo de trabalho", pontos: modelo, maximo: 10, nota: modelo === 10 ? "Preferência coincide" : modelo === 5 ? "Híbrido de um dos lados" : "Preferências diferentes" },
    { criterio: "Setor x áreas da ONG", pontos: setor, maximo: 15, nota: "Setor dentro das áreas da ONG" },
    { criterio: "Formação", pontos: form, maximo: 15, nota: v.escolaridadeMin ? (form === 15 ? "Atende ao mínimo" : form === 5 ? "Um nível abaixo" : "Abaixo do mínimo") : "Sem exigência" },
    { criterio: "Habilidades", pontos: skills, maximo: 15, nota: v.skills.length ? `${tem} de ${v.skills.length} habilidades` : "Sem exigência" },
    { criterio: "Regime", pontos: regime, maximo: 5, nota: c.regime === "CLT" ? "Prefere CLT" : "Prefere PJ" },
    { criterio: "Vaga afirmativa", pontos: prio, maximo: 10, nota: v.afirmativa ? (prio === 10 ? "Pertence a um grupo priorizado" : "Fora dos grupos priorizados") : "Vaga comum" },
  ];
  return { score: motivos.reduce((a, m) => a + m.pontos, 0), motivos };
}

/** Candidatos elegíveis (dentro de 20 km) ordenados por score; ONG precisa estar verificada. */
export function sugerir(e: Estado, vaga: VagaDemo): MatchDemo[] {
  if (!e.ongVerificada) return [];
  const ja = new Set(e.matches.filter((m) => m.vagaId === vaga.id).map((m) => m.candId));
  const novos = e.candidatos
    .filter((c) => !ja.has(c.id) && (vaga.modelo === "REMOTO" || c.km <= 20))
    .map((c) => ({ c, ...pontuar(c, vaga) }))
    .sort((a, b) => b.score - a.score || a.c.nome.localeCompare(b.c.nome));
  return novos.map((x, i) => ({
    id: `m-${vaga.id}-${x.c.id}`, vagaId: vaga.id, candId: x.c.id, status: "SUGERIDO" as StatusMatch,
    score: x.score, motivos: x.motivos, posicao: ja.size + i + 1,
  }));
}

export interface Passo { n: number; papel: Papel; aba: string; titulo: string; texto: string; feito: (e: Estado) => boolean }

export const PASSOS: Passo[] = [
  { n: 1, papel: "publico", aba: "cadastro", titulo: "Cadastro só com o CNPJ",
    texto: "A ONG (ou empresa) informa o CNPJ e a plataforma busca os dados na Receita. Se estiver inativo, não cadastra.",
    feito: (e) => e.consultaFeita },
  { n: 2, papel: "admin", aba: "ongs", titulo: "Administração verifica a ONG",
    texto: "Toda ONG nasce não verificada e só entra nos matches depois de aprovada por uma pessoa da administração.",
    feito: (e) => e.ongVerificada },
  { n: 3, papel: "ong", aba: "candidatos", titulo: "ONG cadastra o assistido",
    texto: "A ONG conhece as pessoas e cadastra perfil, habilidades e, se a pessoa quiser, autodeclarações (que a empresa nunca vê).",
    feito: (e) => e.candidatos.length > base.length },
  { n: 4, papel: "empresa", aba: "vagas", titulo: "Empresa publica a vaga",
    texto: "Cargo do cardápio (sem texto livre), com responsabilidades e faixa salarial do template, mais modelo, CEP, requisitos e, se quiser, vaga afirmativa com justificativa.",
    feito: (e) => e.vagas.length > 0 },
  { n: 5, papel: "empresa", aba: "vagas", titulo: "Match explicável",
    texto: "O motor ranqueia por proximidade, formação, habilidades etc. A empresa vê a posição e o “Por quê?”, nunca a nota.",
    feito: (e) => e.matches.length > 0 },
  { n: 6, papel: "ong", aba: "funil", titulo: "ONG envia o candidato",
    texto: "A ONG revisa as sugestões (com a nota completa), escreve a chancela (referência técnica e comportamental) e envia à empresa.",
    feito: (e) => e.matches.some((m) => m.status !== "SUGERIDO") },
  { n: 7, papel: "empresa", aba: "vagas", titulo: "Entrevista e contratação",
    texto: "A empresa chama para entrevista e registra a contratação; a ONG é avisada por e-mail, sem nome de candidato.",
    feito: (e) => e.matches.some((m) => m.status === "CONTRATADO") },
  { n: 8, papel: "ong", aba: "impacto", titulo: "Relatório de impacto",
    texto: "Só totais (colocação, tempo até contratar, parceiros), prontos para imprimir ou salvar em PDF. Sem recortes por grupo.",
    feito: (e) => e.visitouImpacto },
];
