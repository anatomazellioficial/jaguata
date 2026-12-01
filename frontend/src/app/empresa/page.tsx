"use client";

import { AnimatePresence, m as motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { CepField } from "@/components/Lookups";
import { DetalheVaga, formatarFaixa } from "@/components/Cargos";
import { CartaoChancela } from "@/components/Chancela";
import { Educativo } from "@/components/Educativo";
import { Shell } from "@/components/Shell";
import {
  Avatar, Button, Card, ChipGroup, Field, Notice, ScoreRing, Segmented, Select, Sheet, Skeleton, Stat, StatusBadge, spring,
} from "@/components/ui";
import { EmpresaImpactoView } from "@/components/Impacto";
import { useCatalogo, useRecursos, useSkills } from "@/lib/catalogo";
import { ApiError, api, getSession } from "@/lib/api";
import {
  ROTULO_CONTRATO, ROTULO_CRITERIO, ROTULO_MODELO,
  type Cargo, type Senioridade, type Empresa, type ResultadoLote, type Match, type ModeloTrabalho, type NivelCargo, type TipoContrato, type Vaga,
} from "@/lib/types";
import { Plus, Sparkles, X } from "lucide-react";

const msg = (e: unknown) => (e instanceof ApiError ? e.message : "Algo deu errado.");

export default function EmpresaPage() {
  const [empresaId, setEmpresaId] = useState<string>();
  const [empresa, setEmpresa] = useState<Empresa>();
  const [cargos, setCargos] = useState<Cargo[]>([]);
  const [vagas, setVagas] = useState<Vaga[]>();
  const [erro, setErro] = useState<string>();
  const [sheet, setSheet] = useState(false);
  const [editando, setEditando] = useState<Vaga>();
  const [secao, setSecao] = useState<"vagas" | "aprender" | "impacto">("vagas");
  const [versao, setVersao] = useState(0);
  const [lote, setLote] = useState<{ msg?: string; erro?: string; busy: boolean }>({ busy: false });

  const carregar = useCallback(async (id: string) => {
    const [e, v] = await Promise.all([api<Empresa>(`empresas/${id}`), api<Vaga[]>(`empresas/${id}/vagas`)]);
    setEmpresa(e);
    setVagas(v);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const s = await getSession();
        if (!s.empresaId) {
          setErro("Esta conta não está vinculada a uma empresa.");
          return;
        }
        setEmpresaId(s.empresaId);
        setCargos(await api<Cargo[]>("cardapio/cargos"));
        await carregar(s.empresaId);
      } catch (e) {
        setErro(msg(e));
      }
    })();
  }, [carregar]);

  const abrirNova = () => { setEditando(undefined); setSheet(true); };

  const abertas = vagas?.filter((v) => v.status === "ABERTA").length ?? 0;

  async function buscarEmLote() {
    if (!empresaId) return;
    setLote({ busy: true });
    try {
      const r = await api<ResultadoLote[]>(`empresas/${empresaId}/vagas/sugestoes-em-lote?raioKm=20&limite=20&distribuir=true`, { method: "POST" });
      const total = r.reduce((n, x) => n + x.sugestoes, 0);
      setLote({ busy: false, msg: `${total} sugestão(ões) em ${r.length} vaga(s), sem repetir candidatos e repartidas entre as ONGs.` });
      setVersao((v) => v + 1);
    } catch (e) { setLote({ busy: false, erro: msg(e) }); }
  }

  return (
    <Shell
      title={empresa?.razaoSocial ?? "Sua empresa"}
      subtitle="Abra vagas pelo cardápio e receba candidatos chancelados pelas ONGs."
      action={empresaId && empresa ? <Button size="sm" onClick={abrirNova}><Plus className="h-4 w-4" aria-hidden /> Nova vaga</Button> : undefined}
      mobileAction={empresaId && empresa ? { label: "Nova vaga", onClick: abrirNova } : undefined}
    >
      {erro && <div className="mb-6"><Notice>{erro}</Notice></div>}

      {empresaId && (
        <div className="mb-8 print:hidden">
          <Segmented label="Seção" value={secao} onChange={setSecao}
            options={[{ value: "vagas", label: "Vagas" }, { value: "aprender", label: "Aprender" }, { value: "impacto", label: "Impacto" }]} />
        </div>
      )}
      {secao === "aprender" && <Educativo />}
      {secao === "impacto" && empresaId && <EmpresaImpactoView empresaId={empresaId} />}

      {secao === "vagas" && <>
      {vagas && (
        <div className="mb-10 grid grid-cols-2 gap-3 sm:max-w-md">
          <Stat label="Vagas abertas" value={abertas} accent={abertas > 0} />
          <Stat label="Total de vagas" value={vagas.length} />
        </div>
      )}

      {abertas >= 2 && (
        <Card className="mb-6 flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="max-w-md text-sm text-mute">
            <b className="text-navy">Busca em lote:</b> sugere candidatos para todas as suas vagas abertas de uma vez, sem
            repetir a mesma pessoa em duas vagas e repartindo entre as ONGs.
          </p>
          <Button size="sm" onClick={buscarEmLote} loading={lote.busy}>Buscar em lote</Button>
          {lote.msg && <div className="basis-full"><Notice kind="ok">{lote.msg}</Notice></div>}
          {lote.erro && <div className="basis-full"><Notice>{lote.erro}</Notice></div>}
        </Card>
      )}

      {!vagas && !erro && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-56" /><Skeleton className="h-56" />
        </div>
      )}

      {vagas && vagas.length === 0 && (
        <Card className="flex flex-col items-center px-6 py-16 text-center">
          <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 3.2, ease: "easeInOut" }}
            className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-sun/50"><Sparkles className="h-8 w-8" aria-hidden /></motion.div>
          <h2 className="title text-2xl">Publique a sua primeira vaga</h2>
          <p className="mt-2 max-w-sm text-mute">Escolha o cargo no cardápio e deixe o motor de match encontrar candidatos perto de você.</p>
          <Button className="mt-6" onClick={abrirNova}><Plus className="h-4 w-4" aria-hidden /> Nova vaga</Button>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <AnimatePresence initial={false}>
          {vagas?.map((v, i) => (
            <VagaCard key={v.id} vaga={v} index={i} versao={versao}
              onEditar={() => { setEditando(v); setSheet(true); }}
              onExcluida={() => empresaId && carregar(empresaId)}
              onAtualizar={() => empresaId && carregar(empresaId)} />
          ))}
        </AnimatePresence>
      </div>
      </>}

      {empresaId && empresa && (
        <Sheet open={sheet} onClose={() => setSheet(false)} title={editando ? "Editar vaga" : "Nova vaga"}>
          <NovaVaga key={editando?.id ?? "nova"} empresaId={empresaId} empresa={empresa} cargos={cargos} vaga={editando}
            onCriada={async () => { setSheet(false); await carregar(empresaId); }} />
        </Sheet>
      )}
    </Shell>
  );
}

function NovaVaga({ empresaId, empresa, cargos, vaga, onCriada }: {
  empresaId: string; empresa: Empresa; cargos: Cargo[]; vaga?: Vaga; onCriada: () => void;
}) {
  const [f, setF] = useState({
    nivelCargo: (vaga?.nivelCargo ?? "ANALISTA") as NivelCargo, tipoContrato: (vaga?.tipoContrato ?? "FIXO") as TipoContrato,
    modeloTrabalho: (vaga?.modeloTrabalho ?? "PRESENCIAL") as ModeloTrabalho,
    cepAtuacao: vaga?.cepAtuacao ?? "", escolaridadeMinima: vaga?.escolaridadeMinima ?? "", regime: vaga?.regime ?? "",
  });
  const cat = useCatalogo();
  const catalogoSkills = useSkills();
  const [skills, setSkills] = useState<string[]>(vaga?.skills ?? []);
  const [novaSkill, setNovaSkill] = useState("");
  const [afirmativa, setAfirmativa] = useState((vaga?.gruposPrioritarios.length ?? 0) > 0);
  const [grupos, setGrupos] = useState<string[]>(vaga?.gruposPrioritarios ?? []);
  const [justificativa, setJustificativa] = useState(vaga?.justificativaAfirmativa ?? "");
  const [quantidade, setQuantidade] = useState("1");
  // template do cargo: responsabilidades (marca e desmarca, sem texto livre) e faixa salarial (opcional)
  const [senioridade, setSenioridade] = useState<Senioridade>(vaga?.senioridade ?? "PLENO");
  const [resp, setResp] = useState<string[]>(vaga?.responsabilidades ?? []);
  const [salMin, setSalMin] = useState(vaga?.salarioMin != null ? String(vaga.salarioMin) : "");
  const [salMax, setSalMax] = useState(vaga?.salarioMax != null ? String(vaga.salarioMax) : "");
  const [erro, setErro] = useState<string>();
  const [erros, setErros] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  // Ao escolher (ou trocar) o cargo, carrega o template: todas as responsabilidades marcadas e a faixa de referência.
  // Na edição, o cargo original mantém o que foi salvo (sem faixa salva, a faixa continua em branco).
  // Analista tem três níveis (Júnior, Pleno, Sênior), cada um com o seu template: `modelo` é o template em vigor.
  const cargoAtual = cargos.find((c) => c.codigo === f.nivelCargo);
  const temNiveis = (cargoAtual?.senioridades.length ?? 0) > 0;
  const nivel = cargoAtual?.senioridades.find((x) => x.codigo === senioridade);
  const modelo = cargoAtual && (temNiveis && nivel
    ? { ...cargoAtual, ...nivel, rotulo: `${cargoAtual.rotulo} ${nivel.rotulo}` } : cargoAtual);
  useEffect(() => {
    if (!modelo) return;
    const original = vaga && vaga.nivelCargo === modelo.codigo && (!temNiveis || (vaga.senioridade ?? "PLENO") === senioridade);
    setResp(original && vaga.responsabilidades.length > 0 ? vaga.responsabilidades : modelo.responsabilidades);
    setSalMin(original ? (vaga.salarioMin != null ? String(vaga.salarioMin) : "") : String(modelo.salarioMin));
    setSalMax(original ? (vaga.salarioMax != null ? String(vaga.salarioMax) : "") : String(modelo.salarioMax));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelo?.codigo, temNiveis ? senioridade : null, cargos.length]);

  // Matriz de Complexidade: micro/pequena + cargo de alto escalão = rebaixado na visão da ONG
  const rebaixa = empresa.porteReceita !== "DEMAIS" && (f.nivelCargo === "DIRETOR" || f.nivelCargo === "CEO");

  function addSkill() {
    const t = novaSkill.trim();
    if (!t || skills.length >= 15 || skills.some((x) => x.toLowerCase() === t.toLowerCase())) return;
    setSkills((s) => [...s, t]);
    setNovaSkill("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErro(undefined); setErros({}); setLoading(true);
    try {
      const corpo = {
        ...f, cepAtuacao: f.cepAtuacao.replace(/\D/g, ""),   // coordenadas são obtidas no servidor, pelo CEP
        escolaridadeMinima: f.escolaridadeMinima || null, regime: f.regime || null, skills,
        responsabilidades: resp, senioridade: temNiveis ? senioridade : null,
        salarioMin: salMin.trim() ? Number(salMin) : null, salarioMax: salMax.trim() ? Number(salMax) : null,
        gruposPrioritarios: afirmativa ? grupos : [],
        justificativaAfirmativa: afirmativa ? justificativa : null,
      };
      const qtd = Math.max(1, Math.min(20, Number(quantidade) || 1));
      if (!vaga && qtd > 1) {
        await api(`empresas/${empresaId}/vagas/lote`, { method: "POST", body: { quantidade: qtd, vaga: corpo } });
      } else {
        await api(vaga ? `vagas/${vaga.id}` : `empresas/${empresaId}/vagas`, { method: vaga ? "PUT" : "POST", body: corpo });
      }
      onCriada();
    } catch (err) {
      setErro(msg(err));
      if (err instanceof ApiError) setErros(err.campos ?? {});
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Select label="Cargo (cardápio)" value={f.nivelCargo} onChange={set("nivelCargo")}>
        {cargos.map((c) => <option key={c.codigo} value={c.codigo}>{c.rotulo}</option>)}
      </Select>
      <AnimatePresence>
        {f.nivelCargo === "APRENDIZ" && (
          <motion.div key="ap" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <Notice kind="info">Jovem Aprendiz: apenas candidatos de 18 a 24 anos serão sugeridos.</Notice>
          </motion.div>
        )}
        {rebaixa && (
          <motion.div key="rb" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <Notice kind="info">Pelo porte da sua empresa ({empresa.porteReceita}), as ONGs verão esta vaga como “Coordenador/Gerente”.</Notice>
          </motion.div>
        )}
      </AnimatePresence>
      {cargoAtual && temNiveis && (
        <Select label="Senioridade" value={senioridade} onChange={(e) => setSenioridade(e.target.value as Senioridade)}>
          {cargoAtual.senioridades.map((x) => <option key={x.codigo} value={x.codigo}>{x.rotulo}</option>)}
        </Select>
      )}
      {modelo && (
        <div className="space-y-4 rounded-2xl bg-navy/[.04] p-4">
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-mute">Responsabilidades de {modelo.rotulo}</legend>
            <ul className="space-y-2">
              {modelo.responsabilidades.map((r) => {
                const marcada = resp.includes(r);
                return (
                  <li key={r}>
                    <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
                      <input type="checkbox" checked={marcada} className="mt-0.5 h-5 w-5 shrink-0 accent-[#e78b48]"
                        onChange={() => setResp((s) => (marcada ? s.filter((x) => x !== r) : modelo.responsabilidades.filter((x) => x === r || s.includes(x))))} />
                      <span>{r}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            {resp.length === 0 && <p className="mt-2 text-xs text-mute">Sem nenhuma marcada, a vaga usa todas as responsabilidades do cargo.</p>}
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Salário mínimo (R$/mês)" type="number" inputMode="numeric" min={1} value={salMin}
              onChange={(e) => setSalMin(e.target.value)} error={erros.salarioMin} />
            <Field label="Salário máximo (R$/mês)" type="number" inputMode="numeric" min={1} value={salMax}
              onChange={(e) => setSalMax(e.target.value)} error={erros.salarioMax} />
          </div>
          <p className="text-xs leading-snug text-mute">
            Referência de mercado para {modelo.rotulo}: {formatarFaixa(modelo.salarioMin, modelo.salarioMax)}.
            Aceitamos de {formatarFaixa(modelo.limiteMin, modelo.limiteMax)}. Deixe os dois em branco para não informar.
          </p>
        </div>
      )}
      <Select label="Vínculo" value={f.tipoContrato} onChange={set("tipoContrato")}>
        {Object.entries(ROTULO_CONTRATO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </Select>
      <Select label="Modelo de trabalho" value={f.modeloTrabalho} onChange={set("modeloTrabalho")}>
        {Object.entries(ROTULO_MODELO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </Select>
      <CepField label="CEP de atuação" value={f.cepAtuacao} error={erros.cepAtuacao}
        onChange={(v) => setF((s) => ({ ...s, cepAtuacao: v }))} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Escolaridade mínima" value={f.escolaridadeMinima} onChange={set("escolaridadeMinima")}>
          <option value="">Sem exigência</option>
          {cat?.escolaridades.map((o) => <option key={o.codigo} value={o.codigo}>{o.rotulo}</option>)}
        </Select>
        <Select label="Regime de contratação" value={f.regime} onChange={set("regime")}>
          <option value="">Qualquer</option>
          {cat?.regimes.map((o) => <option key={o.codigo} value={o.codigo}>{o.rotulo}</option>)}
        </Select>
      </div>
      {f.nivelCargo === "ESTAGIARIO" && (
        <Notice kind="info">Estágio: só são sugeridos candidatos com curso técnico ou superior em andamento.</Notice>
      )}

      <fieldset className="space-y-3">
        <legend className="mb-1.5 text-[13px] font-medium text-mute">Habilidades desejadas (até 15)</legend>
        <div className="flex gap-2">
          <input aria-label="Habilidade" placeholder="Excel, atendimento, CNH B…" value={novaSkill} list="skills-catalogo"
            onChange={(e) => setNovaSkill(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
            className="min-w-0 flex-1 rounded-2xl bg-white/80 px-4 py-2.5 text-sm shadow-[inset_0_0_0_1px_rgba(16,46,80,.10)] outline-none focus:shadow-[inset_0_0_0_1.5px_#e78b48]" />
          <Button type="button" variant="ghost" onClick={addSkill} aria-label="Adicionar"><Plus className="h-4 w-4" aria-hidden /></Button>
        </div>
        <datalist id="skills-catalogo">{catalogoSkills.map((s) => <option key={s} value={s} />)}</datalist>
        <div className="flex flex-wrap gap-2">
          {skills.map((t) => (
            <button key={t} type="button" onClick={() => setSkills((s) => s.filter((x) => x !== t))} title="Remover" aria-label={`Remover ${t}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-sun/50 px-3 py-1 text-xs font-semibold hover:bg-brick/10 hover:text-brick">{t} <X className="h-3 w-3" aria-hidden /></button>
          ))}
        </div>
      </fieldset>

      <div className="rounded-2xl bg-navy/[.04] p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={afirmativa} onChange={(e) => setAfirmativa(e.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#e78b48]" />
          <span>
            <b>Vaga afirmativa</b> (opcional)
            <span className="block text-mute">Candidatos dos grupos escolhidos ganham pontos extras no ranking. Ninguém é excluído, e a
              autodeclaração dos candidatos nunca é exibida à empresa.</span>
          </span>
        </label>
        <AnimatePresence initial={false}>
          {afirmativa && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="mt-4 space-y-4 overflow-hidden">
              <ChipGroup label="Grupos priorizados" options={cat?.grupos ?? []} value={grupos} onChange={setGrupos} />
              <label className="block text-[13px] font-medium text-mute">
                Justificativa da ação afirmativa (mín. 20 caracteres)
                <textarea value={justificativa} onChange={(e) => setJustificativa(e.target.value)} rows={3} maxLength={500}
                  className="mt-1.5 w-full rounded-2xl bg-white/80 px-4 py-2.5 text-sm text-navy shadow-[inset_0_0_0_1px_rgba(16,46,80,.10)] outline-none focus:shadow-[inset_0_0_0_1.5px_#e78b48]" />
              </label>
              {erros.justificativaAfirmativa && <Notice>{erros.justificativaAfirmativa}</Notice>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {erro && <Notice>{erro}</Notice>}
      {!vaga && (
        <Field label="Quantidade de vagas" type="number" min={1} max={20} value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)} error={erros["quantidade"]}
          hint="Mais de uma cria vagas iguais (até 20), cada uma com o seu próprio funil." />
      )}
      {vaga && <Notice kind="info">Ao salvar, as sugestões ainda não enviadas por ONGs são descartadas (foram calculadas com os requisitos antigos). É só buscar de novo.</Notice>}
      <Button type="submit" loading={loading} className="w-full !py-3.5">
        {vaga ? "Salvar alterações" : Number(quantidade) > 1 ? `Publicar ${Math.min(20, Number(quantidade))} vagas` : "Publicar vaga"}
      </Button>
    </form>
  );
}

function VagaCard({ vaga, index, versao, onEditar, onExcluida, onAtualizar }: {
  vaga: Vaga; index: number; versao: number; onEditar: () => void; onExcluida: () => void; onAtualizar: () => void;
}) {
  const [confirmaExcluir, setConfirmaExcluir] = useState(false);
  const [matches, setMatches] = useState<Match[]>();
  const [raio, setRaio] = useState("20");
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [fModelo, setFModelo] = useState("");
  const [fEsc, setFEsc] = useState("");
  const [fRegime, setFRegime] = useState("");
  const [fSkills, setFSkills] = useState("");
  const [fDistribuir, setFDistribuir] = useState(false);
  const [fIdadeMin, setFIdadeMin] = useState("");
  const [fIdadeMax, setFIdadeMax] = useState("");
  const recursos = useRecursos();
  const [aberto, setAberto] = useState<string>();
  const [chancelaAberta, setChancelaAberta] = useState<string>();
  const cat = useCatalogo();
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string>();
  const [info, setInfo] = useState<string>();

  const listar = useCallback(async () => setMatches(await api<Match[]>(`vagas/${vaga.id}/matches`)), [vaga.id]);
  useEffect(() => { listar().catch(() => undefined); }, [listar, versao]);

  async function buscar() {
    setBusy(true); setErro(undefined); setInfo(undefined);
    try {
      const q = new URLSearchParams({ raioKm: raio, limite: "20" });
      if (fModelo) q.set("modelo", fModelo);
      if (fEsc) q.set("escolaridadeMin", fEsc);
      if (fRegime) q.set("regime", fRegime);
      if (fSkills.trim()) q.set("skills", fSkills.trim());
      if (fDistribuir) q.set("distribuir", "true");
      if (recursos?.filtroIdade && fIdadeMin) q.set("idadeMin", fIdadeMin);
      if (recursos?.filtroIdade && fIdadeMax) q.set("idadeMax", fIdadeMax);
      const novos = await api<Match[]>(`vagas/${vaga.id}/matches/sugestoes?${q}`, { method: "POST" });
      setInfo(novos.length ? `${novos.length} candidato(s) sugerido(s).` : "Nenhum candidato novo dentro do raio.");
      await listar();
    } catch (e) { setErro(msg(e)); } finally { setBusy(false); }
  }

  async function excluir() {
    setErro(undefined);
    try { await api(`vagas/${vaga.id}`, { method: "DELETE" }); onExcluida(); }
    catch (e) { setErro(msg(e)); setConfirmaExcluir(false); }
  }

  async function mover(id: string, status: "ENTREVISTA" | "CONTRATADO" | "RECUSADO") {
    setErro(undefined);
    try {
      await api(`matches/${id}/status`, { method: "PATCH", body: { status } });
      await listar();
      if (status === "CONTRATADO") onAtualizar();   // contratar fecha a vaga: recarrega o status dela
    }
    catch (e) { setErro(msg(e)); }
  }

  return (
    <motion.article layout initial={{ opacity: 0, y: 28, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
      transition={{ ...spring, delay: Math.min(index * 0.06, 0.3) }}
      className="glass min-w-0 rounded-[32px] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="title text-2xl">{vaga.tituloExibicao}</h2>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-navy/[.06] px-3 py-1">{ROTULO_CONTRATO[vaga.tipoContrato]}</span>
            <span className="rounded-full bg-navy/[.06] px-3 py-1">{ROTULO_MODELO[vaga.modeloTrabalho]}</span>
            <span className="rounded-full bg-navy/[.06] px-3 py-1 text-mute">CEP {vaga.cepAtuacao}</span>
            {vaga.escolaridadeMinima && <span className="rounded-full bg-navy/[.06] px-3 py-1">{cat?.escolaridades.find((o) => o.codigo === vaga.escolaridadeMinima)?.rotulo ?? vaga.escolaridadeMinima}+</span>}
            {vaga.regime && <span className="rounded-full bg-navy/[.06] px-3 py-1">{vaga.regime}</span>}
            {vaga.gruposPrioritarios.length > 0 && <span className="rounded-full bg-sun/60 px-3 py-1">Vaga afirmativa</span>}
            {formatarFaixa(vaga.salarioMin, vaga.salarioMax) && <span className="rounded-full bg-navy/[.06] px-3 py-1">{formatarFaixa(vaga.salarioMin, vaga.salarioMax)}</span>}
          </div>
          {vaga.responsabilidades.length > 0 && (
            <details className="group mt-3 text-sm">
              <summary className="cursor-pointer list-none font-semibold text-mute hover:text-navy">
                Responsabilidades ({vaga.responsabilidades.length})
              </summary>
              <div className="mt-2"><DetalheVaga responsabilidades={vaga.responsabilidades} salarioMin={vaga.salarioMin} salarioMax={vaga.salarioMax} /></div>
            </details>
          )}
        </div>
        <span className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${vaga.status === "ABERTA" ? "bg-sun/50" : "bg-navy/[.06] text-mute"}`}>
          {vaga.status === "ABERTA" ? "● Aberta" : vaga.status.charAt(0) + vaga.status.slice(1).toLowerCase()}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(vaga.status === "ABERTA" || vaga.status === "PAUSADA") && (
          <Button size="sm" variant="ghost" onClick={onEditar}>Editar</Button>
        )}
        {!confirmaExcluir ? (
          <Button size="sm" variant="ghost" onClick={() => setConfirmaExcluir(true)}>Excluir</Button>
        ) : (
          <>
            <span className="text-xs text-mute">Excluir esta vaga e as sugestões dela?</span>
            <Button size="sm" variant="danger" onClick={excluir}>Confirmar</Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmaExcluir(false)}>Cancelar</Button>
          </>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Raio de busca" value={raio} onChange={setRaio}
          options={["5", "10", "20", "50", "100"].map((k) => ({ value: k, label: `${k} km` }))} />
        <Button onClick={buscar} loading={busy} disabled={vaga.status !== "ABERTA"}>Buscar candidatos</Button>
      </div>

      <div className="mt-3">
        <button type="button" onClick={() => setFiltrosAbertos((v) => !v)} aria-expanded={filtrosAbertos}
          className="text-xs font-semibold text-brick underline">
          {filtrosAbertos ? "Ocultar filtros" : "Filtros da busca"}
        </button>
        <AnimatePresence initial={false}>
          {filtrosAbertos && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden">
              <div className="mt-3 grid gap-3 rounded-[22px] bg-white/60 p-4 sm:grid-cols-2">
                <Select label="Modelo preferido" value={fModelo} onChange={(e) => setFModelo(e.target.value)}>
                  <option value="">Qualquer</option>
                  {Object.entries(ROTULO_MODELO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Select>
                <Select label="Escolaridade mínima" value={fEsc} onChange={(e) => setFEsc(e.target.value)}>
                  <option value="">Qualquer</option>
                  {cat?.escolaridades.map((o) => <option key={o.codigo} value={o.codigo}>{o.rotulo}</option>)}
                </Select>
                <Select label="Regime" value={fRegime} onChange={(e) => setFRegime(e.target.value)}>
                  <option value="">Qualquer</option>
                  {cat?.regimes.map((o) => <option key={o.codigo} value={o.codigo}>{o.rotulo}</option>)}
                </Select>
                <Field label="Habilidades obrigatórias" placeholder="excel, atendimento" value={fSkills}
                  onChange={(e) => setFSkills(e.target.value)} hint="Separe por vírgula." />
                <label className="flex cursor-pointer items-start gap-2 text-sm sm:col-span-2">
                  <input type="checkbox" checked={fDistribuir} onChange={(e) => setFDistribuir(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#e78b48]" />
                  <span>Distribuir entre ONGs <span className="text-mute">(uma sugestão de cada ONG por vez, em vez de só as mais bem pontuadas)</span></span>
                </label>
                {recursos?.filtroIdade && (
                  <>
                    <Field label="Idade mínima" type="number" min={18} max={120} value={fIdadeMin} onChange={(e) => setFIdadeMin(e.target.value)} />
                    <Field label="Idade máxima" type="number" min={18} max={120} value={fIdadeMax} onChange={(e) => setFIdadeMax(e.target.value)} />
                  </>
                )}
              </div>
              <p className="mt-2 text-xs text-mute">Filtros usam só critérios profissionais e excluem quem não atende.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 space-y-2">
        {info && <Notice kind="ok">{info}</Notice>}
        {erro && <Notice>{erro}</Notice>}
      </div>

      {matches && matches.length > 0 && (
        <ul className="mt-5 divide-y divide-navy/5 overflow-hidden rounded-[22px] bg-white/70">
          <AnimatePresence initial={false}>
            {matches.map((m, i) => (
              <motion.li key={m.id} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: i * 0.04 }}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3.5 sm:px-4">
                <Avatar name={m.candidatoNome} />
                <div className="min-w-0 flex-1 basis-36">
                  <p className="truncate font-semibold tracking-tight">{m.candidatoNome}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge status={m.status} />
                    {m.motivos?.length > 0 && (
                      <button type="button" aria-expanded={aberto === m.id} onClick={() => setAberto(aberto === m.id ? undefined : m.id)}
                        className="text-xs font-semibold text-brick underline">Por quê?</button>
                    )}
                    {m.chancela && (
                      <button type="button" aria-expanded={chancelaAberta === m.id}
                        onClick={() => setChancelaAberta(chancelaAberta === m.id ? undefined : m.id)}
                        className="text-xs font-semibold text-brick underline">Chancela</button>
                    )}
                  </div>
                </div>
                {m.posicao != null && (
                  <span title="Posição no ranking da vaga"
                    className="flex h-11 min-w-11 items-center justify-center rounded-full bg-navy/[.06] px-2 text-sm font-bold tabular-nums">
                    #{m.posicao}
                  </span>
                )}
                <div className="flex w-full flex-wrap items-center justify-end gap-1.5 sm:w-auto">
                  {m.status === "SUGERIDO" && <span className="text-xs text-mute">aguardando a ONG</span>}
                  {m.status === "ENVIADO" && <Button size="sm" variant="ghost" onClick={() => mover(m.id, "ENTREVISTA")}>Entrevistar</Button>}
                  {m.status === "ENTREVISTA" && <Button size="sm" onClick={() => mover(m.id, "CONTRATADO")}>Contratar</Button>}
                  {(m.status === "ENVIADO" || m.status === "ENTREVISTA" || m.status === "SUGERIDO") && (
                    <Button size="sm" variant="danger" onClick={() => mover(m.id, "RECUSADO")}>Recusar</Button>
                  )}
                </div>
                {chancelaAberta === m.id && m.chancela && (
                  <div className="basis-full pl-[52px]"><CartaoChancela chancela={m.chancela} /></div>
                )}
                <AnimatePresence initial={false}>
                  {aberto === m.id && (
                    <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      className="basis-full space-y-1.5 overflow-hidden pl-[52px] text-xs">
                      {m.motivos.map((x) => (
                        <li key={x.criterio} className="flex items-center gap-2">
                          <span className="w-36 shrink-0 font-semibold">{ROTULO_CRITERIO[x.criterio] ?? x.criterio}</span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy/10">
                            <span className="block h-full rounded-full bg-orange" style={{ width: `${(x.pontos / x.maximo) * 100}%` }} />
                          </span>
                          <span className="w-10 shrink-0 text-right tabular-nums">{x.pontos.toFixed(x.pontos % 1 ? 1 : 0)}/{x.maximo}</span>
                          <span className="hidden w-44 shrink-0 truncate text-mute sm:block">{x.nota}</span>
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </motion.article>
  );
}
