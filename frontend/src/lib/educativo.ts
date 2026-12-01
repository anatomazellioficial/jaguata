/**
 * Módulo Educativo: guias de RH para a empresa (onboarding, retenção, sucessão e integração de pessoas indicadas
 * por ONGs). Conteúdo estático e em português: não depende do backend. São roteiros práticos de referência, não
 * orientação jurídica ou contábil.
 */
export type IconeGuia = "onboarding" | "retencao" | "sucessao" | "inclusao";

export interface PassoGuia { id: string; titulo: string; detalhe?: string }
export interface EtapaGuia { titulo: string; passos: PassoGuia[] }
export interface ModeloGuia { titulo: string; itens: string[] }
export interface IndicadorGuia { nome: string; como: string }

export interface Guia {
  id: string; titulo: string; icone: IconeGuia; resumo: string; objetivo: string; quando: string; tempo: string;
  etapas: EtapaGuia[]; modelos: ModeloGuia[]; indicadores: IndicadorGuia[]; cuidados: string[];
}

export const GUIAS: Guia[] = [
  {
    id: "onboarding", titulo: "Onboarding 30-60-90", icone: "onboarding",
    resumo: "Receba a pessoa com clareza e acompanhe os três primeiros meses.",
    objetivo: "Fazer a pessoa se sentir parte da equipe e entregar com segurança nos primeiros 90 dias.",
    quando: "Antes da data de início de cada contratação, inclusive as indicadas por ONGs.",
    tempo: "2 horas de preparação e 3 meses de acompanhamento",
    etapas: [
      { titulo: "Antes do primeiro dia", passos: [
        { id: "ob-doc", titulo: "Conferir documentos, contrato e forma de registro", detalhe: "Confirme vínculo, jornada, salário e data de início por escrito." },
        { id: "ob-posto", titulo: "Preparar o posto de trabalho", detalhe: "Acessos, uniforme ou EPI, ferramentas e treinamento de segurança, se houver." },
        { id: "ob-padrinho", titulo: "Escolher um padrinho na equipe", detalhe: "Alguém que tire dúvidas do dia a dia, sem ser o gestor direto." },
        { id: "ob-equipe", titulo: "Avisar a equipe sobre a chegada", detalhe: "Nome, função e o que a pessoa vai fazer. Não conte a história pessoal dela." },
        { id: "ob-ong", titulo: "Combinar com a ONG o acompanhamento", detalhe: "Quem é o contato, e quando haverá conversas de retorno." },
      ] },
      { titulo: "Primeiro dia e primeira semana", passos: [
        { id: "ob-recepcao", titulo: "Recepção, apresentação à equipe e tour", detalhe: "Horários, pausas, refeição, transporte e onde guardar os pertences." },
        { id: "ob-prioridades", titulo: "Explicar o papel e as 3 prioridades da primeira semana" },
        { id: "ob-guia", titulo: "Entregar um guia rápido", detalhe: "Contatos, regras básicas e a quem recorrer em cada situação." },
        { id: "ob-tarefas", titulo: "Começar por tarefas simples, com retorno rápido", detalhe: "Cada acerto cedo aumenta a confiança." },
        { id: "ob-semana1", titulo: "Conversa de fim da primeira semana", detalhe: "O que foi claro, o que faltou e o que precisa ajustar." },
      ] },
      { titulo: "Dia 30: aprender", passos: [
        { id: "ob-30-metas", titulo: "Definir 2 ou 3 metas de aprendizagem para o mês" },
        { id: "ob-30-feedback", titulo: "Dar o primeiro feedback estruturado", detalhe: "O que está bom, o que melhorar e como apoiar." },
        { id: "ob-30-ong", titulo: "Retorno com a ONG", detalhe: "Compartilhe a adaptação em termos de trabalho, não de vida pessoal." },
      ] },
      { titulo: "Dia 60: ganhar autonomia", passos: [
        { id: "ob-60-autonomia", titulo: "Entregar tarefas completas, com menos supervisão" },
        { id: "ob-60-ajustes", titulo: "Ajustar função, horário ou treinamento, se necessário" },
        { id: "ob-60-avaliacao", titulo: "Avaliar a adaptação com a pessoa", detalhe: "Pergunte também como ela vê a própria experiência." },
      ] },
      { titulo: "Dia 90: consolidar", passos: [
        { id: "ob-90-avaliacao", titulo: "Fechar o período de experiência com uma conversa formal" },
        { id: "ob-90-plano", titulo: "Combinar objetivos e desenvolvimento dos próximos 6 meses" },
        { id: "ob-90-reconhecer", titulo: "Reconhecer as conquistas dos 90 dias" },
      ] },
    ],
    modelos: [
      { titulo: "Roteiro da conversa de 30 dias", itens: [
        "O que está mais claro e o que ainda gera dúvida no seu trabalho?",
        "De que você precisa (ferramenta, treinamento, informação) e ainda não tem?",
        "Como está a relação com a equipe e com o seu padrinho?",
        "Algo na rotina (horário, transporte, tarefas) está dificultando?",
        "O que eu, como gestor, posso fazer diferente para ajudar?",
      ] },
      { titulo: "Metas 30-60-90 (exemplo)", itens: [
        "30 dias: conhecer processos e ferramentas, executar tarefas simples sem erro.",
        "60 dias: executar o ciclo completo da rotina com apoio pontual.",
        "90 dias: trabalhar com autonomia e propor uma melhoria no seu posto.",
      ] },
    ],
    indicadores: [
      { nome: "Permanência aos 90 dias", como: "Pessoas que seguem na empresa aos 90 dias ÷ pessoas contratadas no período." },
      { nome: "Tempo até a autonomia", como: "Dias entre o início e a primeira semana em que a pessoa trabalha sem apoio direto." },
      { nome: "Satisfação do novo colaborador", como: "Nota de 1 a 5 na conversa de 30 e de 90 dias." },
    ],
    cuidados: [
      "Peça só os dados necessários ao vínculo. Saúde, deficiência, raça/cor e histórico pessoal não são para a equipe.",
      "Combine ajustes razoáveis (horário, acessibilidade, transporte) sem expor o motivo.",
      "Use linguagem simples e confirme que a pessoa entendeu, sem tratá-la como incapaz.",
    ],
  },
  {
    id: "retencao", titulo: "Retenção de talentos", icone: "retencao",
    resumo: "Entenda por que as pessoas ficam (ou saem) e aja antes da saída.",
    objetivo: "Reduzir a rotatividade com escuta regular, reconhecimento e clareza de carreira.",
    quando: "Trimestralmente, e sempre que houver aumento de saídas ou queda de motivação.",
    tempo: "1 hora por conversa; revisão trimestral",
    etapas: [
      { titulo: "Diagnosticar", passos: [
        { id: "re-turnover", titulo: "Calcular a rotatividade e o tempo médio de permanência", detalhe: "Veja os números da seção de indicadores abaixo." },
        { id: "re-motivos", titulo: "Listar os motivos das últimas saídas", detalhe: "Agrupe: remuneração, liderança, carreira, jornada, saúde, outros." },
        { id: "re-criticos", titulo: "Marcar quem é mais difícil de repor", detalhe: "Comece o cuidado por essas pessoas." },
      ] },
      { titulo: "Escutar", passos: [
        { id: "re-stay", titulo: "Fazer conversas de permanência com cada pessoa", detalhe: "Uma conversa individual por trimestre; use o roteiro abaixo." },
        { id: "re-clima", titulo: "Aplicar uma pesquisa de clima curta e anônima", detalhe: "5 perguntas, 2 minutos, resultado devolvido à equipe." },
      ] },
      { titulo: "Agir", passos: [
        { id: "re-reconhecimento", titulo: "Reconhecer entregas de forma específica e pública", detalhe: "Diga o que a pessoa fez e que efeito teve." },
        { id: "re-carreira", titulo: "Mostrar o próximo passo de carreira", detalhe: "Mesmo em empresa pequena: funções, responsabilidades e faixas que a pessoa pode alcançar." },
        { id: "re-jornada", titulo: "Rever jornada, escala e carga de trabalho", detalhe: "Flexibilidade combinada evita saídas por motivos práticos." },
        { id: "re-lideranca", titulo: "Apoiar a liderança direta", detalhe: "Quem sai, muitas vezes, sai da relação com o gestor." },
      ] },
      { titulo: "Acompanhar", passos: [
        { id: "re-plano", titulo: "Registrar as ações e os responsáveis, com prazo" },
        { id: "re-revisao", titulo: "Revisar os indicadores a cada trimestre" },
      ] },
    ],
    modelos: [
      { titulo: "Roteiro da conversa de permanência", itens: [
        "O que faz você vir trabalhar com vontade?",
        "O que, no seu dia a dia, mais cansa ou frustra?",
        "Se pudesse mudar uma coisa aqui, qual seria?",
        "Como você enxerga o seu crescimento nesta empresa?",
        "O que faria você pensar em sair?",
        "Como posso apoiar você nos próximos três meses?",
      ] },
      { titulo: "Entrevista de desligamento (para aprender)", itens: [
        "Qual foi o principal motivo da sua saída?",
        "O que a empresa poderia ter feito para você ficar?",
        "Como era a relação com a liderança e a equipe?",
        "Você indicaria a empresa a outra pessoa? Por quê?",
      ] },
    ],
    indicadores: [
      { nome: "Rotatividade (turnover)", como: "Desligamentos no período ÷ média de colaboradores no período × 100." },
      { nome: "Rotatividade de 90 dias", como: "Saídas nos primeiros 90 dias ÷ contratações do período × 100." },
      { nome: "Tempo médio de permanência", como: "Soma do tempo de casa dos colaboradores ativos ÷ número de colaboradores." },
      { nome: "Satisfação da equipe (eNPS)", como: "Pergunte de 0 a 10 se a pessoa recomendaria a empresa como lugar de trabalho: % de notas 9 e 10 menos % de notas de 0 a 6." },
    ],
    cuidados: [
      "Conversas de permanência são para escutar, não para convencer. Anote o que ouviu e o que vai fazer.",
      "Não use informações da conversa em avaliações de desempenho ou punições.",
      "Prometa só o que dá para cumprir: uma promessa quebrada pesa mais do que nenhuma.",
    ],
  },
  {
    id: "sucessao", titulo: "Planejamento de sucessão", icone: "sucessao",
    resumo: "Prepare quem vai ocupar as posições-chave antes de precisar.",
    objetivo: "Ter um pipeline de liderança interno e nunca depender de uma pessoa só.",
    quando: "Uma vez por ano, com revisão semestral, ou quando uma posição crítica ficar sem substituto.",
    tempo: "Meio dia no ano e 1 hora por revisão",
    etapas: [
      { titulo: "Mapear", passos: [
        { id: "su-criticas", titulo: "Listar as posições críticas", detalhe: "Aquelas em que a saída pararia ou machucaria muito o negócio." },
        { id: "su-competencias", titulo: "Definir as competências de cada posição", detalhe: "O que a pessoa precisa saber, fazer e como se comportar." },
      ] },
      { titulo: "Identificar", passos: [
        { id: "su-9box", titulo: "Avaliar desempenho e potencial de quem pode crescer", detalhe: "Use a matriz simplificada abaixo, com critérios escritos." },
        { id: "su-sucessores", titulo: "Indicar 1 ou 2 possíveis sucessores por posição crítica" },
        { id: "su-imediato", titulo: "Definir um substituto imediato (contingência)", detalhe: "Quem cobre a posição nos primeiros 30 dias se a pessoa sair." },
      ] },
      { titulo: "Desenvolver", passos: [
        { id: "su-pdi", titulo: "Montar um plano de desenvolvimento individual (PDI)", detalhe: "Metas, ações, prazo e quem apoia." },
        { id: "su-7020", titulo: "Priorizar a prática no trabalho", detalhe: "Referência comum: cerca de 70% prática, 20% convivência e mentoria, 10% cursos." },
        { id: "su-mentoria", titulo: "Ligar o sucessor a um mentor" },
      ] },
      { titulo: "Revisar", passos: [
        { id: "su-revisao", titulo: "Revisar o mapa a cada semestre", detalhe: "Pessoas e negócio mudam." },
        { id: "su-conversa", titulo: "Conversar com cada sucessor sobre o plano", detalhe: "Transparência evita expectativas falsas." },
      ] },
    ],
    modelos: [
      { titulo: "Matriz desempenho x potencial (simplificada)", itens: [
        "Alto desempenho e alto potencial: preparar para a próxima posição.",
        "Alto desempenho e potencial moderado: reconhecer e manter na especialidade.",
        "Desempenho moderado e alto potencial: acelerar com apoio e metas claras.",
        "Desempenho baixo: combinar plano de melhoria antes de pensar em crescimento.",
      ] },
      { titulo: "Perguntas para avaliar potencial", itens: [
        "A pessoa aprende rápido com situações novas?",
        "Ela assume responsabilidade além da função, sem ser pedida?",
        "As pessoas buscam a opinião dela?",
        "Ela lida bem com feedback e com a pressão?",
      ] },
    ],
    indicadores: [
      { nome: "Cobertura de sucessão", como: "Posições críticas com sucessor identificado ÷ posições críticas × 100." },
      { nome: "Promoções internas", como: "Posições preenchidas por pessoas da casa ÷ posições preenchidas no período × 100." },
      { nome: "Tempo para preencher uma posição crítica", como: "Dias entre a saída e a entrada de quem assume." },
    ],
    cuidados: [
      "Decida por critérios objetivos e escritos. Idade, gênero, raça/cor ou origem não são critérios de potencial.",
      "Mantenha o mapa de sucessão restrito a quem precisa dele, e comunique ao sucessor com cuidado.",
      "Sucessão não é promessa de promoção: diga isso com clareza.",
    ],
  },
  {
    id: "inclusao", titulo: "Integrando pessoas indicadas por ONGs", icone: "inclusao",
    resumo: "Trabalhe com a ONG parceira para a contratação dar certo e permanecer.",
    objetivo: "Transformar a indicação chancelada em emprego que dura, com apoio da ONG e respeito à pessoa.",
    quando: "Em toda contratação feita pela plataforma, do envio da chancela aos primeiros 90 dias.",
    tempo: "Combinar em 1 conversa; acompanhar por 90 dias",
    etapas: [
      { titulo: "Na seleção", passos: [
        { id: "in-chancela", titulo: "Ler a chancela da ONG antes da entrevista", detalhe: "Ela traz a referência técnica e a comportamental de quem conhece a pessoa." },
        { id: "in-entrevista", titulo: "Entrevistar pelo que a vaga exige", detalhe: "Perguntas sobre o trabalho, não sobre a vida pessoal ou a situação de vulnerabilidade." },
        { id: "in-acessivel", titulo: "Garantir que a entrevista seja acessível", detalhe: "Horário, local e formato ao alcance da pessoa." },
      ] },
      { titulo: "Na contratação", passos: [
        { id: "in-ponto-focal", titulo: "Definir um ponto de contato com a ONG" },
        { id: "in-ajustes", titulo: "Combinar ajustes razoáveis com a pessoa", detalhe: "Horário, acessibilidade, ferramentas ou transporte, o que for preciso." },
        { id: "in-lgpd", titulo: "Guardar só os dados necessários", detalhe: "Dados sensíveis só com base legal e finalidade clara." },
      ] },
      { titulo: "Nos 90 dias", passos: [
        { id: "in-retornos", titulo: "Fazer retornos com a ONG aos 30, 60 e 90 dias" },
        { id: "in-feedback", titulo: "Dar feedback frequente e específico" },
        { id: "in-equipe", titulo: "Orientar a equipe a receber a pessoa com respeito", detalhe: "Sem tratar como caridade nem como exceção." },
      ] },
      { titulo: "Depois", passos: [
        { id: "in-desenvolvimento", titulo: "Incluir a pessoa no desenvolvimento e na carreira" },
        { id: "in-nova-vaga", titulo: "Voltar à ONG para novas vagas", detalhe: "Parcerias que dão certo costumam render mais contratações." },
      ] },
    ],
    modelos: [
      { titulo: "Perguntas de entrevista baseadas na vaga", itens: [
        "Conte uma tarefa parecida com a desta vaga que você já fez.",
        "Como você organiza o seu dia quando tem várias coisas a fazer?",
        "O que você precisa para começar bem aqui?",
        "Qual horário e formato de trabalho funcionam melhor para você?",
      ] },
      { titulo: "Pauta do retorno com a ONG", itens: [
        "Como a pessoa está se saindo no trabalho (entregas, pontualidade, relação com a equipe)?",
        "Há algo no ambiente ou na rotina que podemos ajustar?",
        "Que apoio a ONG pode oferecer à pessoa neste momento?",
        "O que a empresa pode fazer para a pessoa ficar e crescer?",
      ] },
    ],
    indicadores: [
      { nome: "Contratações a partir de indicações de ONGs", como: "Contratações vindas da plataforma no período (veja a aba Impacto)." },
      { nome: "Permanência aos 90 dias", como: "Pessoas contratadas que seguem na empresa aos 90 dias ÷ contratadas." },
      { nome: "Tempo até a contratação", como: "Dias entre o envio da chancela e a contratação (veja a aba Impacto)." },
    ],
    cuidados: [
      "Não pergunte nem divulgue deficiência, saúde, raça/cor, gênero ou antecedentes: a ONG já cuida dessas informações com consentimento.",
      "Não exponha a pessoa como exemplo de inclusão. Valorize o trabalho dela.",
      "Se algo der errado, converse com a ONG antes de decidir: ela conhece o contexto e pode ajudar.",
    ],
  },
];

export const AVISO_EDUCATIVO =
  "Conteúdo educativo de referência. Não substitui orientação jurídica, contábil ou de saúde e segurança do trabalho.";

/** Total de passos de um guia (base do cálculo de progresso). */
export const totalPassos = (g: Guia) => g.etapas.reduce((n, e) => n + e.passos.length, 0);
