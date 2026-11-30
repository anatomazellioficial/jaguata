"use client";

import Link from "next/link";
import {
  Accessibility, Award, BadgeCheck, Banknote, ChevronDown, DoorOpen, Layers, ListChecks, Rocket, Route, ShieldCheck, Users,
} from "lucide-react";
import { CountUp } from "@/components/ui";
import { ArteCrescimento, CenaCardapio, CenaChancela, CenaTerritorio } from "./Arte";

/* ------------------------------------------------------------------ faixa rolante: quem as ONGs atendem */
const PERFIS_FAIXA = [
  "Egressos do sistema prisional", "Pessoas com deficiência", "Jovens de periferia", "Transição de carreira",
  "Profissionais 50+", "Mulheres", "Pessoas negras", "Pessoas indígenas", "Pessoas trans e não binárias",
];

export function Faixa() {
  const lista = (oculta: boolean) => (
    <ul aria-hidden={oculta || undefined} className="flex shrink-0 items-center gap-3 pr-3">
      {PERFIS_FAIXA.map((p, i) => (
        <li key={p} className={`flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-semibold ${
          i % 3 === 0 ? "bg-navy text-cream" : i % 3 === 1 ? "bg-sun/60" : "bg-white/80 shadow-soft"}`}>
          <span aria-hidden className={`h-2 w-2 rounded-full ${i % 3 === 0 ? "bg-orange" : "bg-navy/60"}`} />
          {p}
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label="Perfis atendidos pelas ONGs parceiras" className="marquee overflow-hidden py-4">
      <p className="mb-4 text-center text-sm font-medium text-mute">As ONGs da rede atendem</p>
      <div className="marquee-trilho">{lista(false)}{lista(true)}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ números (fatos do sistema) */
const NUMEROS: { n: number; sufixo?: string; rotulo: string; detalhe: string; icone: typeof Users }[] = [
  { n: 18, sufixo: "+", rotulo: "anos, no mínimo", detalhe: "Trava no banco de dados, não só na tela.", icone: ShieldCheck },
  { n: 9, rotulo: "cargos no cardápio", detalhe: "Sem texto livre, com responsabilidades e faixa salarial.", icone: ListChecks },
  { n: 7, rotulo: "critérios de match", detalhe: "Território, formação, habilidades e mais, com “Por quê?”.", icone: Layers },
  { n: 4, rotulo: "tipos de vínculo", detalhe: "Fixo, temporário, por projeto ou freelance.", icone: Banknote },
];

export function Numeros() {
  return (
    <section aria-label="A plataforma em números" className="mx-auto max-w-6xl px-5 py-10">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {NUMEROS.map((x, i) => {
          const Icone = x.icone;
          return (
            
              <div className="glass h-full rounded-[28px] p-5 sm:p-6 transition-transform duration-300 hover:-translate-y-1">
                <span aria-hidden className="mb-4 flex h-10 w-10 items-center justify-center rounded-2xl bg-orange/20 text-navy">
                  <Icone className="h-5 w-5" />
                </span>
                <p className="display text-5xl tabular-nums sm:text-6xl">
                  <CountUp value={x.n} />{x.sufixo && <span className="text-orange">{x.sufixo}</span>}
                </p>
                <p className="mt-2 text-sm font-semibold">{x.rotulo}</p>
                <p className="mt-1 text-[13px] leading-snug text-mute">{x.detalhe}</p>
              </div>
            
          );
        })}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ como funciona (com cenas) */
const PASSOS = [
  { n: "1", Cena: CenaCardapio, t: "A empresa escolhe o cargo", d: "Pelo cardápio fechado, com responsabilidades e a régua certa para o porte." },
  { n: "2", Cena: CenaTerritorio, t: "O motor cruza território e perfil", d: "CNAE, raio em km, modelo de trabalho e vínculo viram um score explicável." },
  { n: "3", Cena: CenaChancela, t: "A ONG chancela e envia", d: "Candidatos 18+ chegam com a referência da instituição e entram no funil." },
];

export function Passos() {
  return (
    <section id="como" className="mx-auto max-w-6xl px-5 py-24">
      <h2 className="title mb-3 text-4xl sm:text-6xl">Como funciona</h2>
      <p className="mb-12 max-w-xl text-lg text-mute">Três passos, sem planilha e sem intermediário.</p>
      <div className="relative grid gap-4 md:grid-cols-3">
        {/* linha tracejada ligando os passos (só no desktop) */}
        <span aria-hidden className="absolute left-[16%] right-[16%] top-[88px] hidden border-t-2 border-dashed border-orange/50 md:block" />
        {PASSOS.map(({ n, Cena, t, d }, i) => (
          
            <div className="h-full">
              <div className="glass relative h-full rounded-[32px] p-5 sm:p-6 transition-transform duration-300 hover:-translate-y-1">
                <div className="rounded-[22px] bg-gradient-to-br from-sun/25 to-orange/10 p-3"><Cena /></div>
                <div className="mt-6 flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange text-base font-bold text-navy">{n}</span>
                  <h3 className="title text-2xl">{t}</h3>
                </div>
                <p className="mt-3 text-mute">{d}</p>
              </div>
            </div>
          
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ perfis atendidos */
const PERFIS = [
  { Icone: DoorOpen, t: "Egressos", d: "Um recomeço no mercado, com a referência de quem acompanhou a pessoa.", cor: "bg-orange/20" },
  { Icone: Accessibility, t: "Pessoas com deficiência", d: "Candidatos conhecidos pela ONG, para vagas que de fato se encaixam.", cor: "bg-sun/50" },
  { Icone: Rocket, t: "Jovens de periferia", d: "Primeiro emprego e aprendizagem, de 18 a 24 anos.", cor: "bg-navy/10" },
  { Icone: Route, t: "Transição de carreira", d: "Quem recomeça em outra área e traz bagagem para ela.", cor: "bg-orange/20" },
  { Icone: Award, t: "Profissionais 50+", d: "Experiência que o mercado precisa e muitas vezes não enxerga.", cor: "bg-sun/50" },
];

export function Perfis() {
  return (
    <section aria-labelledby="perfis-titulo" className="mx-auto max-w-6xl px-5 py-16">
      <h2 id="perfis-titulo" className="title mb-3 text-4xl sm:text-6xl">Talento que o mercado ainda não vê.</h2>
      
        <p className="mb-12 max-w-2xl text-lg text-mute">
          As ONGs conhecem a história, a vontade e o preparo de cada pessoa. A plataforma leva isso até a vaga certa, perto de casa.
        </p>
      
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {PERFIS.map(({ Icone, t, d, cor }, i) => (
          
            <div className="h-full">
              <div className="glass relative h-full overflow-hidden rounded-[28px] p-6 transition-transform duration-300 hover:-translate-y-1">
                <span aria-hidden className={`absolute -right-8 -top-8 h-28 w-28 rounded-full ${cor}`} />
                <span aria-hidden className="relative mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-cream">
                  <Icone className="h-6 w-6" />
                </span>
                <h3 className="title relative text-xl">{t}</h3>
                <p className="relative mt-2 text-sm leading-snug text-mute">{d}</p>
              </div>
            </div>
          
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ ODS 8 */
export function Ods() {
  return (
    <section aria-labelledby="ods-titulo" className="mx-auto max-w-6xl px-5 py-12">
      
        <div className="on-dark relative overflow-hidden rounded-[44px] bg-navy px-7 py-12 text-cream sm:px-12 sm:py-14">
          <span aria-hidden className="absolute -right-24 -top-24 hidden h-80 w-80 rounded-full bg-orange/25 blur-3xl md:block" />
          <div className="relative grid items-center gap-10 md:grid-cols-[1.2fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-3 rounded-full bg-cream/10 py-1.5 pl-1.5 pr-4 text-sm font-semibold">
                <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-orange text-lg font-bold text-navy">8</span>
                Objetivo de Desenvolvimento Sustentável 8
              </span>
              <h2 id="ods-titulo" className="title mt-6 text-4xl sm:text-5xl">Trabalho decente e crescimento econômico.</h2>
              <p className="mt-4 max-w-xl text-cream/75">
                Mais gente empregada, mais empresas com equipe, mais relatórios de impacto para as ONGs prestarem contas e captarem recursos (ESG).
              </p>
              <ul className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
                {["Emprego formal", "Inclusão produtiva", "Impacto mensurável"].map((x) => (
                  <li key={x} className="inline-flex items-center gap-2 rounded-full bg-cream/10 px-4 py-2">
                    <BadgeCheck aria-hidden className="h-4 w-4 text-sun" /> {x}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto w-full max-w-xs"><ArteCrescimento /></div>
          </div>
        </div>
      
    </section>
  );
}

/* ------------------------------------------------------------------ perguntas frequentes */
const PERGUNTAS = [
  { p: "Quem pode ser cadastrado como candidato?",
    r: "Somente pessoas maiores de 18 anos, cadastradas e acompanhadas por uma ONG. A regra é garantida pelo banco de dados: um perfil de menor de idade é rejeitado." },
  { p: "O que é a chancela da ONG?",
    r: "É a indicação de quem conhece a pessoa. Só ONGs verificadas pela administração entram nos matches, e o candidato chega à empresa com a referência da instituição." },
  { p: "A empresa vê dados sensíveis dos candidatos?",
    r: "Não. Gênero, raça/cor e outras autodeclarações ficam só com a ONG. A empresa vê a posição no ranking e os motivos do match, sem a nota e sem o critério de vaga afirmativa." },
  { p: "Preciso digitar o cargo da vaga?",
    r: "Não. O cardápio tem nove cargos fechados, e cada um traz responsabilidades e uma faixa salarial de referência para você ajustar." },
  { p: "Como o match é calculado?",
    r: "São sete critérios: território, modelo de trabalho, setor, formação, habilidades, regime e prioridade (em vagas afirmativas). Cada candidato mostra o “Por quê?” da sua posição." },
  { p: "Meus dados estão protegidos?",
    r: "Sim. Há consentimento registrado, exportação e exclusão dos dados (LGPD), verificação de e-mail, senha forte e verificação em duas etapas opcional." },
];

export function Faq() {
  return (
    <section id="duvidas" aria-labelledby="faq-titulo" className="mx-auto max-w-3xl px-5 py-20">
      <h2 id="faq-titulo" className="title mb-3 text-center text-4xl sm:text-5xl">Perguntas frequentes</h2>
      
        <p className="mb-10 text-center text-lg text-mute">
          O que mais perguntam antes de começar. Mais detalhes na <Link href="/privacidade" className="font-semibold text-navy underline">Política de Privacidade</Link>.
        </p>
      
      <div className="space-y-3">
        {PERGUNTAS.map(({ p, r }, i) => (
          
            <details className="group glass rounded-[24px] px-6 py-4 open:shadow-lift">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {p}
                <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-orange transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-mute">{r}</p>
            </details>
          
        ))}
      </div>
    </section>
  );
}
