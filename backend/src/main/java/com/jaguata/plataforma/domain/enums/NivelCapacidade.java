package com.jaguata.plataforma.domain.enums;

/**
 * Banda da ONG, pelo volume do banco de talentos (candidatos ativos, sem os anonimizados). É calculada pelo sistema;
 * a ONG não escolhe. Os limiares são configuráveis (app.ong.nivel-2-minimo e app.ong.nivel-3-minimo).
 */
public enum NivelCapacidade {
    NIVEL_1("Nível 1"), NIVEL_2("Nível 2"), NIVEL_3("Nível 3");

    public static final int PADRAO_NIVEL_2 = 50;
    public static final int PADRAO_NIVEL_3 = 200;

    private final String rotulo;

    NivelCapacidade(String rotulo) {
        this.rotulo = rotulo;
    }

    public String getRotulo() {
        return rotulo;
    }

    /** Nível 3 a partir de {@code nivel3Minimo} candidatos ativos; Nível 2 a partir de {@code nivel2Minimo}; senão, Nível 1. */
    public static NivelCapacidade paraVolume(long candidatosAtivos, int nivel2Minimo, int nivel3Minimo) {
        if (candidatosAtivos >= nivel3Minimo) return NIVEL_3;
        if (candidatosAtivos >= nivel2Minimo) return NIVEL_2;
        return NIVEL_1;
    }
}
