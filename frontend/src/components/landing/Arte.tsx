/**
 * Ilustrações da landing page: SVG próprio, na paleta da marca (azul-marinho, laranja, sol, tijolo e creme).
 * Todas são decorativas (aria-hidden): o sentido está no texto ao lado. Sem imagens externas, então não pesam
 * nem têm questão de licença.
 */
import type { CSSProperties } from "react";

const atraso = (s: number) => ({ "--atraso": `${s}s` }) as CSSProperties;

/* ------------------------------------------------------------------ fundo do herói: rede ONG x empresa */
export function HeroArte() {
  // [x, y, tipo]: ONG (azul-marinho) e empresa (laranja), ligadas por linhas tracejadas
  const nos: [number, number, "ong" | "empresa"][] = [
    [130, 300, "ong"], [270, 140, "empresa"], [190, 480, "ong"], [940, 130, "ong"],
    [1090, 330, "empresa"], [1010, 510, "empresa"], [740, 92, "ong"],
  ];
  const ligas: [number, number][] = [[0, 1], [1, 6], [6, 3], [3, 4], [4, 5], [0, 2]];
  return (
    <svg aria-hidden viewBox="0 0 1200 760" preserveAspectRatio="xMidYMin slice"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] w-full [mask-image:linear-gradient(to_bottom,black_62%,transparent)]">
      <defs>
        <pattern id="hero-pontos" width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.5" className="fill-navy/20" />
        </pattern>
        <radialGradient id="hero-fade" cx="50%" cy="38%" r="62%">
          <stop offset="0.35" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="white" stopOpacity="1" />
        </radialGradient>
        <mask id="hero-mascara"><rect width="1200" height="760" fill="url(#hero-fade)" /></mask>
      </defs>
      <rect width="1200" height="760" fill="url(#hero-pontos)" mask="url(#hero-mascara)" opacity="0.55" />
      <g fill="none" className="stroke-navy/[.07]" strokeWidth="1.5">
        <circle cx="600" cy="470" r="250" />
        <circle cx="600" cy="470" r="370" />
        <circle cx="600" cy="470" r="500" strokeDasharray="3 9" />
      </g>
      <g strokeWidth="1.6" strokeDasharray="5 7" className="stroke-orange/40">
        {ligas.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={nos[a][0]} y1={nos[a][1]} x2={nos[b][0]} y2={nos[b][1]} />
        ))}
      </g>
      {nos.map(([x, y, t], i) => (
        <g key={i} className="flutua" style={atraso(i * 0.6)}>
          <circle cx={x} cy={y} r="22" className={t === "ong" ? "fill-navy/[.07]" : "fill-orange/20"} />
          <circle cx={x} cy={y} r="9" className={t === "ong" ? "fill-navy/60" : "fill-orange"} />
          <circle cx={x} cy={y} r="14" fill="none" strokeWidth="2" className="ping-slow stroke-orange/50"
            style={{ ...atraso(i * 0.5), transformBox: "fill-box", transformOrigin: "center" }} />
        </g>
      ))}
      <g className="fill-sun/70">
        <circle cx="90" cy="520" r="7" className="flutua" />
        <circle cx="1120" cy="560" r="9" className="flutua" style={atraso(1.4)} />
        <circle cx="560" cy="300" r="5" className="flutua" style={atraso(0.8)} />
      </g>
      <g strokeLinecap="round" strokeWidth="3" className="stroke-orange/60">
        <path d="M240 560v16M232 568h16" /><path d="M960 470v16M952 478h16" /><path d="M420 60v14M413 67h14" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ cenas dos 3 passos */
const moldura = "h-auto w-full";

/** 1) Cardápio fechado: lista de cargos com um selecionado. */
export function CenaCardapio() {
  const linhas = [0, 1, 2, 3];
  return (
    <svg aria-hidden viewBox="0 0 260 160" className={moldura}>
      <rect x="10" y="8" width="240" height="144" rx="22" className="fill-white/80 stroke-navy/10" />
      {linhas.map((i) => {
        const ativo = i === 2;
        const y = 22 + i * 32;
        return (
          <g key={i}>
            <rect x="26" y={y} width="208" height="24" rx="12" className={ativo ? "fill-orange" : "fill-navy/[.06]"} />
            <circle cx="42" cy={y + 12} r="6" className={ativo ? "fill-navy" : "fill-navy/20"} />
            <rect x="56" y={y + 8} width={ativo ? 96 : 60 + (i % 2) * 28} height="8" rx="4" className={ativo ? "fill-navy/80" : "fill-navy/20"} />
            {ativo && <path d="M212 86l5 5 9-11" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-navy" />}
          </g>
        );
      })}
      <path d="M198 116l-2 24 7-7 6 12 5-3-6-11 10-1z" className="fill-navy stroke-white" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

/** 2) Território: mapa com raio de busca e candidatos dentro e fora. */
export function CenaTerritorio() {
  return (
    <svg aria-hidden viewBox="0 0 260 160" className={moldura}>
      <rect x="10" y="8" width="240" height="144" rx="22" className="fill-sun/25" />
      <g fill="none" strokeLinecap="round" className="stroke-white" strokeWidth="9">
        <path d="M10 60h240M10 112h240M70 8v144M180 8v144" />
        <path d="M10 140L120 80l130-50" strokeWidth="6" />
      </g>
      <circle cx="125" cy="80" r="52" className="fill-orange/10 stroke-orange/60" strokeDasharray="5 6" strokeWidth="2" />
      <circle cx="125" cy="80" r="28" className="fill-orange/15 stroke-orange/40" strokeWidth="1.5" />
      {[[100, 64], [150, 98], [108, 104]].map(([x, y], i) => (
        <g key={i}><circle cx={x} cy={y} r="7" className="fill-white" /><circle cx={x} cy={y} r="4.5" className="fill-navy" /></g>
      ))}
      {[[212, 40], [36, 128]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" className="fill-navy/25" />)}
      <path d="M125 54c-10 0-17 7-17 16 0 12 17 28 17 28s17-16 17-28c0-9-7-16-17-16z" className="fill-orange stroke-white" strokeWidth="3" />
      <circle cx="125" cy="70" r="6" className="fill-white" />
      <g transform="translate(168 30)">
        <rect width="50" height="22" rx="11" className="fill-navy" />
        <text x="25" y="15" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-cream">20 km</text>
      </g>
    </svg>
  );
}

/** 3) Chancela: o perfil recebe o selo da ONG e segue para a vaga. */
export function CenaChancela() {
  return (
    <svg aria-hidden viewBox="0 0 260 160" className={moldura}>
      <rect x="10" y="8" width="240" height="144" rx="22" className="fill-white/80 stroke-navy/10" />
      <g transform="translate(24 36)">
        <rect width="96" height="88" rx="18" className="fill-navy/[.05]" />
        <circle cx="30" cy="30" r="14" className="fill-orange" />
        <path d="M8 74c2-16 12-24 22-24s20 8 22 24z" className="fill-navy" />
        <rect x="54" y="22" width="30" height="7" rx="3.5" className="fill-navy/25" />
        <rect x="54" y="36" width="22" height="7" rx="3.5" className="fill-navy/15" />
        <g transform="translate(66 62)">
          <circle r="16" className="fill-sun stroke-white" strokeWidth="3" />
          <path d="M-7 0l5 5 9-10" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-navy" />
        </g>
      </g>
      <path d="M126 80h28" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" className="stroke-orange" />
      <path d="M148 72l10 8-10 8" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-orange" />
      <g transform="translate(168 54)">
        <path d="M16 12V6a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v6" fill="none" strokeWidth="5" className="stroke-navy" />
        <rect y="12" width="64" height="48" rx="10" className="fill-navy" />
        <rect y="30" width="64" height="4" className="fill-cream/25" />
        <rect x="26" y="26" width="12" height="12" rx="3" className="fill-orange" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ pessoas (abstratas e diversas) */
type Cabelo = "nenhum" | "bone" | "coque" | "cacheado" | "longo";

interface Figura { x: number; h: number; corpo: string; cabelo: Cabelo; tom: string }

/** Pessoas estilizadas, sem rosto: altura, cabelo e cor variam. `escuro` ajusta as cores para fundo azul-marinho. */
export function Pessoas({ escuro = false, className = "" }: { escuro?: boolean; className?: string }) {
  const c = escuro
    ? { corpos: ["fill-orange", "fill-sun", "fill-cream", "fill-[#2c5a8f]", "fill-orange"], cabelo: "fill-[#0b2038]" }
    : { corpos: ["fill-navy", "fill-orange", "fill-sun", "fill-brick", "fill-[#2c5a8f]"], cabelo: "fill-navy" };
  const tons = escuro ? ["fill-cream", "fill-cream", "fill-cream"] : ["fill-[#e8c4a3]", "fill-[#b9764a]", "fill-[#7a4a2d]", "fill-[#f1d6bd]", "fill-[#5a3825]"];
  const fig: Figura[] = [
    { x: 60, h: 86, corpo: c.corpos[0], cabelo: "coque", tom: tons[1 % tons.length] },
    { x: 150, h: 104, corpo: c.corpos[1], cabelo: "cacheado", tom: tons[2 % tons.length] },
    { x: 240, h: 78, corpo: c.corpos[2], cabelo: "bone", tom: tons[0] },
    { x: 330, h: 112, corpo: c.corpos[3], cabelo: "longo", tom: tons[3 % tons.length] },
    { x: 420, h: 92, corpo: c.corpos[4], cabelo: "nenhum", tom: tons[4 % tons.length] },
    { x: 510, h: 100, corpo: c.corpos[0], cabelo: "cacheado", tom: tons[1 % tons.length] },
    { x: 600, h: 82, corpo: c.corpos[1], cabelo: "coque", tom: tons[0] },
  ];
  const cab = c.cabelo;
  return (
    <svg aria-hidden viewBox="0 0 660 190" className={className} preserveAspectRatio="xMidYMax meet">
      {fig.map((f, i) => (
        <g key={i} transform={`translate(${f.x} 190)`}><g className="flutua" style={atraso(i * 0.5)}>
          {f.cabelo === "longo" && <rect x="-18" y={-f.h - 34} width="36" height="36" rx="16" className={cab} />}
          <path d={`M-29 0v${-(f.h - 29)}a29 29 0 0 1 58 0v${f.h - 29}z`} className={f.corpo} />
          <circle cx="0" cy={-f.h - 16} r="16" className={escuro ? "fill-cream" : f.tom} />
          {f.cabelo === "bone" && <path d={`M-17 ${-f.h - 18}a17 17 0 0 1 34 0z`} className={cab} />}
          {f.cabelo === "coque" && <><circle cx="0" cy={-f.h - 37} r="7" className={cab} /><path d={`M-16 ${-f.h - 19}a16 16 0 0 1 32 0z`} className={cab} /></>}
          {f.cabelo === "cacheado" && [-12, -4, 4, 12].map((dx) => <circle key={dx} cx={dx} cy={-f.h - 29 + Math.abs(dx) / 3} r="7" className={cab} />)}
          {f.cabelo === "longo" && <path d={`M-16 ${-f.h - 18}a16 16 0 0 1 32 0z`} className={cab} />}
        </g></g>
      ))}
      <rect x="0" y="188" width="660" height="2" rx="1" className={escuro ? "fill-cream/20" : "fill-navy/10"} />
    </svg>
  );
}

/* ------------------------------------------------------------------ crescimento (faixa do ODS 8) */
export function ArteCrescimento() {
  const barras = [34, 52, 70, 96, 124];
  return (
    <svg aria-hidden viewBox="0 0 220 170" className="h-auto w-full">
      <g className="fill-cream/10"><rect x="0" y="150" width="220" height="3" rx="1.5" /></g>
      {barras.map((h, i) => (
        <rect key={i} x={14 + i * 40} y={150 - h} width="26" height={h} rx="8"
          className={i === barras.length - 1 ? "fill-orange" : i === barras.length - 2 ? "fill-sun" : "fill-cream/30"} />
      ))}
      <path d="M22 92L70 78 112 58 152 36 196 14" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 8" className="stroke-cream/70" />
      <path d="M186 12l12 1-6 11z" className="fill-cream/70" />
    </svg>
  );
}
