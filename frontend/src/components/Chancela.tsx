"use client";

import { BadgeCheck, ShieldAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Notice } from "@/components/ui";
import type { Chancela } from "@/lib/types";

export const MIN_CHANCELA = 20;
export const MAX_CHANCELA = 600;

const campo = "mt-1.5 w-full rounded-2xl bg-white/80 px-4 py-2.5 text-sm text-navy shadow-[inset_0_0_0_1px_rgba(16,46,80,.10)] outline-none focus:shadow-[inset_0_0_0_1.5px_#e78b48]";

function Parte({ rotulo, dica, valor, onChange, id }: {
  rotulo: string; dica: string; valor: string; onChange: (v: string) => void; id: string;
}) {
  const n = valor.trim().length;
  const curto = n > 0 && n < MIN_CHANCELA;
  return (
    <div>
      <label htmlFor={id} className="block text-[13px] font-medium text-mute">{rotulo}</label>
      <textarea id={id} rows={4} maxLength={MAX_CHANCELA} value={valor} onChange={(e) => onChange(e.target.value)}
        aria-describedby={`${id}-ajuda`} aria-invalid={curto || undefined} className={campo} />
      <p id={`${id}-ajuda`} className={`mt-1 flex justify-between gap-3 text-xs ${curto ? "text-brick-ink" : "text-mute"}`}>
        <span>{curto ? `Escreva pelo menos ${MIN_CHANCELA} caracteres.` : dica}</span>
        <span className="tabular-nums">{valor.length}/{MAX_CHANCELA}</span>
      </p>
    </div>
  );
}

/** Formulário da chancela: a ONG escreve a referência técnica e a comportamental antes de enviar o candidato. */
export function FormChancela({ candidato, vaga, enviando, erro, onEnviar }: {
  candidato: string; vaga: string; enviando?: boolean; erro?: string;
  onEnviar: (tecnica: string, comportamental: string) => void | Promise<void>;
}) {
  const [tecnica, setTecnica] = useState("");
  const [comportamental, setComportamental] = useState("");
  const pronto = tecnica.trim().length >= MIN_CHANCELA && comportamental.trim().length >= MIN_CHANCELA;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (pronto) void onEnviar(tecnica.trim(), comportamental.trim());
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-mute">
        Você vai indicar <b className="text-navy">{candidato}</b> para <b className="text-navy">{vaga}</b>. A empresa lê esta referência
        junto com o perfil: é ela que torna a indicação uma chancela da sua ONG.
      </p>
      <Parte id="chancela-tecnica" rotulo="Referência técnica" valor={tecnica} onChange={setTecnica}
        dica="Cursos, experiência e habilidades que você viu na prática." />
      <Parte id="chancela-comportamental" rotulo="Referência comportamental" valor={comportamental} onChange={setComportamental}
        dica="Pontualidade, trabalho em equipe, postura e como a pessoa lida com feedback." />
      <div className="flex items-start gap-3 rounded-2xl bg-sun/30 px-4 py-3 text-[13px] leading-snug">
        <ShieldAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Não escreva dados sensíveis: saúde ou deficiência, gênero, raça/cor, religião, antecedentes ou endereço.
          Fale só do que ajuda a empresa a avaliar o trabalho.
        </p>
      </div>
      {erro && <Notice>{erro}</Notice>}
      <Button type="submit" className="w-full !py-3.5" loading={enviando} disabled={!pronto}>Enviar à empresa</Button>
    </form>
  );
}

/** Mostra a chancela escrita pela ONG (empresa e ONG). */
export function CartaoChancela({ chancela }: { chancela: Chancela }) {
  return (
    <div className="space-y-3 rounded-2xl bg-sun/25 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <BadgeCheck aria-hidden className="h-4 w-4 shrink-0" />
        Chancela{chancela.ong ? <> de {chancela.ong}</> : null}
      </p>
      <div>
        <p className="text-[13px] font-medium text-mute">Referência técnica</p>
        <p className="mt-0.5 whitespace-pre-line leading-snug">{chancela.tecnica}</p>
      </div>
      <div>
        <p className="text-[13px] font-medium text-mute">Referência comportamental</p>
        <p className="mt-0.5 whitespace-pre-line leading-snug">{chancela.comportamental}</p>
      </div>
    </div>
  );
}
