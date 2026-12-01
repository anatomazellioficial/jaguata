package com.jaguata.plataforma.service;

import com.jaguata.plataforma.domain.Ong;
import com.jaguata.plataforma.domain.enums.NivelCapacidade;
import com.jaguata.plataforma.exception.RecursoNaoEncontradoException;
import com.jaguata.plataforma.repository.CandidatoRepository;
import com.jaguata.plataforma.repository.OngRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Classificação de capacidade (banda) da ONG pelo volume do banco de talentos. É recalculada a cada cadastro,
 * anonimização ou exclusão de candidato, e o nível pesa na distribuição das vagas em lote (ONGs menores primeiro).
 */
@Service
public class NivelCapacidadeService {

    public record Capacidade(NivelCapacidade nivel, long candidatosAtivos, NivelCapacidade proximoNivel, Long faltamParaProximo,
                             int nivel2Minimo, int nivel3Minimo) {
    }

    private final OngRepository ongs;
    private final CandidatoRepository candidatos;
    private final int nivel2Minimo;
    private final int nivel3Minimo;

    public NivelCapacidadeService(OngRepository ongs, CandidatoRepository candidatos,
                                  @Value("${app.ong.nivel-2-minimo:" + NivelCapacidade.PADRAO_NIVEL_2 + "}") int nivel2Minimo,
                                  @Value("${app.ong.nivel-3-minimo:" + NivelCapacidade.PADRAO_NIVEL_3 + "}") int nivel3Minimo) {
        this.ongs = ongs;
        this.candidatos = candidatos;
        this.nivel2Minimo = nivel2Minimo;
        this.nivel3Minimo = nivel3Minimo;
    }

    /** Recalcula e grava o nível da ONG (só escreve se mudou). Roda na transação de quem chama. */
    @Transactional
    public NivelCapacidade recalcular(UUID ongId) {
        Ong ong = ongs.findById(ongId).orElseThrow(() -> new RecursoNaoEncontradoException("ONG", ongId));
        NivelCapacidade novo = NivelCapacidade.paraVolume(candidatos.countByOngIdAndAnonimizadoEmIsNull(ongId), nivel2Minimo, nivel3Minimo);
        if (ong.getNivelCapacidade() != novo) {
            ong.setNivelCapacidade(novo);
            ongs.save(ong);
        }
        return novo;
    }

    @Transactional(readOnly = true)
    public Capacidade consultar(UUID ongId) {
        Ong ong = ongs.findById(ongId).orElseThrow(() -> new RecursoNaoEncontradoException("ONG", ongId));
        long ativos = candidatos.countByOngIdAndAnonimizadoEmIsNull(ongId);
        NivelCapacidade nivel = ong.getNivelCapacidade();
        NivelCapacidade proximo = nivel == NivelCapacidade.NIVEL_1 ? NivelCapacidade.NIVEL_2
                : nivel == NivelCapacidade.NIVEL_2 ? NivelCapacidade.NIVEL_3 : null;
        Long faltam = proximo == null ? null : Math.max(0, (proximo == NivelCapacidade.NIVEL_2 ? nivel2Minimo : nivel3Minimo) - ativos);
        return new Capacidade(nivel, ativos, proximo, faltam, nivel2Minimo, nivel3Minimo);
    }
}
