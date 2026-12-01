import { describe, expect, it } from "vitest";
import { CARGOS, EXEMPLO_CANDIDATO, EXEMPLO_VAGA, PASSOS, cargoDe, estadoInicial, paraCargo, pontuar, sugerir, visaoOng, type Cand, type VagaDemo } from "./dados";

const vaga: VagaDemo = { id: "v1", ...EXEMPLO_VAGA };
const cand = (c: Partial<Cand> = {}): Cand => ({ id: "x", ...EXEMPLO_CANDIDATO, ...c });

describe("protótipo: motor de pontuação", () => {
  it("os pesos somam 100 e a nota é a soma dos critérios", () => {
    const r = pontuar(cand(), vaga);
    expect(r.motivos.reduce((a, m) => a + m.maximo, 0)).toBe(100);
    expect(r.score).toBe(r.motivos.reduce((a, m) => a + m.pontos, 0));
  });

  it("vaga afirmativa só dá os 10 pontos a quem é de um grupo priorizado; vaga comum dá a todos", () => {
    const prio = (c: Cand, v: VagaDemo) => pontuar(c, v).motivos.find((m) => m.criterio === "Vaga afirmativa")!.pontos;
    expect(prio(cand({ grupos: ["Pessoas negras"] }), vaga)).toBe(10);
    expect(prio(cand({ grupos: [] }), vaga)).toBe(0);
    expect(prio(cand({ grupos: [] }), { ...vaga, afirmativa: false })).toBe(10);
  });

  it("sem ONG verificada não há sugestões; verificada, quem está além de 20 km fica de fora", () => {
    const e = estadoInicial();
    expect(sugerir(e, vaga)).toEqual([]);
    const s = sugerir({ ...e, ongVerificada: true }, vaga);
    expect(s.length).toBe(e.candidatos.filter((c) => c.km <= 20).length);
    expect(s.map((m) => m.posicao)).toEqual(s.map((_, i) => i + 1));
    expect(s.every((m, i) => i === 0 || s[i - 1].score >= m.score)).toBe(true);
  });

  it("o roteiro tem 8 passos e nenhum começa concluído", () => {
    expect(PASSOS).toHaveLength(8);
    expect(PASSOS.some((p) => p.feito(estadoInicial()))).toBe(false);
  });

  it("cada cargo do cardápio traz responsabilidades e faixa coerente, e escolher o cargo carrega o template", () => {
    expect(CARGOS).toHaveLength(9);
    for (const c of CARGOS) {
      expect(c.responsabilidades.length).toBeGreaterThan(0);
      expect(c.salarioMin).toBeGreaterThan(0);
      expect(c.salarioMin).toBeLessThan(c.salarioMax);
    }
    const v = paraCargo("ANALISTA");
    expect(v.titulo).toBe("Analista Pleno");                                          // Analista tem três níveis; Pleno é o padrão
    expect(v.responsabilidades).toEqual(cargoDe("ANALISTA").responsabilidades);
    expect(v.responsabilidades).not.toBe(cargoDe("ANALISTA").responsabilidades);   // cópia: marcar/desmarcar não altera o catálogo
    expect([v.salarioMin, v.salarioMax]).toEqual([4000, 6500]);
    const jr = paraCargo("ANALISTA", "JUNIOR"); const sr = paraCargo("ANALISTA", "SENIOR");
    expect([jr.titulo, jr.salarioMin, jr.salarioMax]).toEqual(["Analista Júnior", 2500, 4000]);
    expect([sr.titulo, sr.salarioMin, sr.salarioMax]).toEqual(["Analista Sênior", 6500, 10000]);
    expect(paraCargo("GERENTE", "JUNIOR").senioridade).toBeUndefined();            // só o Analista tem senioridade
  });

  it("a ONG vê Diretor e CEO da empresa ME como Coordenador/Gerente, com o teto de Gerente", () => {
    const diretor: VagaDemo = { ...vaga, ...paraCargo("DIRETOR"), salarioMin: 20000, salarioMax: 30000 };
    const o = visaoOng(diretor);
    expect(o.titulo).toBe("Coordenador/Gerente");
    expect(o.salarioMax).toBe(cargoDe("GERENTE").salarioMax);
    expect(o.responsabilidades).toEqual(cargoDe("GERENTE").responsabilidades);
    expect(visaoOng({ ...vaga, ...paraCargo("ANALISTA") }).titulo).toBe("Analista Pleno");
  });
});
