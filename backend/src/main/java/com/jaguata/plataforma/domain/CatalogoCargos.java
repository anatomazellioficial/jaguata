package com.jaguata.plataforma.domain;

import com.jaguata.plataforma.domain.enums.NivelCargo;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/**
 * Templates do cardápio: ao escolher o cargo, a empresa recebe uma lista de responsabilidades (que ela marca e
 * desmarca, sem texto livre) e uma faixa salarial de referência (mensal, em reais, regime CLT).
 *
 * <p>As faixas são <b>referências de mercado para pequenas e médias empresas</b>, não tabela oficial: servem de
 * ponto de partida e de trava contra erros de digitação. Revise-as periodicamente com a área de RH/pesquisa
 * salarial (por isso ficam num lugar só).
 */
public final class CatalogoCargos {

    /** @param salarioMin piso de referência (R$/mês); @param salarioMax teto de referência (R$/mês). */
    public record Template(List<String> responsabilidades, int salarioMin, int salarioMax) {
    }

    /** A faixa informada pela empresa pode sair da referência, mas só até esta folga (metade do piso, o dobro do teto). */
    public static final double FOLGA_INFERIOR = 0.5;
    public static final double FOLGA_SUPERIOR = 2.0;

    private static final Map<NivelCargo, Template> TEMPLATES = new EnumMap<>(NivelCargo.class);

    static {
        TEMPLATES.put(NivelCargo.APRENDIZ, new Template(List.of(
                "Acompanhar e apoiar as rotinas da área sob orientação de um tutor",
                "Aprender os processos e ferramentas da empresa durante a formação teórica e prática",
                "Executar tarefas administrativas ou operacionais simples",
                "Participar das atividades de capacitação do programa de aprendizagem"), 800, 1600));
        TEMPLATES.put(NivelCargo.ESTAGIARIO, new Template(List.of(
                "Apoiar a equipe nas atividades relacionadas ao curso (técnico ou superior)",
                "Executar tarefas definidas pelo supervisor de estágio",
                "Registrar e organizar informações e documentos da área",
                "Participar de reuniões e treinamentos de desenvolvimento"), 1000, 2500));
        TEMPLATES.put(NivelCargo.TRAINEE, new Template(List.of(
                "Rodar o programa de rodízio entre áreas para conhecer o negócio",
                "Conduzir projetos de melhoria com acompanhamento de um mentor",
                "Apresentar resultados e aprendizados à liderança",
                "Desenvolver competências para assumir posições de liderança"), 2500, 4500));
        TEMPLATES.put(NivelCargo.ASSISTENTE, new Template(List.of(
                "Executar as rotinas operacionais e administrativas da área",
                "Atender clientes, fornecedores ou colegas e registrar as demandas",
                "Manter cadastros, planilhas e documentos atualizados",
                "Apoiar analistas e coordenadores nas entregas do dia a dia"), 1800, 3200));
        TEMPLATES.put(NivelCargo.ANALISTA, new Template(List.of(
                "Analisar dados e processos da área e propor melhorias",
                "Produzir relatórios e indicadores para a tomada de decisão",
                "Conduzir projetos e rotinas com autonomia",
                "Orientar assistentes e estagiários nas atividades da área"), 3000, 7500));
        TEMPLATES.put(NivelCargo.COORDENADOR, new Template(List.of(
                "Coordenar a rotina e a distribuição de tarefas da equipe",
                "Acompanhar metas, prazos e qualidade das entregas",
                "Dar feedback e desenvolver as pessoas da equipe",
                "Reportar resultados e necessidades à gerência"), 6000, 11000));
        TEMPLATES.put(NivelCargo.GERENTE, new Template(List.of(
                "Definir o planejamento e as metas da área",
                "Gerir orçamento, indicadores e resultados",
                "Liderar coordenadores e a equipe, com foco em retenção e sucessão",
                "Alinhar a área com a diretoria e com as demais áreas"), 9000, 18000));
        TEMPLATES.put(NivelCargo.DIRETOR, new Template(List.of(
                "Definir a estratégia e os resultados da diretoria",
                "Responder pelo orçamento e pelos indicadores globais da área",
                "Liderar gerentes e construir o pipeline de liderança",
                "Representar a empresa perante clientes, parceiros e conselho"), 15000, 35000));
        TEMPLATES.put(NivelCargo.CEO, new Template(List.of(
                "Responder pelos resultados e pela estratégia da empresa",
                "Liderar a diretoria e a cultura organizacional",
                "Cuidar do relacionamento com sócios, investidores e conselho",
                "Decidir sobre investimentos, parcerias e expansão"), 25000, 80000));
    }

    private CatalogoCargos() {
    }

    public static Template de(NivelCargo cargo) {
        return TEMPLATES.get(cargo);
    }

    /** Limites aceitos para a faixa informada pela empresa (referência com folga). */
    public static int limiteInferior(NivelCargo cargo) {
        return (int) Math.floor(de(cargo).salarioMin() * FOLGA_INFERIOR);
    }

    public static int limiteSuperior(NivelCargo cargo) {
        return (int) Math.ceil(de(cargo).salarioMax() * FOLGA_SUPERIOR);
    }
}
