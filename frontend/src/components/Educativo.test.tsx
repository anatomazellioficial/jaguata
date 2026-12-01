import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { GUIAS, totalPassos } from "@/lib/educativo";
import { Educativo } from "./Educativo";

describe("conteúdo dos guias", () => {
  it("são 4 guias completos, com identificadores únicos", () => {
    expect(GUIAS.map((g) => g.id)).toEqual(["onboarding", "retencao", "sucessao", "inclusao"]);
    const passos = GUIAS.flatMap((g) => g.etapas.flatMap((e) => e.passos.map((p) => p.id)));
    expect(new Set(passos).size).toBe(passos.length);                // ids únicos: o progresso salvo depende deles
    for (const g of GUIAS) {
      expect(g.etapas.length).toBeGreaterThanOrEqual(2);
      expect(totalPassos(g)).toBeGreaterThanOrEqual(8);
      expect(g.modelos.length).toBeGreaterThan(0);
      expect(g.indicadores.length).toBeGreaterThan(0);
      expect(g.cuidados.length).toBeGreaterThan(0);
      for (const m of g.modelos) expect(m.itens.length).toBeGreaterThan(0);
    }
  });
});

describe("Educativo", () => {
  beforeEach(() => localStorage.clear());

  it("lista os guias e abre o detalhe com o botão de voltar", async () => {
    const u = userEvent.setup();
    render(<Educativo />);
    for (const g of GUIAS) expect(screen.getByRole("button", { name: new RegExp(g.titulo) })).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /Onboarding 30-60-90/ }));
    expect(screen.getByRole("heading", { name: "Onboarding 30-60-90", level: 2 })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Roteiros e modelos/ })).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /Todos os guias/ }));
    expect(screen.getByRole("heading", { name: "Guias de RH" })).toBeInTheDocument();
  });

  it("marcar um passo atualiza o progresso e fica salvo no navegador", async () => {
    const u = userEvent.setup();
    const onboarding = GUIAS[0];
    const total = totalPassos(onboarding);
    const { unmount } = render(<Educativo />);
    await u.click(screen.getByRole("button", { name: /Onboarding 30-60-90/ }));
    expect(screen.getByText(`0 de ${total} passos`)).toBeInTheDocument();

    await u.click(screen.getByRole("checkbox", { name: /Conferir documentos, contrato/ }));
    expect(screen.getByText(`1 de ${total} passos`)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("jaguata:educativo:onboarding")!)).toEqual(["ob-doc"]);

    // outra "visita": o progresso volta do armazenamento
    unmount();
    render(<Educativo />);
    expect(screen.getByText(`1 de ${total} passos`)).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /Onboarding 30-60-90/ }));
    expect(screen.getByRole("checkbox", { name: /Conferir documentos, contrato/ })).toBeChecked();

    // desmarcar remove do armazenamento
    await u.click(screen.getByRole("checkbox", { name: /Conferir documentos, contrato/ }));
    expect(JSON.parse(localStorage.getItem("jaguata:educativo:onboarding")!)).toEqual([]);
  });

  it("ignora ids antigos ou corrompidos no armazenamento", async () => {
    localStorage.setItem("jaguata:educativo:onboarding", JSON.stringify(["ob-doc", "passo-que-nao-existe-mais"]));
    localStorage.setItem("jaguata:educativo:retencao", "{isto não é json");
    render(<Educativo />);
    const total = totalPassos(GUIAS[0]);
    expect(await screen.findByText(`1 de ${total} passos`)).toBeInTheDocument();             // só o id que ainda existe conta
    const retencao = screen.getByRole("button", { name: /Retenção de talentos/ });
    expect(within(retencao).getByText(`0 de ${totalPassos(GUIAS[1])} passos`)).toBeInTheDocument();
  });

  it("a lista traz o aviso de que o conteúdo não substitui orientação jurídica", () => {
    render(<Educativo />);
    expect(screen.getByText(/Não substitui orientação jurídica/)).toBeInTheDocument();
  });
});
