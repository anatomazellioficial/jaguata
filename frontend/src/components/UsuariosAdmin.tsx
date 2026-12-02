"use client";

import { m as motion } from "framer-motion";
import { ChevronLeft, ChevronRight, KeyRound, Search, Send, ShieldCheck, ShieldOff, Trash2, UserCheck, UserPlus, UserX } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Avatar, Button, Card, Notice, Select, Sheet, Skeleton, spring } from "@/components/ui";
import { ApiError, api } from "@/lib/api";
import type { Pagina, UsuarioAdmin } from "@/lib/types";

const msg = (e: unknown) => (e instanceof ApiError ? e.message : "Algo deu errado.");
const fmtData = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
const ROTULO_PAPEL = { EMPRESA: "Empresa", ONG: "ONG", ADMIN: "Administração" } as const;
const TAM = 10;

const campo = "mt-1.5 w-full rounded-2xl bg-white/80 px-4 py-2.5 text-sm text-navy shadow-[inset_0_0_0_1px_rgba(16,46,80,.10)] outline-none focus:shadow-[inset_0_0_0_1.5px_#e78b48]";

/** Gestão de contas de acesso: busca, suspensão, link de senha e exclusão (tudo vai para a auditoria). */
export function UsuariosAdmin() {
  const [papel, setPapel] = useState("");
  const [situacao, setSituacao] = useState("");
  const [digitado, setDigitado] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(0);
  const [dados, setDados] = useState<Pagina<UsuarioAdmin>>();
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [busyId, setBusyId] = useState<string>();
  const [excluir, setExcluir] = useState<string>();
  const [suspender, setSuspender] = useState<UsuarioAdmin>();
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [convidar, setConvidar] = useState(false);
  const [emailConvite, setEmailConvite] = useState("");
  const [erroConvite, setErroConvite] = useState<string>();

  async function enviarConvite() {
    setEnviando(true); setErroConvite(undefined);
    try {
      await api("admin/administradores", { method: "POST", body: { email: emailConvite.trim() } });
      setConvidar(false); setEmailConvite("");
      setAviso("Convite enviado. A pessoa define a própria senha pelo link, que vale 72 horas.");
      setPapel("ADMIN"); setSituacao(""); setPagina(0);
      await carregar();
    } catch (e) { setErroConvite(msg(e)); } finally { setEnviando(false); }
  }

  // espera a pessoa parar de digitar antes de buscar
  useEffect(() => {
    const t = setTimeout(() => { setBusca(digitado.trim()); setPagina(0); }, 350);
    return () => clearTimeout(t);
  }, [digitado]);

  const carregar = useCallback(async () => {
    const q = new URLSearchParams({ pagina: String(pagina), tamanho: String(TAM) });
    if (papel) q.set("papel", papel);
    if (situacao) q.set("status", situacao);
    if (busca) q.set("busca", busca);
    setDados(await api<Pagina<UsuarioAdmin>>(`admin/usuarios?${q}`));
  }, [papel, situacao, busca, pagina]);

  useEffect(() => { setErro(undefined); carregar().catch((e) => setErro(msg(e))); }, [carregar]);

  async function acao(id: string, fazer: () => Promise<void>, ok: string) {
    setBusyId(id); setErro(undefined); setAviso(undefined);
    try { await fazer(); setAviso(ok); await carregar(); }
    catch (e) { setErro(msg(e)); } finally { setBusyId(undefined); setExcluir(undefined); }
  }

  const reativar = (u: UsuarioAdmin) => acao(u.id, () => api(`admin/usuarios/${u.id}/reativar`, { method: "POST" }), "Conta reativada. O titular foi avisado por e-mail.");
  const apagar = (u: UsuarioAdmin) => acao(u.id, () => api(`admin/usuarios/${u.id}`, { method: "DELETE" }), "Acesso excluído. Os dados cadastrais da empresa ou ONG permanecem.");

  async function enviarLink(u: UsuarioAdmin) {
    setBusyId(u.id); setErro(undefined); setAviso(undefined);
    try {
      const r = await api<{ resultado: "REDEFINICAO" | "VERIFICACAO" | "AGUARDE" }>(`admin/usuarios/${u.id}/link-de-senha`, { method: "POST" });
      setAviso(r.resultado === "REDEFINICAO" ? "Link de redefinição de senha enviado ao e-mail da conta."
        : r.resultado === "VERIFICACAO" ? "A conta ainda não confirmou o e-mail: enviamos o link de verificação."
        : "Um link foi enviado há pouco. Aguarde 1 minuto para enviar outro.");
    } catch (e) { setErro(msg(e)); } finally { setBusyId(undefined); }
  }

  async function confirmarSuspensao() {
    if (!suspender) return;
    setEnviando(true);
    try {
      await api(`admin/usuarios/${suspender.id}/suspender`, { method: "POST", body: { motivo: motivo.trim() || null } });
      setSuspender(undefined); setMotivo("");
      setAviso("Conta suspensa: as sessões foram encerradas e o titular foi avisado por e-mail.");
      await carregar();
    } catch (e) { setErro(msg(e)); setSuspender(undefined); } finally { setEnviando(false); }
  }

  const paginas = dados ? Math.max(1, Math.ceil(dados.total / TAM)) : 1;

  return (
    <section aria-label="Usuários">
      <div className="mb-4 flex justify-end">
        <Button size="sm" onClick={() => { setErroConvite(undefined); setEmailConvite(""); setConvidar(true); }}>
          <UserPlus aria-hidden className="h-4 w-4" /> Convidar administrador
        </Button>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_12rem_12rem]">
        <label className="block text-[13px] font-medium text-mute">
          Buscar (e-mail, razão social ou CNPJ)
          <span className="relative mt-1.5 block">
            <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input type="search" value={digitado} onChange={(e) => setDigitado(e.target.value)} placeholder="Digite para buscar"
              className="w-full rounded-2xl bg-white/80 py-2.5 pl-10 pr-4 text-sm text-navy shadow-[inset_0_0_0_1px_rgba(16,46,80,.10)] outline-none focus:shadow-[inset_0_0_0_1.5px_#e78b48]" />
          </span>
        </label>
        <Select label="Perfil" value={papel} onChange={(e) => { setPapel(e.target.value); setPagina(0); }}>
          <option value="">Todos</option><option value="EMPRESA">Empresas</option><option value="ONG">ONGs</option><option value="ADMIN">Administração</option>
        </Select>
        <Select label="Situação" value={situacao} onChange={(e) => { setSituacao(e.target.value); setPagina(0); }}>
          <option value="">Todas</option><option value="ATIVA">Ativas</option><option value="SUSPENSA">Suspensas</option><option value="NAO_VERIFICADA">E-mail não confirmado</option>
        </Select>
      </div>

      {aviso && <div className="mb-4"><Notice kind="ok">{aviso}</Notice></div>}
      {erro && <div className="mb-4"><Notice>{erro}</Notice></div>}
      {!dados && !erro && <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>}
      {dados && dados.itens.length === 0 && <Card className="px-6 py-12 text-center"><p className="text-mute">Nenhuma conta encontrada com esses filtros.</p></Card>}

      <ul className="space-y-3">
        {dados?.itens.map((u, i) => (
          <motion.li key={u.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: Math.min(i * 0.04, 0.25) }}
            className="glass flex flex-wrap items-center gap-4 rounded-[26px] p-4 sm:p-5">
            <Avatar name={u.entidade ?? u.email} size={46} />
            <div className="min-w-0 flex-1 basis-60">
              <p className="truncate text-lg font-semibold tracking-tight">{u.email}</p>
              <p className="mt-0.5 truncate text-sm text-mute">
                {ROTULO_PAPEL[u.papel]}{u.entidade ? ` · ${u.entidade}` : ""} · criada em {fmtData(u.criadaEm)} · {u.sessoesAtivas} sessão(ões) ativa(s)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                {u.suspenso && <span className="rounded-full bg-brick/10 px-2.5 py-1 text-brick-ink">Suspensa em {fmtData(u.suspensoEm!)}</span>}
                <span className={`rounded-full px-2.5 py-1 ${u.emailVerificado ? "bg-navy/[.07]" : "bg-sun/60"}`}>{u.emailVerificado ? "E-mail confirmado" : "E-mail não confirmado"}</span>
                {u.totpAtivo && <span className="inline-flex items-center gap-1 rounded-full bg-navy/[.07] px-2.5 py-1"><ShieldCheck aria-hidden className="h-3 w-3" /> 2 etapas</span>}
              </div>
              {u.suspenso && u.suspensoMotivo && <p className="mt-2 text-xs text-mute">Motivo (só a administração vê): {u.suspensoMotivo}</p>}
            </div>

            {u.papel === "ADMIN" ? (
              !u.emailVerificado ? (
                <Button size="sm" variant="ghost" loading={busyId === u.id} onClick={() => enviarLink(u)}>
                  <Send aria-hidden className="h-4 w-4" /> Reenviar convite
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-mute"><ShieldOff aria-hidden className="h-4 w-4" /> Sem ações para administradores</span>
              )
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {excluir === u.id ? (
                  <>
                    <span className="text-xs text-mute">Excluir o acesso? Não dá para desfazer.</span>
                    <Button size="sm" variant="danger" loading={busyId === u.id} onClick={() => apagar(u)}>Confirmar exclusão</Button>
                    <Button size="sm" variant="ghost" onClick={() => setExcluir(undefined)}>Cancelar</Button>
                  </>
                ) : (
                  <>
                    <Button size="sm" variant="ghost" loading={busyId === u.id} disabled={u.suspenso} onClick={() => enviarLink(u)}>
                      <KeyRound aria-hidden className="h-4 w-4" /> Enviar link de senha
                    </Button>
                    {u.suspenso
                      ? <Button size="sm" loading={busyId === u.id} onClick={() => reativar(u)}><UserCheck aria-hidden className="h-4 w-4" /> Reativar</Button>
                      : <Button size="sm" variant="ghost" onClick={() => { setMotivo(""); setSuspender(u); }}><UserX aria-hidden className="h-4 w-4" /> Suspender</Button>}
                    <Button size="sm" variant="danger" onClick={() => setExcluir(u.id)}><Trash2 aria-hidden className="h-4 w-4" /> Excluir</Button>
                  </>
                )}
              </div>
            )}
          </motion.li>
        ))}
      </ul>

      {dados && paginas > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3">
          <Button size="sm" variant="ghost" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}><ChevronLeft className="h-4 w-4" aria-hidden /> Anterior</Button>
          <span className="text-sm text-mute">Página {pagina + 1} de {paginas}</span>
          <Button size="sm" variant="ghost" disabled={pagina + 1 >= paginas} onClick={() => setPagina((p) => p + 1)}>Próxima <ChevronRight className="h-4 w-4" aria-hidden /></Button>
        </div>
      )}

      <Sheet open={convidar} onClose={() => setConvidar(false)} title="Convidar administrador">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void enviarConvite(); }}>
          <p className="text-sm text-mute">
            A pessoa recebe um e-mail com um link (válido por 72 horas) para criar a própria senha. Você nunca vê nem define a senha dela.
            Ela terá acesso total à administração: convide só quem precisa.
          </p>
          <label className="block text-[13px] font-medium text-mute">
            E-mail da pessoa
            <input type="email" required maxLength={254} autoComplete="off" value={emailConvite} onChange={(e) => setEmailConvite(e.target.value)} className={campo} />
          </label>
          {erroConvite && <Notice>{erroConvite}</Notice>}
          <Button type="submit" className="w-full !py-3.5" loading={enviando}>Enviar convite</Button>
        </form>
      </Sheet>

      <Sheet open={!!suspender} onClose={() => setSuspender(undefined)} title="Suspender conta">
        {suspender && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void confirmarSuspensao(); }}>
            <p className="text-sm text-mute">
              <b className="text-navy">{suspender.email}</b> será desconectada na hora e não poderá entrar até você reativar. O titular recebe um aviso por e-mail.
            </p>
            <label className="block text-[13px] font-medium text-mute">
              Motivo (opcional; só a administração vê)
              <textarea rows={3} maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} className={campo} />
            </label>
            <Button type="submit" variant="danger" className="w-full !py-3.5" loading={enviando}>Suspender conta</Button>
          </form>
        )}
      </Sheet>
    </section>
  );
}
