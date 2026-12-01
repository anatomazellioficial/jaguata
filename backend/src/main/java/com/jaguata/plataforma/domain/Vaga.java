package com.jaguata.plataforma.domain;

import com.jaguata.plataforma.domain.enums.*;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcType;
import org.hibernate.dialect.PostgreSQLEnumJdbcType;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "vagas")
@Getter
@Setter
@NoArgsConstructor
public class Vaga {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "empresa_id", nullable = false)
    private Empresa empresa;

    /** Cargo escolhido pela empresa a partir do cardápio fechado. */
    @NotNull
    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "nivel_cargo", nullable = false)
    private NivelCargo nivelCargo;

    /** Título visto pela ONG (Matriz de Complexidade). Calculado no backend. */
    @Column(name = "titulo_exibicao", nullable = false, length = 80)
    private String tituloExibicao;

    @NotNull
    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "tipo_contrato", nullable = false)
    private TipoContrato tipoContrato;

    @NotNull
    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "modelo_trabalho", nullable = false)
    private ModeloTrabalho modeloTrabalho;

    @NotBlank
    @Pattern(regexp = "\\d{8}")
    @Column(name = "cep_atuacao", nullable = false, length = 8)
    private String cepAtuacao;

    @DecimalMin("-90") @DecimalMax("90")
    @Column(nullable = false)
    private double lat;

    @DecimalMin("-180") @DecimalMax("180")
    @Column(nullable = false)
    private double lng;

    @NotNull
    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(nullable = false)
    private StatusVaga status = StatusVaga.ABERTA;

    /** Formação mínima desejada (opcional). */
    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "escolaridade_minima")
    private Escolaridade escolaridadeMinima;

    /** Regime de contratação (opcional: sem valor = qualquer). */
    @Enumerated(EnumType.STRING)
    @JdbcType(PostgreSQLEnumJdbcType.class)
    @Column(name = "regime")
    private RegimeContratacao regime;

    /** Habilidades desejadas (texto livre curto, comparadas sem acento e sem diferenciar maiúsculas). */
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "vaga_skills", joinColumns = @JoinColumn(name = "vaga_id"))
    @Column(name = "skill", nullable = false, length = 80)
    private Set<String> skills = new LinkedHashSet<>();

    /** Vaga afirmativa: grupos priorizados (só aumentam a pontuação; ninguém é excluído). */
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "vaga_grupos", joinColumns = @JoinColumn(name = "vaga_id"))
    @Enumerated(EnumType.STRING)
    @Column(name = "grupo", nullable = false)
    private Set<GrupoPrioritario> gruposPrioritarios = new LinkedHashSet<>();

    /** Obrigatória quando há grupos prioritários: documenta a ação afirmativa. */
    @Column(name = "justificativa_afirmativa", length = 500)
    private String justificativaAfirmativa;

    /** Só para ANALISTA (Júnior, Pleno ou Sênior); nulo nos demais cargos. */
    @Enumerated(EnumType.STRING)
    @Column(name = "senioridade", length = 10)
    private Senioridade senioridade;

    /** Responsabilidades escolhidas no template do cargo, uma por linha. */
    @Column(name = "responsabilidades", columnDefinition = "TEXT")
    private String responsabilidades;

    /** Faixa salarial mensal em reais (opcional; os dois juntos ou nenhum). */
    @Column(name = "salario_min")
    private Integer salarioMin;

    @Column(name = "salario_max")
    private Integer salarioMax;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @OneToMany(mappedBy = "vaga")
    private List<Match> matches = new ArrayList<>();

    @PrePersist
    void onCreate() {
        createdAt = OffsetDateTime.now();
        aplicarMatrizDeComplexidade();
    }

    @PreUpdate
    void onUpdate() {
        aplicarMatrizDeComplexidade();
    }

    public List<String> listaResponsabilidades() {
        if (responsabilidades == null || responsabilidades.isBlank()) return List.of();
        return List.of(responsabilidades.split("\n"));
    }

    public void definirResponsabilidades(List<String> itens) {
        this.responsabilidades = itens == null || itens.isEmpty() ? null : String.join("\n", itens);
    }

    /** A vaga aparece à ONG rebaixada (Matriz de Complexidade): o título exibido difere do cargo escolhido. */
    public boolean rebaixada() {
        return (nivelCargo == NivelCargo.DIRETOR || nivelCargo == NivelCargo.CEO)
                && !nivelCargo.getRotulo().equals(tituloExibicao);
    }

    private void aplicarMatrizDeComplexidade() {
        if (empresa != null && nivelCargo != null) {
            String base = nivelCargo.tituloExibicaoPara(empresa.getPorteReceita());
            tituloExibicao = nivelCargo == NivelCargo.ANALISTA && senioridade != null
                    ? base + " " + senioridade.getRotulo() : base;
        }
    }
}
