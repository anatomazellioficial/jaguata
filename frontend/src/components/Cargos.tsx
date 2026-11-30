"use client";

import { Banknote, ListChecks } from "lucide-react";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** "R$ 3.000 a R$ 7.500"; sem faixa, devolve undefined. */
export function formatarFaixa(min?: number | null, max?: number | null): string | undefined {
  if (min == null || max == null) return undefined;
  return `${brl.format(min)} a ${brl.format(max)}`;
}

/** Faixa salarial e responsabilidades da vaga (visão da empresa e da ONG). */
export function DetalheVaga({ responsabilidades, salarioMin, salarioMax }: {
  responsabilidades?: string[]; salarioMin?: number | null; salarioMax?: number | null;
}) {
  const faixa = formatarFaixa(salarioMin, salarioMax);
  const itens = responsabilidades ?? [];
  if (!faixa && itens.length === 0) return null;
  return (
    <div className="space-y-3 rounded-2xl bg-navy/[.04] p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold">
        <Banknote className="h-4 w-4 shrink-0 text-mute" aria-hidden />
        {faixa ? <>Faixa salarial: {faixa} <span className="font-normal text-mute">por mês</span></> : <span className="text-mute">Faixa salarial não informada</span>}
      </p>
      {itens.length > 0 && (
        <div>
          <p className="mb-1.5 flex items-center gap-2 text-[13px] font-medium text-mute">
            <ListChecks className="h-4 w-4 shrink-0" aria-hidden /> Responsabilidades
          </p>
          <ul className="list-disc space-y-1 pl-5 leading-snug">
            {itens.map((r) => <li key={r}>{r}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
