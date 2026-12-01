package com.jaguata.plataforma.domain.enums;

/** Nível de senioridade do Analista (o cardápio traz "Analista (Júnior, Pleno e Sênior)"). Só vale para esse cargo. */
public enum Senioridade {
    JUNIOR("Júnior"), PLENO("Pleno"), SENIOR("Sênior");

    /** Quando a vaga de Analista não informa a senioridade, assume o nível intermediário. */
    public static final Senioridade PADRAO = PLENO;

    private final String rotulo;

    Senioridade(String rotulo) {
        this.rotulo = rotulo;
    }

    public String getRotulo() {
        return rotulo;
    }
}
