"use client";

import { m as motion } from "framer-motion";
import {
  ArrowLeft, Anchor, Check, Clock, Copy, HeartHandshake, Printer, TrendingUp, UserPlus, type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, Card, spring } from "@/components/ui";
import { AVISO_EDUCATIVO, GUIAS, totalPassos, type Guia, type IconeGuia } from "@/lib/educativo";

const ICONES: Record<IconeGuia, LucideIcon> = { onboarding: UserPlus, retencao: Anchor, sucessao: TrendingUp, inclusao: HeartHandshake };
const chave = (id: string) => `jaguata:educativo:${id}`;

/** Passos marcados de um guia, guardados no navegador (nada vai ao servidor). */
function useProgresso(guia: Guia) {
  const [feitos, setFeitos] = useState<string[]>([]);
  useEffect(() => {
    try { setFeitos(JSON.parse(localStorage.getItem(chave(guia.id)) ?? "[]")); } catch { setFeitos([]); }
  }, [guia.id]);
  const alternar = useCallback((id: string) => {
    setFeitos((atual) => {
      const novo = atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id];
      try { localStorage.setItem(chave(guia.id), JSON.stringify(novo)); } catch { /* armazenamento indisponível: segue só na tela */ }
      return novo;
    });
  }, [guia.id]);
  const validos = feitos.filter((id) => guia.etapas.some((e) => e.passos.some((p) => p.id === id)));
  return { feitos: validos, alternar };
}

function Barra({ feito, total, rotulo }: { feito: number; total: number; rotulo: string }) {
  const pct = total ? Math.round((feito / total) * 100) : 0;
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-navy/10" role="progressbar" aria-valuemin={0} aria-valuemax={total}
      aria-valuenow={feito} aria-label={rotulo}>
      <motion.div className="h-full rounded-full bg-orange" animate={{ width: `${pct}%` }} transition={spring} />
    </div>
  );
}

function CartaoGuia({ guia, onAbrir }: { guia: Guia; onAbrir: () => void }) {
  const { feitos } = useProgresso(guia);
  const total = totalPassos(guia);
  const Icone = ICONES[guia.icone];
  return (
    <button type="button" onClick={onAbrir} className="glass group h-full w-full rounded-[28px] p-6 text-left transition-transform duration-300 hover:-translate-y-1">
      <span aria-hidden className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-cream"><Icone className="h-6 w-6" /></span>
      <span className="title block text-2xl">{guia.titulo}</span>
      <span className="mt-2 block text-sm leading-snug text-mute">{guia.resumo}</span>
      <span className="mt-4 flex items-center gap-1.5 text-xs text-mute"><Clock aria-hidden className="h-3.5 w-3.5" /> {guia.tempo}</span>
      <span className="mt-4 block"><Barra feito={feitos.length} total={total} rotulo={`Progresso em ${guia.titulo}`} /></span>
      <span className="mt-1.5 block text-xs font-medium text-mute">{feitos.length} de {total} passos</span>
    </button>
  );
}

function CopiarModelo({ titulo, itens }: { titulo: string; itens: string[] }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(`${titulo}\n\n${itens.map((x) => `- ${x}`).join("\n")}`);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch { /* sem permissão da área de transferência: a pessoa pode selecionar o texto */ }
  }
  return (
    <div className="rounded-2xl bg-white/70 p-4">
      <div className="mb-2 flex items-start justify-between gap-3">
        <h4 className="font-semibold">{titulo}</h4>
        <Button size="sm" variant="ghost" onClick={copiar} className="print:hidden" aria-live="polite">
          {copiado ? <><Check aria-hidden className="h-4 w-4" /> Copiado</> : <><Copy aria-hidden className="h-4 w-4" /> Copiar</>}
        </Button>
      </div>
      <ul className="list-disc space-y-1.5 pl-5 text-sm leading-snug">
        {itens.map((x) => <li key={x}>{x}</li>)}
      </ul>
    </div>
  );
}

function Detalhe({ guia, onVoltar }: { guia: Guia; onVoltar: () => void }) {
  const { feitos, alternar } = useProgresso(guia);
  const total = totalPassos(guia);
  const Icone = ICONES[guia.icone];
  return (
    <article aria-labelledby="guia-titulo">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button size="sm" variant="ghost" onClick={onVoltar}><ArrowLeft aria-hidden className="h-4 w-4" /> Todos os guias</Button>
        <Button size="sm" variant="ghost" onClick={() => window.print()}><Printer aria-hidden className="h-4 w-4" /> Imprimir / salvar PDF</Button>
      </div>

      <header className="mb-8 flex flex-wrap items-start gap-5">
        <span aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy text-cream"><Icone className="h-7 w-7" /></span>
        <div className="min-w-0 flex-1 basis-64">
          <h2 id="guia-titulo" className="title text-3xl sm:text-4xl">{guia.titulo}</h2>
          <p className="mt-2 max-w-2xl text-mute">{guia.objetivo}</p>
          <p className="mt-3 text-sm"><b>Quando usar:</b> <span className="text-mute">{guia.quando}</span></p>
          <p className="mt-1 text-sm"><b>Tempo:</b> <span className="text-mute">{guia.tempo}</span></p>
        </div>
      </header>

      <Card className="mb-8 p-5">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <p className="font-semibold">Seu progresso</p>
          <p className="text-sm text-mute" aria-live="polite">{feitos.length} de {total} passos</p>
        </div>
        <Barra feito={feitos.length} total={total} rotulo={`Progresso em ${guia.titulo}`} />
      </Card>

      <section aria-label="Passo a passo" className="space-y-6">
        {guia.etapas.map((e, i) => (
          <fieldset key={e.titulo} className="glass rounded-[28px] p-5 sm:p-6">
            <legend className="title mb-1 px-1 text-xl"><span className="text-orange">{i + 1}.</span> {e.titulo}</legend>
            <ul className="mt-3 space-y-3">
              {e.passos.map((p) => {
                const marcado = feitos.includes(p.id);
                return (
                  <li key={p.id}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={marcado} onChange={() => alternar(p.id)}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-[#e78b48]" />
                      <span className={marcado ? "text-mute line-through decoration-navy/30" : ""}>
                        <span className="font-medium">{p.titulo}</span>
                        {p.detalhe && <span className="mt-0.5 block text-sm leading-snug text-mute">{p.detalhe}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </section>

      <section aria-labelledby="modelos-titulo" className="mt-10">
        <h3 id="modelos-titulo" className="title mb-4 text-2xl">Roteiros e modelos</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {guia.modelos.map((m) => <CopiarModelo key={m.titulo} titulo={m.titulo} itens={m.itens} />)}
        </div>
      </section>

      <section aria-labelledby="indicadores-titulo" className="mt-10">
        <h3 id="indicadores-titulo" className="title mb-4 text-2xl">Indicadores para acompanhar</h3>
        <dl className="grid gap-3 md:grid-cols-2">
          {guia.indicadores.map((x) => (
            <div key={x.nome} className="rounded-2xl bg-white/70 p-4">
              <dt className="font-semibold">{x.nome}</dt>
              <dd className="mt-1 text-sm leading-snug text-mute">{x.como}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="cuidados-titulo" className="mt-10 rounded-[28px] bg-sun/30 p-5 sm:p-6">
        <h3 id="cuidados-titulo" className="title mb-3 text-xl">Cuidados</h3>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-snug">
          {guia.cuidados.map((c) => <li key={c}>{c}</li>)}
        </ul>
      </section>

      <p className="mt-8 text-xs text-mute">{AVISO_EDUCATIVO}</p>
    </article>
  );
}

/** Módulo Educativo da empresa: guias de RH com checklists que ficam salvos no navegador. */
export function Educativo() {
  const [aberto, setAberto] = useState<string>();
  const guia = GUIAS.find((g) => g.id === aberto);
  return (
    <section aria-label="Módulo educativo">
      {guia ? <Detalhe guia={guia} onVoltar={() => setAberto(undefined)} /> : (
        <>
          <div className="mb-8 max-w-2xl">
            <h2 className="title text-3xl">Guias de RH</h2>
            <p className="mt-2 text-mute">
              Roteiros práticos para quem não tem uma área de RH: receber bem, manter as pessoas e preparar quem vai liderar.
              Marque os passos conforme avança: o progresso fica salvo neste navegador.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {GUIAS.map((g) => <CartaoGuia key={g.id} guia={g} onAbrir={() => setAberto(g.id)} />)}
          </div>
          <p className="mt-8 text-xs text-mute">{AVISO_EDUCATIVO}</p>
        </>
      )}
    </section>
  );
}
