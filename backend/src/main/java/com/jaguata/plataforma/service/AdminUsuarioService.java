package com.jaguata.plataforma.service;

import com.jaguata.plataforma.conta.AuditoriaService;
import com.jaguata.plataforma.conta.SessaoService;
import com.jaguata.plataforma.domain.Empresa;
import com.jaguata.plataforma.domain.Ong;
import com.jaguata.plataforma.domain.Usuario;
import com.jaguata.plataforma.domain.enums.PapelUsuario;
import com.jaguata.plataforma.dto.Responses.UsuarioAdminResponse;
import com.jaguata.plataforma.email.EmailSender;
import com.jaguata.plataforma.email.EmailTemplates;
import com.jaguata.plataforma.email.EmailTemplates.Mensagem;
import com.jaguata.plataforma.exception.RecursoNaoEncontradoException;
import com.jaguata.plataforma.exception.RegraNegocioException;
import com.jaguata.plataforma.repository.EmpresaRepository;
import com.jaguata.plataforma.repository.OngRepository;
import com.jaguata.plataforma.repository.UsuarioRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Gestão de contas pela administração: listar, suspender, reativar, enviar link de senha e excluir.
 * Contas de administrador ficam fora de suspensão e exclusão (evita trancar a própria plataforma), e toda ação
 * vai para a auditoria sem e-mail nem nome de ninguém.
 */
@Service
public class AdminUsuarioService {

    public enum Status { ATIVA, SUSPENSA, NAO_VERIFICADA }

    private final UsuarioRepository usuarios;
    private final EmpresaRepository empresas;
    private final OngRepository ongs;
    private final SessaoService sessoes;
    private final ContaService contas;
    private final AuditoriaService auditoria;
    private final EmailSender emails;
    private final EmailTemplates modelos;
    private final org.springframework.security.crypto.password.PasswordEncoder encoder;

    public AdminUsuarioService(UsuarioRepository usuarios, EmpresaRepository empresas, OngRepository ongs,
                               SessaoService sessoes, ContaService contas, AuditoriaService auditoria,
                               EmailSender emails, EmailTemplates modelos,
                               org.springframework.security.crypto.password.PasswordEncoder encoder) {
        this.encoder = encoder;
        this.usuarios = usuarios;
        this.empresas = empresas;
        this.ongs = ongs;
        this.sessoes = sessoes;
        this.contas = contas;
        this.auditoria = auditoria;
        this.emails = emails;
        this.modelos = modelos;
    }

    // ------------------------------------------------------------------ consulta
    @Transactional(readOnly = true)
    public Page<UsuarioAdminResponse> listar(PapelUsuario papel, Status status, String busca, int pagina, int tamanho) {
        PageRequest pr = PageRequest.of(Math.max(0, pagina), Math.min(100, Math.max(1, tamanho)),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Usuario> pag = usuarios.findAll(filtro(papel, status, busca), pr);

        Set<UUID> idsEmpresa = pag.stream().map(Usuario::getEmpresaId).filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        Set<UUID> idsOng = pag.stream().map(Usuario::getOngId).filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        Map<UUID, Empresa> porEmpresa = new HashMap<>();
        empresas.findAllById(idsEmpresa).forEach(e -> porEmpresa.put(e.getId(), e));
        Map<UUID, Ong> porOng = new HashMap<>();
        ongs.findAllById(idsOng).forEach(o -> porOng.put(o.getId(), o));

        return pag.map(u -> {
            Empresa e = u.getEmpresaId() == null ? null : porEmpresa.get(u.getEmpresaId());
            Ong o = u.getOngId() == null ? null : porOng.get(u.getOngId());
            String nome = e != null ? e.getRazaoSocial() : o != null ? o.getRazaoSocial() : null;
            String cnpj = e != null ? e.getCnpj() : o != null ? o.getCnpj() : null;
            return new UsuarioAdminResponse(u.getId(), u.getEmail(), u.getPapel(), nome, cnpj, u.isEmailVerificado(),
                    u.isTotpAtivo(), u.isSuspenso(), u.getSuspensoEm(), u.getSuspensoMotivo(),
                    sessoes.ativas(u.getId()), u.getCreatedAt());
        });
    }

    private static Specification<Usuario> filtro(PapelUsuario papel, Status status, String busca) {
        return (root, query, cb) -> {
            List<Predicate> ps = new ArrayList<>();
            if (papel != null) ps.add(cb.equal(root.get("papel"), papel));
            if (status == Status.SUSPENSA) ps.add(cb.isNotNull(root.get("suspensoEm")));
            if (status == Status.ATIVA) {
                ps.add(cb.isNull(root.get("suspensoEm")));
                ps.add(cb.isTrue(root.get("emailVerificado")));
            }
            if (status == Status.NAO_VERIFICADA) ps.add(cb.isFalse(root.get("emailVerificado")));
            if (busca != null && !busca.isBlank()) {
                String q = "%" + busca.trim().toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                var sq1 = query.subquery(UUID.class);
                var e = sq1.from(Empresa.class);
                sq1.select(e.get("id")).where(cb.or(cb.like(cb.lower(e.get("razaoSocial")), q, '\\'), cb.like(e.get("cnpj"), q, '\\')));
                var sq2 = query.subquery(UUID.class);
                var o = sq2.from(Ong.class);
                sq2.select(o.get("id")).where(cb.or(cb.like(cb.lower(o.get("razaoSocial")), q, '\\'), cb.like(o.get("cnpj"), q, '\\')));
                ps.add(cb.or(cb.like(cb.lower(root.get("email")), q, '\\'),
                        root.get("empresaId").in(sq1), root.get("ongId").in(sq2)));
            }
            return cb.and(ps.toArray(new Predicate[0]));
        };
    }

    // ------------------------------------------------------------------ ações
    private Usuario alvo(UUID id) {
        return usuarios.findById(id).orElseThrow(() -> new RecursoNaoEncontradoException("Usuário", id));
    }

    private static void naoAdmin(Usuario u, String acao) {
        if (u.getPapel() == PapelUsuario.ADMIN) {
            throw new RegraNegocioException("Contas de administrador não podem ser " + acao + " por aqui.");
        }
    }

    /** Suspende a conta: encerra todas as sessões na hora (o token de acesso deixa de valer) e avisa o titular. */
    @Transactional
    public void suspender(UUID id, String motivo) {
        Usuario u = alvo(id);
        naoAdmin(u, "suspensas");
        if (u.isSuspenso()) throw new RegraNegocioException("Esta conta já está suspensa.");
        u.setSuspensoEm(OffsetDateTime.now());
        u.setSuspensoMotivo(motivo == null || motivo.isBlank() ? null : motivo.trim());
        usuarios.save(u);
        sessoes.encerrarTodas(id);
        auditoria.registrarComoAtual("USUARIO_SUSPENSO", "usuario", id, u.getPapel().name());
        Mensagem m = modelos.contaSuspensa();
        emails.enviar(u.getEmail(), m.assunto(), m.corpo());
    }

    @Transactional
    public void reativar(UUID id) {
        Usuario u = alvo(id);
        if (!u.isSuspenso()) throw new RegraNegocioException("Esta conta não está suspensa.");
        u.setSuspensoEm(null);
        u.setSuspensoMotivo(null);
        usuarios.save(u);
        auditoria.registrarComoAtual("USUARIO_REATIVADO", "usuario", id, u.getPapel().name());
        Mensagem m = modelos.contaReativada();
        emails.enviar(u.getEmail(), m.assunto(), m.corpo());
    }

    /**
     * Convida um novo administrador: cria a conta com senha aleatória que ninguém conhece e envia, ao e-mail
     * informado, o link para a pessoa definir a própria senha. Sem e-mail confirmado a conta não entra.
     */
    @Transactional
    public UUID convidarAdministrador(String email) {
        String e = email.trim().toLowerCase(Locale.ROOT);
        if (usuarios.existsByEmail(e)) throw new RegraNegocioException("Já existe uma conta com este e-mail.");
        byte[] aleatorio = new byte[32];
        new java.security.SecureRandom().nextBytes(aleatorio);
        Usuario u = new Usuario();
        u.setEmail(e);
        u.setSenhaHash(encoder.encode(java.util.Base64.getUrlEncoder().withoutPadding().encodeToString(aleatorio)));
        u.setPapel(PapelUsuario.ADMIN);
        u.setTermosVersao("admin");
        u.setTermosAceitosEm(OffsetDateTime.now());
        u = usuarios.save(u);
        contas.enviarConviteAdministrador(u);
        auditoria.registrarComoAtual("ADMIN_CONVIDADO", "usuario", u.getId(), null);
        return u.getId();
    }

    /** Envia ao titular o link de redefinição de senha (ou de verificação do e-mail, se ainda não confirmado). */
    @Transactional
    public ContaService.EnvioAdmin enviarLinkDeSenha(UUID id) {
        Usuario u = alvo(id);
        if (u.isSuspenso()) throw new RegraNegocioException("Reative a conta antes de enviar o link de senha.");
        ContaService.EnvioAdmin r = contas.enviarLinkPelaAdministracao(u);
        if (r != ContaService.EnvioAdmin.AGUARDE) {
            auditoria.registrarComoAtual("USUARIO_LINK_ENVIADO", "usuario", id, r.name());
        }
        return r;
    }

    /**
     * Exclui o acesso (login, tokens e sessões), como a exclusão da própria conta: os dados cadastrais da
     * empresa/ONG, que são de pessoa jurídica e públicos, permanecem.
     */
    @Transactional
    public void excluir(UUID id) {
        Usuario u = alvo(id);
        naoAdmin(u, "excluídas");
        auditoria.registrarComoAtual("USUARIO_EXCLUIDO_PELA_ADMINISTRACAO", "usuario", id, u.getPapel().name());
        Mensagem m = modelos.contaExcluida();
        emails.enviar(u.getEmail(), m.assunto(), m.corpo());
        sessoes.encerrarTodas(id);
        usuarios.delete(u);
    }
}
