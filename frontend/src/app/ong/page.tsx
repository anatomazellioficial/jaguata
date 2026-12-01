"use client";

import { AnimatePresence, m as motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { DetalheVaga, formatarFaixa } from "@/components/Cargos";
import { CartaoChancela, FormChancela } from "@/components/Chancela";
import { CepField } from "@/components/Lookups";
import { Shell } from "@/components/Shell";
import { Avatar, Button, Card, ChipGroup, Field, Notice, ScoreRing, Segmented, Select, Sheet, Skeleton, StatusBadge, spring } from "@/components/ui";
import { OngImpactoView } from "@/components/Impacto";
import { useCatalogo, useSkills } from "@/lib/catalogo";
import Link from "next/link";
import { ApiError, api, baixar, getSession } from "@/lib/api";
import {
  ROTULO_MODELO, ROTULO_NIVEL, ROTULO_STATUS,
  type Capacidade, type CandidatoEdicao, type CandidatoResumo, type CategoriaTag, type Match, type ModeloTrabalho, type Pagina, type StatusMatch,
} from "@/lib/types";
import { ChevronLeft, ChevronRight, Inbox, Layers, Plus, X } from "lucide-react";

const msg = (e: unknown) => (e instanceof ApiError ? e.message : "Algo deu errado.");
const ABAS = (Object.keys(ROTULO_STATUS) as StatusMatch[]).map((s) => ({ value: s, label: ROTULO_STATUS[s] }));

function maxNascimento() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
}

export default function OngPage() {
  const [ongId, setOngId] = useState<string>();
  const [erro, setErro] = useState<string>();
  const [sheet, setSheet] = useState(false);
  const [cadastrados, setCadastrados] = useState(0);
  const [editando, setEditando] = useState<CandidatoEdicao>();
  const [secao, setSecao] = useState<"funil" | "candidatos" | "areas" | "impacto">("funil");

  useEffect(() => {
    getSession()
      .then((s) => (s.ongId ? setOngId(s.ongId) : setErro("Esta conta não está vinculada a uma ONG.")))
      .catch((e) => setErro(msg(e)));
  }, []);

  return (
    <Shell
      title="Sua ONG"
      subtitle="Cadastre seus assistidos (18+) e envie os melhores perfis para as vagas sugeridas."
      action={ongId ? <Button size="sm" onClick={() => { setEditando(undefined); setSheet(true); }}><Plus className="h-4 w-4" aria-hidden /> Novo candidato</Button> : undefined}
      mobileAction={ongId ? { label: "Novo candidato", onClick: () => { setEditando(undefined); setSheet(true); } } : undefined}
    >
      {erro && <Notice>{erro}</Notice>}
      {ongId && <CapacidadeOng ongId={ongId} versao={cadastrados} />}
      {ongId && (
        <div className="mb-8">
          <Segmented label="Seção" value={secao} onChange={setSecao}
            options={[{ value: "funil", label: "Funil" }, { value: "candidatos", label: "Meus candidatos" }, { value: "areas", label: "Áreas de atuação" }, { value: "impacto", label: "Impacto" }]} />
        </div>
      )}
      {ongId && secao === "funil" && <Fila ongId={ongId} novoCadastro={cadastrados} />}
      {ongId && secao === "candidatos" && <ListaCandidatos ongId={ongId} atualizar={cadastrados}
        onEditar={(c) => { setEditando(c); setSheet(true); }} />}
      {ongId && secao === "areas" && <Areas ongId={ongId} />}
      {ongId && secao === "impacto" && <OngImpactoView ongId={ongId} />}
      {ongId && (
        <Sheet open={sheet} onClose={() => setSheet(false)} title={editando ? "Editar candidato" : "Novo candidato"}>
          <NovoCandidato key={editando?.id ?? "novo"} ongId={ongId} inicial={editando} onCadastrado={() => setCadastrados((n) => n + 1)} onFechar={() => setSheet(false)} />
        </Sheet>
      )}
    </Shell>
  );
}

/** Banda da ONG (calculada pelo volume do banco de talentos) e quanto falta para a próxima. */
function CapacidadeOng({ ongId, versao }: { ongId: string; versao: number }) {
  const [c, setC] = useState<Capacidade>();
  useEffect(() => { api<Capacidade>(`ongs/${ongId}/capacidade`).then(setC).catch(() => undefined); }, [ongId, versao]);
  if (!c) return null;
  const meta = c.proximoNivel === "NIVEL_3" ? c.nivel3Minimo : c.nivel2Minimo;
  const pct = c.proximoNivel ? Math.min(100, Math.round((c.candidatosAtivos / meta) * 100)) : 100;
  return (
    <div className="glass mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[24px] px-5 py-4 text-sm">
      <span className="inline-flex items-center gap-2 font-semibold">
        <Layers aria-hidden className="h-4 w-4" /> {ROTULO_NIVEL[c.nivel]}
      </span>
      <span className="text-mute">{c.candidatosAtivos} candidato(s) ativo(s)</span>
      {c.proximoNivel && c.faltamParaProximo != null ? (
        <span className="flex min-w-48 flex-1 items-center gap-3">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy/10" role="progressbar" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={pct} aria-label={`Progresso para o ${ROTULO_NIVEL[c.proximoNivel]}`}>
            <span className="block h-full rounded-full bg-orange" style={{ width: `${pct}%` }} />
          </span>
          <span className="shrink-0 text-xs text-mute">faltam {c.faltamParaProximo} para o {ROTULO_NIVEL[c.proximoNivel]}</span>
        </span>
      ) : <span className="text-xs text-mute">Nível máximo.</span>}
    </div>
  );
}

function Fila({ ongId, novoCadastro }: { ongId: string; novoCadastro: number }) {
  const [aba, setAba] = useState<StatusMatch>("SUGERIDO");
  const [matches, setMatches] = useState<Match[]>();
  const [vagaAberta, setVagaAberta] = useState<string>();
  const [chancelaAberta, setChancelaAberta] = useState<string>();
  const [chancelando, setChancelando] = useState<Match>();      // envio em andamento: pede a chancela
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string>();
  const [erro, setErro] = useState<string>();

  const carregar = useCallback(async () => {
    setMatches(await api<Match[]>(`ongs/${ongId}/matches?status=${aba}`));
  }, [ongId, aba]);

  useEffect(() => { setMatches(undefined); carregar().catch((e) => setErro(msg(e))); }, [carregar, novoCadastro]);

  async function enviarComChancela(tecnica: string, comportamental: string) {
    if (!chancelando) return;
    setEnviando(true); setErroEnvio(undefined);
    try {
      await api(`matches/${chancelando.id}/status`, {
        method: "PATCH", body: { status: "ENVIADO", chancelaTecnica: tecnica, chancelaComportamental: comportamental },
      });
      setChancelando(undefined);
      await carregar();
    } catch (e) { setErroEnvio(msg(e)); } finally { setEnviando(false); }
  }

  async function mover(id: string, status: "RECUSADO") {
    setErro(undefined);
    try { await api(`matches/${id}/status`, { method: "PATCH", body: { status } }); await carregar(); }
    catch (e) { setErro(msg(e)); }
  }

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="title text-3xl">Funil</h2>
        <Segmented label="Etapa do funil" value={aba} onChange={setAba} options={ABAS} />
      </div>
      {erro && <div className="mb-4"><Notice>{erro}</Notice></div>}

      {!matches && <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>}

      {matches && matches.length === 0 && (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <motion.div animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 3.2, ease: "easeInOut" }}
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sun/50"><Inbox className="h-7 w-7" aria-hidden /></motion.div>
          <p className="max-w-sm text-mute">
            {aba === "SUGERIDO"
              ? "Nenhuma sugestão por enquanto. Matches aparecem quando uma empresa busca candidatos e sua ONG está verificada."
              : "Nada nesta etapa."}
          </p>
        </Card>
      )}

      <ul className="space-y-3">
        <AnimatePresence initial={false} mode="popLayout">
          {matches?.map((m, i) => (
            <motion.li key={m.id} layout initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: -40, scale: 0.97 }} transition={{ ...spring, delay: Math.min(i * 0.05, 0.3) }}
              whileHover={{ y: -2 }}
              className="glass flex flex-wrap items-center gap-4 rounded-[26px] p-4 sm:p-5">
              <Avatar name={m.candidatoNome} size={48} />
              <div className="min-w-0 flex-1 basis-40">
                <p className="truncate text-lg font-semibold tracking-tight">{m.candidatoNome}</p>
                <p className="truncate text-sm text-mute">para {m.tituloVaga}{formatarFaixa(m.vaga?.salarioMin, m.vaga?.salarioMax) ? ` · ${formatarFaixa(m.vaga?.salarioMin, m.vaga?.salarioMax)}` : ""}</p>
              </div>
              <ScoreRing score={m.matchScore ?? 0} size={50} />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={m.status} />
                {m.status === "SUGERIDO" && <>
                  <Button size="sm" onClick={() => { setErroEnvio(undefined); setChancelando(m); }}>Enviar à empresa</Button>
                  <Button size="sm" variant="danger" onClick={() => mover(m.id, "RECUSADO")}>Descartar</Button>
                </>}
                {m.status === "ENVIADO" && <Button size="sm" variant="danger" onClick={() => mover(m.id, "RECUSADO")}>Retirar</Button>}
                {m.chancela && (
                  <Button size="sm" variant="ghost" aria-expanded={chancelaAberta === m.id}
                    onClick={() => setChancelaAberta(chancelaAberta === m.id ? undefined : m.id)}>Chancela</Button>
                )}
                <Button size="sm" variant="ghost" aria-expanded={vagaAberta === m.id}
                  onClick={() => setVagaAberta(vagaAberta === m.id ? undefined : m.id)}>Sobre a vaga</Button>
              </div>
              {vagaAberta === m.id && m.vaga && (
                <div className="basis-full"><DetalheVaga {...m.vaga} /></div>
              )}
              {chancelaAberta === m.id && m.chancela && (
                <div className="basis-full"><CartaoChancela chancela={m.chancela} /></div>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <Sheet open={!!chancelando} onClose={() => setChancelando(undefined)} title="Chancela da ONG">
        {chancelando && (
          <FormChancela key={chancelando.id} candidato={chancelando.candidatoNome} vaga={chancelando.tituloVaga}
            enviando={enviando} erro={erroEnvio} onEnviar={enviarComChancela} />
        )}
      </Sheet>
    </section>
  );
}

function Areas({ ongId }: { ongId: string }) {
  const cat = useCatalogo();
  const [sel, setSel] = useState<string[]>();
  const [erro, setErro] = useState<string>();
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<string[]>(`ongs/${ongId}/setores`).then(setSel).catch((e) => setErro(msg(e)));
  }, [ongId]);

  async function salvar() {
    setBusy(true); setErro(undefined); setOk(false);
    try { setSel(await api<string[]>(`ongs/${ongId}/setores`, { method: "PUT", body: { setores: sel } })); setOk(true); }
    catch (e) { setErro(msg(e)); } finally { setBusy(false); }
  }

  return (
    <section className="max-w-2xl">
      <h2 className="title text-3xl">Áreas de atuação</h2>
      <p className="mt-2 text-mute">Em quais setores a sua ONG tem parceria ou tradição de encaminhar pessoas? Isso pesa no ranking
        das vagas das empresas desses setores (15 dos 100 pontos).</p>
      {sel && sel.length === 0 && <div className="mt-4"><Notice kind="info">Você ainda não escolheu áreas: todas as empresas recebem pontuação neutra neste critério.</Notice></div>}
      <div className="mt-6">
        {!sel || !cat ? <Skeleton className="h-32" /> : (
          <ChipGroup label="Setores" options={cat.setores} value={sel} onChange={(v) => { setSel(v); setOk(false); }} max={15} />
        )}
      </div>
      {erro && <div className="mt-4"><Notice>{erro}</Notice></div>}
      {ok && <div className="mt-4"><Notice kind="ok">Áreas salvas.</Notice></div>}
      <Button className="mt-6" onClick={salvar} loading={busy} disabled={!sel}>Salvar áreas</Button>
    </section>
  );
}

function ListaCandidatos({ ongId, atualizar, onEditar }: {
  ongId: string; atualizar: number; onEditar: (c: CandidatoEdicao) => void;
}) {
  const [pagina, setPagina] = useState(0);
  const [dados, setDados] = useState<Pagina<CandidatoResumo>>();
  const [erro, setErro] = useState<string>();
  const [confirmar, setConfirmar] = useState<string>();
  const [busy, setBusy] = useState<string>();
  const cat = useCatalogo();
  const TAM = 10;

  const carregar = useCallback(async () => {
    setDados(await api<Pagina<CandidatoResumo>>(`ongs/${ongId}/candidatos?pagina=${pagina}&tamanho=${TAM}`));
  }, [ongId, pagina]);
  useEffect(() => { carregar().catch((e) => setErro(msg(e))); }, [carregar, atualizar]);

  async function editar(c: CandidatoResumo) {
    setErro(undefined);
    try { onEditar(await api<CandidatoEdicao>(`ongs/${ongId}/candidatos/${c.id}`)); }
    catch (e) { setErro(msg(e)); }
  }

  async function exportar(c: CandidatoResumo) {
    setErro(undefined);
    try { await baixar(`ongs/${ongId}/candidatos/${c.id}/dados`, `candidato-${c.id.slice(0, 8)}.json`); }
    catch (e) { setErro(msg(e)); }
  }

  async function anonimizar(c: CandidatoResumo, definitivo = false) {
    setBusy(c.id); setErro(undefined); setConfirmar(undefined);
    try { await api(`ongs/${ongId}/candidatos/${c.id}${definitivo ? "?definitivo=true" : ""}`, { method: "DELETE" }); await carregar(); }
    catch (e) { setErro(msg(e)); } finally { setBusy(undefined); }
  }

  const paginas = dados ? Math.max(1, Math.ceil(dados.total / TAM)) : 1;

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="title text-3xl">Candidatos{dados ? ` (${dados.total})` : ""}</h2>
        <p className="max-w-md text-sm text-mute">
          A pedido do(a) assistido(a), exporte os dados dele(a) ou anonimize-os (LGPD). Cada ação fica registrada na auditoria.{" "}
          <Link href="/privacidade" className="font-semibold text-brick underline">Saiba mais</Link>
        </p>
      </div>
      {erro && <div className="mb-4"><Notice>{erro}</Notice></div>}
      {!dados && <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>}
      {dados && dados.itens.length === 0 && (
        <Card className="px-6 py-14 text-center"><p className="text-mute">Nenhum candidato cadastrado ainda. Use “Novo candidato”.</p></Card>
      )}
      <ul className="space-y-3">
        <AnimatePresence initial={false} mode="popLayout">
          {dados?.itens.map((c, i) => (
            <motion.li key={c.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -40, scale: 0.97 }} transition={{ ...spring, delay: Math.min(i * 0.04, 0.25) }}
              className="glass flex flex-wrap items-center gap-4 rounded-[26px] p-4 sm:p-5">
              <Avatar name={c.nomeCompleto} size={48} />
              <div className="min-w-[10rem] flex-1">
                <p className="truncate text-lg font-semibold tracking-tight">{c.nomeCompleto}</p>
                <p className="text-sm text-mute">{c.idade} anos · {ROTULO_MODELO[c.modeloTrabalhoPref]}
                  {c.escolaridade ? ` · ${cat?.escolaridades.find((o) => o.codigo === c.escolaridade)?.rotulo ?? c.escolaridade}` : ""}
                  {c.regimes?.length ? ` · ${c.regimes.join("/")}` : ""}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {c.tags.map((t) => <span key={t.categoria + t.tag} className="rounded-full bg-sun/50 px-2.5 py-0.5 text-xs font-semibold">{t.tag}</span>)}
                </div>
              </div>
              <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                <Button size="sm" variant="ghost" onClick={() => editar(c)}>Editar</Button>
                <Button size="sm" variant="ghost" onClick={() => exportar(c)}>Exportar dados</Button>
                {confirmar !== c.id ? (
                  <Button size="sm" variant="danger" onClick={() => setConfirmar(c.id)}>Anonimizar</Button>
                ) : (
                  <>
                    <span className="basis-full text-right text-xs text-mute sm:basis-auto sm:max-w-[18rem]">
                      <b>Anonimizar</b> apaga nome, nascimento e CEP e mantém o histórico. <b>Excluir definitivamente</b> apaga tudo
                      (só para quem nunca foi contratado). Não dá para desfazer.
                    </span>
                    <Button size="sm" variant="danger" loading={busy === c.id} onClick={() => anonimizar(c)}>Anonimizar</Button>
                    <Button size="sm" variant="danger" loading={busy === c.id} onClick={() => anonimizar(c, true)}>Excluir definitivamente</Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmar(undefined)}>Cancelar</Button>
                  </>
                )}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {dados && paginas > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button size="sm" variant="ghost" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}><ChevronLeft className="h-4 w-4" aria-hidden /> Anterior</Button>
          <span className="text-sm text-mute">Página {pagina + 1} de {paginas}</span>
          <Button size="sm" variant="ghost" disabled={pagina + 1 >= paginas} onClick={() => setPagina((p) => p + 1)}>Próxima <ChevronRight className="h-4 w-4" aria-hidden /></Button>
        </div>
      )}
    </section>
  );
}

function NovoCandidato({ ongId, inicial, onCadastrado, onFechar }: {
  ongId: string; inicial?: CandidatoEdicao; onCadastrado: () => void; onFechar: () => void;
}) {
  const [f, setF] = useState({
    nomeCompleto: inicial?.nomeCompleto ?? "", dataNascimento: inicial?.dataNascimento ?? "", cep: inicial?.cep ?? "",
    modeloTrabalhoPref: (inicial?.modeloTrabalhoPref ?? "PRESENCIAL") as ModeloTrabalho,
    escolaridade: inicial?.escolaridade ?? "", genero: inicial?.genero ?? "", racaCor: inicial?.racaCor ?? "",
  });
  const cat = useCatalogo();
  const catalogoSkills = useSkills();
  const [regimes, setRegimes] = useState<string[]>(inicial?.regimes ?? []);
  const [tags, setTags] = useState<{ categoria: CategoriaTag; tag: string }[]>(inicial?.tags ?? []);
  const [novaTag, setNovaTag] = useState({ categoria: "VULNERABILIDADE" as CategoriaTag, tag: "" });
  const [consentimento, setConsentimento] = useState(!!inicial);   // na edição o consentimento já foi registrado
  const [erro, setErro] = useState<string>();
  const [erros, setErros] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  function addTag() {
    const t = novaTag.tag.trim();
    if (!t || tags.some((x) => x.categoria === novaTag.categoria && x.tag.toLowerCase() === t.toLowerCase())) return;
    setTags((s) => [...s, { categoria: novaTag.categoria, tag: t }]);
    setNovaTag((s) => ({ ...s, tag: "" }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErro(undefined); setErros({}); setLoading(true);
    try {
      await api(inicial ? `ongs/${ongId}/candidatos/${inicial.id}` : `ongs/${ongId}/candidatos`, {
        method: inicial ? "PUT" : "POST",
        body: {
          ...f, cep: f.cep.replace(/\D/g, ""), tags, consentimentoConfirmado: consentimento,
          escolaridade: f.escolaridade || null, genero: f.genero || null, racaCor: f.racaCor || null, regimes,
        },   // coordenadas são obtidas no servidor, pelo CEP
      });
      onCadastrado();
      onFechar();
    } catch (err) {
      setErro(msg(err));
      if (err instanceof ApiError) setErros(err.campos ?? {});
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Nome completo" required value={f.nomeCompleto} onChange={set("nomeCompleto")} error={erros.nomeCompleto} />
      <Field label="Data de nascimento" type="date" required max={maxNascimento()} value={f.dataNascimento}
        onChange={set("dataNascimento")} hint="Apenas maiores de 18 anos." error={erros.dataNascimento} />
      <CepField label="CEP do candidato" value={f.cep} error={erros.cep}
        onChange={(v) => setF((s) => ({ ...s, cep: v }))} />
      <Select label="Preferência de trabalho" value={f.modeloTrabalhoPref} onChange={set("modeloTrabalhoPref")}>
        {Object.entries(ROTULO_MODELO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </Select>

      <Select label="Escolaridade" value={f.escolaridade} onChange={set("escolaridade")}>
        <option value="">Não informada</option>
        {cat?.escolaridades.map((o) => <option key={o.codigo} value={o.codigo}>{o.rotulo}</option>)}
      </Select>
      <ChipGroup label="Regimes de contratação aceitos" options={cat?.regimes ?? []} value={regimes} onChange={setRegimes} />

      <details className="rounded-2xl bg-navy/[.04] p-4 text-sm">
        <summary className="cursor-pointer font-semibold">Autodeclaração (opcional)</summary>
        <p className="mt-2 text-mute">Só preencha se o(a) assistido(a) quiser. Usada apenas para dar prioridade em vagas afirmativas;
          nunca é mostrada às empresas e é apagada na anonimização.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Select label="Gênero" value={f.genero} onChange={set("genero")}>
            <option value="">Prefere não informar</option>
            {cat?.generos.map((o) => <option key={o.codigo} value={o.codigo}>{o.rotulo}</option>)}
          </Select>
          <Select label="Raça/cor" value={f.racaCor} onChange={set("racaCor")}>
            <option value="">Prefere não informar</option>
            {cat?.racas.map((o) => <option key={o.codigo} value={o.codigo}>{o.rotulo}</option>)}
          </Select>
        </div>
      </details>

      <fieldset className="space-y-3">
        <legend className="mb-1.5 text-[13px] font-medium text-mute">Tags</legend>
        <div className="flex gap-2">
          <select aria-label="Categoria da tag" value={novaTag.categoria}
            onChange={(e) => setNovaTag((s) => ({ ...s, categoria: e.target.value as CategoriaTag }))}
            className="rounded-2xl bg-white/80 px-3 text-xs font-medium text-navy shadow-[inset_0_0_0_1px_rgba(16,46,80,.10)]">
            <option value="VULNERABILIDADE">Vulnerabilidade</option>
            <option value="DEMOGRAFIA">Demografia</option>
            <option value="SKILL">Skill</option>
          </select>
          <input aria-label="Tag" placeholder="PCD, Egresso, 50+…" value={novaTag.tag}
            list={novaTag.categoria === "SKILL" ? "skills-catalogo" : undefined}
            onChange={(e) => setNovaTag((s) => ({ ...s, tag: e.target.value }))}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
            className="min-w-0 flex-1 rounded-2xl bg-white/80 px-4 py-2.5 text-sm shadow-[inset_0_0_0_1px_rgba(16,46,80,.10)] outline-none focus:shadow-[inset_0_0_0_1.5px_#e78b48]" />
          <Button type="button" variant="ghost" onClick={addTag} aria-label="Adicionar"><Plus className="h-4 w-4" aria-hidden /></Button>
        </div>
        <datalist id="skills-catalogo">{catalogoSkills.map((s) => <option key={s} value={s} />)}</datalist>
        <div className="flex flex-wrap gap-2">
          <AnimatePresence>
            {tags.map((t) => (
              <motion.button key={t.categoria + t.tag} type="button" layout
                initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={spring}
                onClick={() => setTags((s) => s.filter((x) => x !== t))} title="Remover" aria-label={`Remover ${t.tag}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-sun/50 px-3 py-1 text-xs font-semibold hover:bg-brick/10 hover:text-brick">
                {t.tag} <X className="h-3 w-3" aria-hidden />
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      </fieldset>

      {!inicial && <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-navy/[.04] p-4 text-sm">
        <input type="checkbox" checked={consentimento} onChange={(e) => setConsentimento(e.target.checked)}
          className="mt-0.5 h-5 w-5 shrink-0 accent-[#e78b48]" />
        <span>
          Declaro que o(a) assistido(a) leu e assinou o{" "}
          <Link href="/termos#consentimento" target="_blank" className="font-semibold text-brick underline">termo de consentimento</Link>{" "}
          para o tratamento dos seus dados. Esta confirmação fica registrada com a data e o meu usuário.
        </span>
      </label>}
      {erros.consentimentoConfirmado && <Notice>{erros.consentimentoConfirmado}</Notice>}
      {erro && <Notice>{erro}</Notice>}
      <Button type="submit" loading={loading} disabled={!consentimento} className="w-full !py-3.5">{inicial ? "Salvar alterações" : "Cadastrar candidato"}</Button>
    </form>
  );
}
