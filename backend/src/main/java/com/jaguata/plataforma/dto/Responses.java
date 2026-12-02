package com.jaguata.plataforma.dto;

import com.jaguata.plataforma.domain.*;
import com.jaguata.plataforma.domain.enums.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** Payloads de saída. Nunca expõem entidades JPA (evita lazy loading e vazamento de campos). */
public final class Responses {
    private Responses() {
    }

    public record EmpresaResponse(UUID id, String cnpj, String razaoSocial, String cnaePrincipal,
                                  PorteEmpresa porteReceita) {
        public static EmpresaResponse from(Empresa e) {
            return new EmpresaResponse(e.getId(), e.getCnpj(), e.getRazaoSocial(), e.getCnaePrincipal(),
                    e.getPorteReceita());
        }
    }

    public record OngResponse(UUID id, String cnpj, String razaoSocial, String cnaePrincipal,
                              NivelCapacidade nivelCapacidade, boolean verified) {
        public static OngResponse from(Ong o) {
            return new OngResponse(o.getId(), o.getCnpj(), o.getRazaoSocial(), o.getCnaePrincipal(),
                    o.getNivelCapacidade(), o.isVerified());
        }
    }

    public record TagResponse(CategoriaTag categoria, String tag) {
    }

    public record CandidatoResponse(UUID id, UUID ongId, String nomeCompleto, int idade,
                                    ModeloTrabalho modeloTrabalhoPref, List<TagResponse> tags) {
        public static CandidatoResponse from(Candidato c) {
            return new CandidatoResponse(c.getId(), c.getOng().getId(), c.getNomeCompleto(), c.getIdade(),
                    c.getModeloTrabalhoPref(),
                    c.getTags().stream().map(t -> new TagResponse(t.getCategoria(), t.getTag())).toList());
        }
    }

    /** Visão da EMPRESA: mostra o cargo escolhido e o título que a ONG enxergará. */
    /**
     * Visão da EMPRESA sobre um match: só a posição no ranking, sem nota numérica e sem o critério de prioridade.
     * Assim a empresa não consegue deduzir, pela diferença de pontos, quem pertence a um grupo de vaga afirmativa.
     */
    /** Chancela da ONG: referência técnica e comportamental escrita no envio. */
    public record ChancelaResponse(String ong, String tecnica, String comportamental, java.time.OffsetDateTime em) {
        /** Nulo quando não há texto (envios antigos, candidato ainda sugerido ou anonimizado). */
        public static ChancelaResponse de(Match m) {
            if (m.getChancelaEm() == null || m.getChancelaTecnica() == null) return null;
            return new ChancelaResponse(m.getOng().getRazaoSocial(), m.getChancelaTecnica(),
                    m.getChancelaComportamental(), m.getChancelaEm());
        }
    }

    public record MatchEmpresaResponse(UUID id, UUID vagaId, String tituloVaga, UUID candidatoId,
                                       String candidatoNome, UUID ongId, Integer posicao, StatusMatch status,
                                       List<com.jaguata.plataforma.service.Motivo> motivos, ChancelaResponse chancela) {
        public static MatchEmpresaResponse from(Match m, Integer posicao) {
            List<com.jaguata.plataforma.service.Motivo> visiveis = MatchResponse.motivos(m.getScoreDetalhe()).stream()
                    .filter(x -> !"PRIORIDADE".equals(x.criterio())).toList();
            return new MatchEmpresaResponse(m.getId(), m.getVaga().getId(), m.getVaga().getTituloExibicao(),
                    m.getCandidato().getId(), m.getCandidato().getNomeCompleto(), m.getOng().getId(), posicao,
                    m.getStatus(), visiveis, ChancelaResponse.de(m));
        }
    }

    public record VagaResponse(UUID id, UUID empresaId, NivelCargo nivelCargo, String tituloExibicao,
                               TipoContrato tipoContrato, ModeloTrabalho modeloTrabalho,
                               String cepAtuacao, StatusVaga status,
                               Escolaridade escolaridadeMinima, RegimeContratacao regime, List<String> skills,
                               List<GrupoPrioritario> gruposPrioritarios, String justificativaAfirmativa,
                               List<String> responsabilidades, Integer salarioMin, Integer salarioMax,
                               Senioridade senioridade) {
        public static VagaResponse from(Vaga v) {
            return new VagaResponse(v.getId(), v.getEmpresa().getId(), v.getNivelCargo(), v.getTituloExibicao(),
                    v.getTipoContrato(), v.getModeloTrabalho(), v.getCepAtuacao(), v.getStatus(),
                    v.getEscolaridadeMinima(), v.getRegime(), List.copyOf(v.getSkills()),
                    List.copyOf(v.getGruposPrioritarios()), v.getJustificativaAfirmativa(),
                    v.listaResponsabilidades(), v.getSalarioMin(), v.getSalarioMax(), v.getSenioridade());
        }
    }

    /** Visão da ONG: apenas o título já traduzido pela Matriz de Complexidade. */
    /** @param motivos por que o candidato pontuou assim (sem gênero, raça/cor, tags ou nome de grupo). */
    public record MatchResponse(UUID id, UUID vagaId, String tituloVaga, UUID candidatoId,
                                String candidatoNome, UUID ongId, BigDecimal matchScore, StatusMatch status,
                                List<com.jaguata.plataforma.service.Motivo> motivos, DetalheVagaOng vaga,
                                ChancelaResponse chancela) {
        private static final com.fasterxml.jackson.databind.ObjectMapper JSON = new com.fasterxml.jackson.databind.ObjectMapper();

        public static MatchResponse from(Match m) {
            return new MatchResponse(m.getId(), m.getVaga().getId(), m.getVaga().getTituloExibicao(),
                    m.getCandidato().getId(), m.getCandidato().getNomeCompleto(), m.getOng().getId(),
                    m.getMatchScore(), m.getStatus(), motivos(m.getScoreDetalhe()), DetalheVagaOng.de(m.getVaga()),
                    ChancelaResponse.de(m));
        }

        private static List<com.jaguata.plataforma.service.Motivo> motivos(String json) {
            if (json == null || json.isBlank()) return List.of();
            try {
                return JSON.readValue(json, new com.fasterxml.jackson.core.type.TypeReference<>() {});
            } catch (Exception e) {
                return List.of();   // detalhe ilegível não pode derrubar a listagem
            }
        }
    }

    /** Conta de acesso vista pela administração (o hash da senha e o segredo do segundo fator nunca saem). */
    public record UsuarioAdminResponse(UUID id, String email, PapelUsuario papel, String entidade, String cnpj,
                                       boolean emailVerificado, boolean totpAtivo, boolean suspenso,
                                       java.time.OffsetDateTime suspensoEm, String suspensoMotivo,
                                       long sessoesAtivas, java.time.OffsetDateTime criadaEm) {
    }

    public record AdminOngResponse(UUID id, String cnpj, String razaoSocial, String cnaePrincipal,
                                   NivelCapacidade nivelCapacidade, String cep, boolean verified,
                                   java.time.OffsetDateTime createdAt) {
        public static AdminOngResponse from(Ong o) {
            return new AdminOngResponse(o.getId(), o.getCnpj(), o.getRazaoSocial(), o.getCnaePrincipal(),
                    o.getNivelCapacidade(), o.getCep(), o.isVerified(), o.getCreatedAt());
        }
    }

    public record ResumoResponse(long empresas, long ongs, long ongsVerificadas, long ongsPendentes,
                                 long candidatos, long vagasAbertas,
                                 java.util.Map<StatusMatch, Long> matchesPorStatus) {
    }

    /** Dados públicos do CNPJ (sem quadro societário) para pré-visualização no cadastro. */
    public record ConsultaCnpjResponse(String cnpj, String razaoSocial, String nomeFantasia, String cnaePrincipal,
                                       PorteEmpresa porte, boolean ativa, String situacao, String cep,
                                       String logradouro, String bairro, String municipio, String uf,
                                       String naturezaJuridica, boolean entidadeSemFinsLucrativos) {
        public static ConsultaCnpjResponse from(com.jaguata.plataforma.integracao.DadosCnpj d) {
            return new ConsultaCnpjResponse(d.cnpj(), d.razaoSocial(), d.nomeFantasia(), d.cnaePrincipal(), d.porte(),
                    d.ativa(), d.situacao(), d.cep(), d.logradouro(), d.bairro(), d.municipio(), d.uf(),
                    d.naturezaJuridica(), d.entidadeSemFinsLucrativos());
        }
    }

    public record ConsultaCepResponse(String cep, String logradouro, String bairro, String cidade, String uf,
                                      double lat, double lng, String precisao) {
        public static ConsultaCepResponse from(com.jaguata.plataforma.integracao.Localizacao l) {
            return new ConsultaCepResponse(l.cep(), l.logradouro(), l.bairro(), l.cidade(), l.uf(), l.lat(), l.lng(),
                    l.precisao().name());
        }
    }

    public record TokenResponse(String accessToken, String tokenType, long expiresInSeconds,
                                String refreshToken, long refreshExpiresInSeconds) {
        public static TokenResponse de(com.jaguata.plataforma.service.AuthService.Tokens t) {
            return new TokenResponse(t.accessToken(), "Bearer", t.expiresInSeconds(), t.refreshToken(), t.refreshExpiresInSeconds());
        }
    }

    public record PaginaResponse<T>(List<T> itens, long total, int pagina, int tamanho) {
        public static <T> PaginaResponse<T> de(org.springframework.data.domain.Page<T> p) {
            return new PaginaResponse<>(p.getContent(), p.getTotalElements(), p.getNumber(), p.getSize());
        }
    }

    /** Cópia dos dados de acesso da conta (direito de acesso do titular). Nunca inclui hash de senha ou tokens. */
    public record ContaDadosResponse(UUID id, String email, PapelUsuario papel, boolean emailVerificado,
                                     java.time.OffsetDateTime criadaEm, String termosVersao,
                                     java.time.OffsetDateTime termosAceitosEm, java.time.OffsetDateTime senhaAlteradaEm,
                                     long sessoesAtivas, EmpresaResponse empresa, OngResponse ong,
                                     boolean notificacoesEmail, boolean notifSugestoes, boolean notifAndamento,
                                     boolean notifResumoDiario, boolean termosPendentes) {
        public static ContaDadosResponse de(Usuario u, Empresa e, Ong o, long sessoes) {
            return new ContaDadosResponse(u.getId(), u.getEmail(), u.getPapel(), u.isEmailVerificado(), u.getCreatedAt(),
                    u.getTermosVersao(), u.getTermosAceitosEm(), u.getSenhaAlteradaEm(), sessoes,
                    e == null ? null : EmpresaResponse.from(e), o == null ? null : OngResponse.from(o),
                    u.isNotificacoesEmail(), u.isNotifSugestoes(), u.isNotifAndamento(), u.isNotifResumoDiario(),
                    !com.jaguata.plataforma.conta.Termos.VERSAO.equals(u.getTermosVersao()));
        }
    }

    /** Cadastro completo, só para a ONG dona (preenche o formulário de edição). Nunca vai para empresas. */
    public record CandidatoEdicaoResponse(UUID id, String nomeCompleto, java.time.LocalDate dataNascimento, String cep,
                                          ModeloTrabalho modeloTrabalhoPref, Escolaridade escolaridade, Genero genero,
                                          RacaCor racaCor, List<RegimeContratacao> regimes, List<TagResponse> tags) {
        public static CandidatoEdicaoResponse from(Candidato c) {
            return new CandidatoEdicaoResponse(c.getId(), c.getNomeCompleto(), c.getDataNascimento(), c.getCep(),
                    c.getModeloTrabalhoPref(), c.getEscolaridade(), c.getGenero(), c.getRacaCor(),
                    List.copyOf(c.getRegimes()),
                    c.getTags().stream().map(t -> new TagResponse(t.getCategoria(), t.getTag())).toList());
        }
    }

    /** Item da lista de candidatos da ONG (sem dados de localização exata). */
    public record CandidatoResumoResponse(UUID id, String nomeCompleto, int idade, ModeloTrabalho modeloTrabalhoPref,
                                          List<TagResponse> tags, java.time.OffsetDateTime cadastradoEm,
                                          String consentimentoVersao, Escolaridade escolaridade,
                                          List<RegimeContratacao> regimes) {
        public static CandidatoResumoResponse from(Candidato c) {
            return new CandidatoResumoResponse(c.getId(), c.getNomeCompleto(), c.getIdade(), c.getModeloTrabalhoPref(),
                    c.getTags().stream().map(t -> new TagResponse(t.getCategoria(), t.getTag())).toList(),
                    c.getCreatedAt(), c.getConsentimentoVersao(), c.getEscolaridade(), List.copyOf(c.getRegimes()));
        }
    }

    /** Exportação completa dos dados de um candidato (LGPD, art. 18, II e V). */
    public record CandidatoExportacaoResponse(UUID id, UUID ongId, String nomeCompleto, java.time.LocalDate dataNascimento,
                                              String cep, double lat, double lng, ModeloTrabalho modeloTrabalhoPref,
                                              Escolaridade escolaridade, Genero genero, RacaCor racaCor,
                                              List<RegimeContratacao> regimes,
                                              List<TagResponse> tags, java.time.OffsetDateTime cadastradoEm,
                                              java.time.OffsetDateTime consentimentoEm, String consentimentoVersao,
                                              List<ParticipacaoResponse> participacoes) {
    }

    public record ParticipacaoResponse(String vaga, StatusMatch status, BigDecimal score,
                                       java.time.OffsetDateTime desde, java.time.OffsetDateTime atualizadoEm,
                                       String chancelaTecnica, String chancelaComportamental) {
    }

    public record AuditoriaResponse(UUID id, java.time.OffsetDateTime quando, UUID usuarioId, String papel, String acao,
                                    String entidade, UUID entidadeId, String detalhe) {
        public static AuditoriaResponse from(Auditoria a) {
            return new AuditoriaResponse(a.getId(), a.getQuando(), a.getUsuarioId(), a.getPapel(), a.getAcao(),
                    a.getEntidade(), a.getEntidadeId(), a.getDetalhe());
        }
    }

    /** Resultado do registro: id da empresa ou da ONG criada (o login é feito em seguida). */
    public record RegistroResponse(UUID entidadeId, String email, PapelUsuario papel, boolean verificacaoPendente) {
    }

    /** Item do cardápio com o template do cargo: responsabilidades sugeridas e faixa salarial de referência. */
    public record CargoResponse(NivelCargo codigo, String rotulo, List<String> responsabilidades,
                                int salarioMin, int salarioMax, int limiteMin, int limiteMax,
                                List<SenioridadeResponse> senioridades) {
        public static CargoResponse de(NivelCargo c) {
            var t = com.jaguata.plataforma.domain.CatalogoCargos.de(c);
            // Analista traz um template por senioridade (os campos de cima são os do nível padrão, Pleno)
            List<SenioridadeResponse> sens = c != NivelCargo.ANALISTA ? List.of()
                    : java.util.Arrays.stream(Senioridade.values()).map(s -> SenioridadeResponse.de(c, s)).toList();
            return new CargoResponse(c, c.getRotulo(), t.responsabilidades(), t.salarioMin(), t.salarioMax(),
                    com.jaguata.plataforma.domain.CatalogoCargos.limiteInferior(c), com.jaguata.plataforma.domain.CatalogoCargos.limiteSuperior(c), sens);
        }
    }

    /** Template de uma senioridade do Analista. */
    public record SenioridadeResponse(Senioridade codigo, String rotulo, List<String> responsabilidades,
                                      int salarioMin, int salarioMax, int limiteMin, int limiteMax) {
        public static SenioridadeResponse de(NivelCargo c, Senioridade s) {
            var t = com.jaguata.plataforma.domain.CatalogoCargos.de(c, s);
            return new SenioridadeResponse(s, s.getRotulo(), t.responsabilidades(), t.salarioMin(), t.salarioMax(),
                    com.jaguata.plataforma.domain.CatalogoCargos.limiteInferior(c, s), com.jaguata.plataforma.domain.CatalogoCargos.limiteSuperior(c, s));
        }
    }

    /**
     * Visão da ONG sobre a vaga: responsabilidades e faixa salarial. Em vaga rebaixada pela Matriz de Complexidade
     * (Diretor/CEO de micro e pequena empresa), a ONG vê o template e o teto salarial de Gerente, nunca o de Diretor/CEO.
     */
    public record DetalheVagaOng(List<String> responsabilidades, Integer salarioMin, Integer salarioMax) {
        public static DetalheVagaOng de(Vaga v) {
            if (v.rebaixada()) {
                var gerente = com.jaguata.plataforma.domain.CatalogoCargos.de(NivelCargo.GERENTE);
                Integer min = v.getSalarioMin() == null ? null : Math.min(v.getSalarioMin(), gerente.salarioMax());
                Integer max = v.getSalarioMax() == null ? null : Math.min(v.getSalarioMax(), gerente.salarioMax());
                return new DetalheVagaOng(gerente.responsabilidades(), min, max);
            }
            return new DetalheVagaOng(v.listaResponsabilidades(), v.getSalarioMin(), v.getSalarioMax());
        }
    }
}
