export type NivelCargo =
  | "APRENDIZ" | "ESTAGIARIO" | "TRAINEE" | "ASSISTENTE" | "ANALISTA"
  | "COORDENADOR" | "GERENTE" | "DIRETOR" | "CEO";
export type TipoContrato = "FIXO" | "TEMPORARIO" | "POR_PROJETO" | "FREELANCE";
export type ModeloTrabalho = "PRESENCIAL" | "HIBRIDO" | "REMOTO";
export type StatusVaga = "ABERTA" | "PAUSADA" | "PREENCHIDA" | "ENCERRADA";
export type StatusMatch = "SUGERIDO" | "ENVIADO" | "ENTREVISTA" | "CONTRATADO" | "RECUSADO";
export type PorteEmpresa = "MEI" | "ME" | "EPP" | "DEMAIS";
export type CategoriaTag = "DEMOGRAFIA" | "VULNERABILIDADE" | "SKILL";

export interface Empresa {
  id: string; cnpj: string; razaoSocial: string; cnaePrincipal: string; porteReceita: PorteEmpresa;
}
export interface Opcao { codigo: string; rotulo: string }
export interface Catalogo {
  escolaridades: Opcao[]; regimes: Opcao[]; setores: Opcao[]; grupos: Opcao[]; generos: Opcao[]; racas: Opcao[];
}
export type Senioridade = "JUNIOR" | "PLENO" | "SENIOR";
export const ROTULO_SENIORIDADE: Record<Senioridade, string> = { JUNIOR: "Júnior", PLENO: "Pleno", SENIOR: "Sênior" };
export interface Vaga {
  id: string; empresaId: string; nivelCargo: NivelCargo; tituloExibicao: string;
  tipoContrato: TipoContrato; modeloTrabalho: ModeloTrabalho; cepAtuacao: string; status: StatusVaga;
  escolaridadeMinima: string | null; regime: string | null; skills: string[];
  gruposPrioritarios: string[]; justificativaAfirmativa: string | null;
  /** Escolhidas no template do cargo; faixa salarial mensal (R$), opcional. */
  responsabilidades: string[]; salarioMin: number | null; salarioMax: number | null;
  /** Só em vaga de Analista (Júnior, Pleno ou Sênior). */
  senioridade?: Senioridade | null;
}
/** Referência da ONG sobre o candidato, escrita no envio à empresa (a ONG autora só vem na visão da empresa). */
export interface Chancela { ong?: string; tecnica: string; comportamental: string; em: string }
/** O que a ONG vê da vaga (em vaga rebaixada pela Matriz de Complexidade, o template e o teto de Gerente). */
export interface DetalheVagaOng { responsabilidades: string[]; salarioMin: number | null; salarioMax: number | null }
/** Um critério do score: quanto valeu, de quanto, e uma nota curta (nunca revela atributos sensíveis). */
export interface Motivo { criterio: string; pontos: number; maximo: number; nota: string | null }
export interface CandidatoEdicao {
  id: string; nomeCompleto: string; dataNascimento: string; cep: string; modeloTrabalhoPref: ModeloTrabalho;
  escolaridade: string | null; genero: string | null; racaCor: string | null; regimes: string[];
  tags: { categoria: CategoriaTag; tag: string }[];
}
export interface Match {
  id: string; vagaId: string; tituloVaga: string; candidatoId: string; candidatoNome: string;
  ongId: string; status: StatusMatch; motivos: Motivo[];
  /** Só a ONG recebe a nota; a empresa vê apenas a posição no ranking (evita inferir grupos de vagas afirmativas). */
  matchScore?: number; posicao?: number | null;
  /** Visão da ONG sobre a vaga (responsabilidades e faixa salarial). */
  vaga?: DetalheVagaOng;
  /** Chancela da ONG; nula antes do envio (e em envios anteriores ao recurso). */
  chancela?: Chancela | null;
}
/** Banda da ONG pelo volume do banco de talentos (calculada pelo sistema). */
export type NivelCapacidade = "NIVEL_1" | "NIVEL_2" | "NIVEL_3";
export interface Capacidade {
  nivel: NivelCapacidade; candidatosAtivos: number; proximoNivel: NivelCapacidade | null; faltamParaProximo: number | null;
  nivel2Minimo: number; nivel3Minimo: number;
}
export const ROTULO_NIVEL: Record<NivelCapacidade, string> = { NIVEL_1: "Nível 1", NIVEL_2: "Nível 2", NIVEL_3: "Nível 3" };
/** Conta de acesso vista pela administração (nunca traz senha nem segredo do segundo fator). */
export interface UsuarioAdmin {
  id: string; email: string; papel: "EMPRESA" | "ONG" | "ADMIN"; entidade: string | null; cnpj: string | null;
  emailVerificado: boolean; totpAtivo: boolean; suspenso: boolean; suspensoEm: string | null; suspensoMotivo: string | null;
  sessoesAtivas: number; criadaEm: string;
}
export interface AdminOng {
  id: string; cnpj: string; razaoSocial: string; cnaePrincipal: string;
  nivelCapacidade: "NIVEL_1" | "NIVEL_2" | "NIVEL_3"; cep: string; verified: boolean; createdAt: string;
}
export interface Resumo {
  empresas: number; ongs: number; ongsVerificadas: number; ongsPendentes: number;
  candidatos: number; vagasAbertas: number; matchesPorStatus: Record<StatusMatch, number>;
}
/** Item do cardápio com o template: responsabilidades sugeridas e faixa salarial de referência (R$/mês). */
export interface SenioridadeTemplate {
  codigo: Senioridade; rotulo: string; responsabilidades: string[];
  salarioMin: number; salarioMax: number; limiteMin: number; limiteMax: number;
}
export interface Cargo {
  codigo: NivelCargo; rotulo: string; responsabilidades: string[];
  salarioMin: number; salarioMax: number; limiteMin: number; limiteMax: number;
  /** Só Analista tem (um template por senioridade); nos demais cargos vem vazio. */
  senioridades: SenioridadeTemplate[];
}

export const ROTULO_CONTRATO: Record<TipoContrato, string> = {
  FIXO: "Fixo / tempo indeterminado",
  TEMPORARIO: "Temporário / tempo determinado",
  POR_PROJETO: "Por projeto / empreitada",
  FREELANCE: "Freelance / spot",
};
export const ROTULO_MODELO: Record<ModeloTrabalho, string> = {
  PRESENCIAL: "Presencial", HIBRIDO: "Híbrido", REMOTO: "Remoto",
};
export const ROTULO_STATUS: Record<StatusMatch, string> = {
  SUGERIDO: "Sugerido", ENVIADO: "Enviado", ENTREVISTA: "Entrevista", CONTRATADO: "Contratado", RECUSADO: "Recusado",
};

export interface ConsultaCnpj {
  cnpj: string; razaoSocial: string; nomeFantasia: string; cnaePrincipal: string; porte: PorteEmpresa;
  ativa: boolean; situacao: string; cep: string; logradouro: string; bairro: string; municipio: string; uf: string;
  naturezaJuridica: string; entidadeSemFinsLucrativos: boolean;
}
export interface ConsultaCep {
  cep: string; logradouro: string; bairro: string; cidade: string; uf: string; lat: number; lng: number;
  precisao: "CEP" | "RUA" | "CIDADE";
}

export interface Pagina<T> { itens: T[]; total: number; pagina: number; tamanho: number }
export interface CandidatoResumo {
  id: string; nomeCompleto: string; idade: number; modeloTrabalhoPref: ModeloTrabalho;
  tags: { categoria: CategoriaTag; tag: string }[]; cadastradoEm: string; consentimentoVersao: string | null;
  escolaridade: string | null; regimes: string[];
}
export interface ContaDados {
  id: string; email: string; papel: "EMPRESA" | "ONG" | "ADMIN"; emailVerificado: boolean; criadaEm: string;
  termosVersao: string | null; termosAceitosEm: string | null; senhaAlteradaEm: string | null; sessoesAtivas: number;
  notificacoesEmail: boolean; notifSugestoes: boolean; notifAndamento: boolean; notifResumoDiario: boolean;
  termosPendentes: boolean;
  empresa: Empresa | null; ong: { id: string; cnpj: string; razaoSocial: string; verified: boolean } | null;
}
export interface Auditoria {
  id: string; quando: string; usuarioId: string | null; papel: string | null; acao: string;
  entidade: string | null; entidadeId: string | null; detalhe: string | null;
}
export interface EmpresaImpacto {
  geradoEm: string; vagasTotal: number; vagasAbertas: number; vagasPreenchidas: number; vagasPausadasOuEncerradas: number;
  sugestoes: number; candidatosEnviados: number; entrevistas: number; contratacoes: number; ongsParceiras: number;
  contratacoesPorOng: { ong: string; contratacoes: number }[]; tempoMedioAteContratacaoDias: number | null;
  vagasAfirmativas: number; contratacoesEmVagasAfirmativas: number;
}
export interface OngImpacto {
  geradoEm: string; candidatosAtivos: number; aguardandoEnvio: number; emAnalise: number; emEntrevista: number;
  contratacoes: number; recusas: number; taxaColocacaoPct: number | null; tempoMedioAteContratacaoDias: number | null;
  empresasParceiras: number; contratacoesPorSetor: { setor: string; contratacoes: number }[];
}
export interface ResultadoLote { vagaId: string; tituloVaga: string; sugestoes: number }
export const ROTULO_CRITERIO: Record<string, string> = {
  TERRITORIO: "Proximidade", MODELO: "Modelo de trabalho", SETOR: "Setor x áreas da ONG", FORMACAO: "Formação",
  SKILLS: "Habilidades", REGIME: "Regime", PRIORIDADE: "Vaga afirmativa",
};
export const VERSAO_TERMOS = "2026-11";
