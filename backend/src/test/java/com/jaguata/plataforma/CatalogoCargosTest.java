package com.jaguata.plataforma;

import com.jaguata.plataforma.domain.CatalogoCargos;
import com.jaguata.plataforma.domain.Vaga;
import com.jaguata.plataforma.domain.enums.NivelCargo;
import com.jaguata.plataforma.domain.enums.Senioridade;
import com.jaguata.plataforma.dto.Responses.DetalheVagaOng;
import com.jaguata.plataforma.exception.RegraNegocioException;
import com.jaguata.plataforma.service.VagaService;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

/** Templates do cardápio: responsabilidades, faixa salarial e a visão da ONG sob a Matriz de Complexidade. */
class CatalogoCargosTest {

    @Test
    void todoCargoDoCardapioTemTemplateCoerente() {
        for (NivelCargo c : NivelCargo.values()) {
            var t = CatalogoCargos.de(c);
            assertNotNull(t, c + " sem template");
            assertFalse(t.responsabilidades().isEmpty(), c + " sem responsabilidades");
            assertTrue(t.responsabilidades().size() <= 10, c + " com itens demais para o limite da API");
            assertTrue(t.salarioMin() > 0 && t.salarioMin() < t.salarioMax(), c + " com faixa incoerente");
            assertTrue(CatalogoCargos.limiteInferior(c) <= t.salarioMin());
            assertTrue(CatalogoCargos.limiteSuperior(c) >= t.salarioMax());
        }
    }

    @Test
    void faixasCrescemComAHierarquia() {
        NivelCargo[] ordem = {NivelCargo.ASSISTENTE, NivelCargo.ANALISTA, NivelCargo.COORDENADOR, NivelCargo.GERENTE,
                NivelCargo.DIRETOR, NivelCargo.CEO};
        for (int i = 1; i < ordem.length; i++) {
            assertTrue(CatalogoCargos.de(ordem[i]).salarioMin() > CatalogoCargos.de(ordem[i - 1]).salarioMin(),
                    ordem[i] + " deveria ter piso maior que " + ordem[i - 1]);
        }
    }

    @Test
    void responsabilidadesVaziasViramTodasAsDoTemplate() {
        var template = CatalogoCargos.de(NivelCargo.ANALISTA).responsabilidades();
        assertEquals(template, VagaService.validarResponsabilidades(NivelCargo.ANALISTA, null));
        assertEquals(template, VagaService.validarResponsabilidades(NivelCargo.ANALISTA, List.of()));
    }

    @Test
    void subconjuntoPreservaAOrdemEIgnoraCaixaEAcento() {
        var template = CatalogoCargos.de(NivelCargo.GERENTE).responsabilidades();
        var escolhidas = List.of(template.get(2).toUpperCase(), template.get(0));
        assertEquals(List.of(template.get(0), template.get(2)),
                VagaService.validarResponsabilidades(NivelCargo.GERENTE, escolhidas));
    }

    @Test
    void textoForaDoTemplateOuDeOutroCargoEhRecusado() {
        assertThrows(RegraNegocioException.class,
                () -> VagaService.validarResponsabilidades(NivelCargo.ANALISTA, List.of("Fazer qualquer coisa")));
        String deDiretor = CatalogoCargos.de(NivelCargo.DIRETOR).responsabilidades().get(0);
        assertThrows(RegraNegocioException.class,
                () -> VagaService.validarResponsabilidades(NivelCargo.ASSISTENTE, List.of(deDiretor)));
    }

    @Test
    void faixaSalarialEhOpcionalMasCompletaCoerenteEDentroDaFolga() {
        assertDoesNotThrow(() -> VagaService.validarSalario(NivelCargo.ANALISTA, null, null));
        assertDoesNotThrow(() -> VagaService.validarSalario(NivelCargo.ANALISTA, 3500, 6000));
        assertThrows(RegraNegocioException.class, () -> VagaService.validarSalario(NivelCargo.ANALISTA, 3500, null));
        assertThrows(RegraNegocioException.class, () -> VagaService.validarSalario(NivelCargo.ANALISTA, null, 6000));
        assertThrows(RegraNegocioException.class, () -> VagaService.validarSalario(NivelCargo.ANALISTA, 6000, 3500));
        // erro de digitação (zero a mais) e valor irrisório são barrados pela folga em torno da referência
        assertThrows(RegraNegocioException.class, () -> VagaService.validarSalario(NivelCargo.ANALISTA, 3000, 60000));
        assertThrows(RegraNegocioException.class, () -> VagaService.validarSalario(NivelCargo.ANALISTA, 300, 600));
        // a folga é inclusiva nas bordas
        int piso = CatalogoCargos.limiteInferior(NivelCargo.ANALISTA);
        int teto = CatalogoCargos.limiteSuperior(NivelCargo.ANALISTA);
        assertDoesNotThrow(() -> VagaService.validarSalario(NivelCargo.ANALISTA, piso, teto));
        assertThrows(RegraNegocioException.class, () -> VagaService.validarSalario(NivelCargo.ANALISTA, piso - 1, teto));
        assertThrows(RegraNegocioException.class, () -> VagaService.validarSalario(NivelCargo.ANALISTA, piso, teto + 1));
    }

    @Test
    void analistaTemTemplateEFaixaDistintosPorSenioridadeEOsDemaisCargosIgnoramNoCampo() {
        var jr = CatalogoCargos.de(NivelCargo.ANALISTA, Senioridade.JUNIOR);
        var pl = CatalogoCargos.de(NivelCargo.ANALISTA, Senioridade.PLENO);
        var sr = CatalogoCargos.de(NivelCargo.ANALISTA, Senioridade.SENIOR);
        assertTrue(jr.salarioMax() <= pl.salarioMin() && pl.salarioMax() <= sr.salarioMin(), "as faixas devem crescer sem sobrepor");
        assertNotEquals(jr.responsabilidades(), sr.responsabilidades());
        assertEquals(pl, CatalogoCargos.de(NivelCargo.ANALISTA));                         // sem senioridade = Pleno
        assertEquals(pl, CatalogoCargos.de(NivelCargo.ANALISTA, null));
        assertEquals(CatalogoCargos.de(NivelCargo.GERENTE), CatalogoCargos.de(NivelCargo.GERENTE, Senioridade.JUNIOR));
    }

    @Test
    void validacaoDeFaixaEResponsabilidadeConsideraASenioridade() {
        assertDoesNotThrow(() -> VagaService.validarSalario(NivelCargo.ANALISTA, Senioridade.SENIOR, 9000, 9500));
        assertThrows(RegraNegocioException.class, () -> VagaService.validarSalario(NivelCargo.ANALISTA, Senioridade.JUNIOR, 9000, 9500));
        var deSenior = CatalogoCargos.de(NivelCargo.ANALISTA, Senioridade.SENIOR).responsabilidades().get(0);
        assertDoesNotThrow(() -> VagaService.validarResponsabilidades(NivelCargo.ANALISTA, Senioridade.SENIOR, List.of(deSenior)));
        assertThrows(RegraNegocioException.class,
                () -> VagaService.validarResponsabilidades(NivelCargo.ANALISTA, Senioridade.JUNIOR, List.of(deSenior)));
    }

    // ---------------------------------------------------------------- visão da ONG
    private static Vaga vaga(NivelCargo cargo, String tituloExibicao, Integer min, Integer max, List<String> resp) {
        Vaga v = new Vaga();
        v.setNivelCargo(cargo);
        v.setTituloExibicao(tituloExibicao);
        v.setSalarioMin(min);
        v.setSalarioMax(max);
        v.definirResponsabilidades(resp);
        return v;
    }

    @Test
    void ongVeOsDadosDaVagaComumSemAlteracao() {
        var resp = CatalogoCargos.de(NivelCargo.ANALISTA).responsabilidades().subList(0, 2);
        var d = DetalheVagaOng.de(vaga(NivelCargo.ANALISTA, "Analista", 4000, 6500, resp));
        assertEquals(resp, d.responsabilidades());
        assertEquals(4000, d.salarioMin());
        assertEquals(6500, d.salarioMax());
    }

    @Test
    void vagaRebaixadaMostraAOngOTemplateETetoDeGerenteNuncaODeDiretor() {
        var diretor = vaga(NivelCargo.DIRETOR, "Coordenador/Gerente", 20000, 30000,
                CatalogoCargos.de(NivelCargo.DIRETOR).responsabilidades());
        assertTrue(diretor.rebaixada());
        var d = DetalheVagaOng.de(diretor);
        var gerente = CatalogoCargos.de(NivelCargo.GERENTE);
        assertEquals(gerente.responsabilidades(), d.responsabilidades());
        assertEquals(gerente.salarioMax(), d.salarioMin());
        assertEquals(gerente.salarioMax(), d.salarioMax());
        assertNull(DetalheVagaOng.de(vaga(NivelCargo.CEO, "Coordenador/Gerente", null, null, null)).salarioMin());
    }

    @Test
    void diretorDeEmpresaGrandeNaoEhRebaixado() {
        assertFalse(vaga(NivelCargo.DIRETOR, "Diretor", 20000, 30000, null).rebaixada());
        assertEquals(30000, DetalheVagaOng.de(vaga(NivelCargo.DIRETOR, "Diretor", 20000, 30000, null)).salarioMax());
    }
}
