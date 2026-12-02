package com.jaguata.plataforma.controller;

import com.jaguata.plataforma.domain.enums.StatusMatch;
import com.jaguata.plataforma.domain.enums.StatusVaga;
import com.jaguata.plataforma.conta.AuditoriaService;
import com.jaguata.plataforma.dto.Responses.AdminOngResponse;
import com.jaguata.plataforma.dto.Responses.AuditoriaResponse;
import com.jaguata.plataforma.dto.Responses.PaginaResponse;
import com.jaguata.plataforma.dto.Responses.ResumoResponse;
import com.jaguata.plataforma.repository.*;
import com.jaguata.plataforma.domain.enums.PapelUsuario;
import com.jaguata.plataforma.dto.Requests.ConviteAdminRequest;
import com.jaguata.plataforma.dto.Requests.SuspenderRequest;
import com.jaguata.plataforma.dto.Responses.UsuarioAdminResponse;
import com.jaguata.plataforma.service.AdminUsuarioService;
import com.jaguata.plataforma.service.ContaService;
import com.jaguata.plataforma.service.OngService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Área administrativa: todas as rotas exigem papel ADMIN. */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final OngService ongs;
    private final OngRepository ongRepo;
    private final EmpresaRepository empresaRepo;
    private final CandidatoRepository candidatoRepo;
    private final VagaRepository vagaRepo;
    private final MatchRepository matchRepo;
    private final AuditoriaService auditoria;
    private final AdminUsuarioService usuarios;

    public AdminController(OngService ongs, OngRepository ongRepo, EmpresaRepository empresaRepo,
                           CandidatoRepository candidatoRepo, VagaRepository vagaRepo, MatchRepository matchRepo,
                           AuditoriaService auditoria, AdminUsuarioService usuarios) {
        this.usuarios = usuarios;
        this.auditoria = auditoria;
        this.ongs = ongs;
        this.ongRepo = ongRepo;
        this.empresaRepo = empresaRepo;
        this.candidatoRepo = candidatoRepo;
        this.vagaRepo = vagaRepo;
        this.matchRepo = matchRepo;
    }

    /** ?verificada=false lista as pendentes; sem parâmetro lista todas. */
    @GetMapping("/ongs")
    public List<AdminOngResponse> listarOngs(@RequestParam(required = false) Boolean verificada) {
        return ongs.listar(verificada).stream().map(AdminOngResponse::from).toList();
    }

    @PostMapping("/ongs/{id}/verificar")
    public AdminOngResponse verificar(@PathVariable UUID id) {
        return AdminOngResponse.from(ongs.verificar(id));
    }

    @PostMapping("/ongs/{id}/revogar")
    public AdminOngResponse revogar(@PathVariable UUID id) {
        return AdminOngResponse.from(ongs.revogarVerificacao(id));
    }

    /** Trilha de auditoria (mais recentes primeiro); filtre por ação, ex.: ?acao=CANDIDATO_EXPORTADO. */
    @GetMapping("/auditoria")
    public PaginaResponse<AuditoriaResponse> auditoria(@RequestParam(required = false) String acao,
                                                       @RequestParam(defaultValue = "0") int pagina,
                                                       @RequestParam(defaultValue = "50") int tamanho) {
        return PaginaResponse.de(auditoria.listar(acao, pagina, tamanho).map(AuditoriaResponse::from));
    }

    // ------------------------------------------------------------------ usuários (contas de acesso)
    /** Contas de acesso, com filtros por papel, situação (ATIVA, SUSPENSA, NAO_VERIFICADA) e busca (e-mail, razão social ou CNPJ). */
    @GetMapping("/usuarios")
    public PaginaResponse<UsuarioAdminResponse> listarUsuarios(@RequestParam(required = false) PapelUsuario papel,
                                                               @RequestParam(required = false) AdminUsuarioService.Status status,
                                                               @RequestParam(required = false) String busca,
                                                               @RequestParam(defaultValue = "0") int pagina,
                                                               @RequestParam(defaultValue = "20") int tamanho) {
        return PaginaResponse.de(usuarios.listar(papel, status, busca, pagina, tamanho));
    }

    /** Convida um novo administrador por e-mail; a pessoa define a própria senha pelo link. */
    @PostMapping("/administradores")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, UUID> convidarAdministrador(@Valid @RequestBody ConviteAdminRequest req) {
        return Map.of("id", usuarios.convidarAdministrador(req.email()));
    }

    @PostMapping("/usuarios/{id}/suspender")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void suspender(@PathVariable UUID id, @Valid @RequestBody(required = false) SuspenderRequest req) {
        usuarios.suspender(id, req == null ? null : req.motivo());
    }

    @PostMapping("/usuarios/{id}/reativar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reativar(@PathVariable UUID id) {
        usuarios.reativar(id);
    }

    /** Envia ao titular o link de redefinição de senha (ou de verificação do e-mail). */
    @PostMapping("/usuarios/{id}/link-de-senha")
    public Map<String, String> linkDeSenha(@PathVariable UUID id) {
        ContaService.EnvioAdmin r = usuarios.enviarLinkDeSenha(id);
        return Map.of("resultado", r.name());
    }

    @DeleteMapping("/usuarios/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluirUsuario(@PathVariable UUID id) {
        usuarios.excluir(id);
    }

    @GetMapping("/resumo")
    @Transactional(readOnly = true)
    public ResumoResponse resumo() {
        Map<StatusMatch, Long> porStatus = new EnumMap<>(StatusMatch.class);
        for (StatusMatch s : StatusMatch.values()) porStatus.put(s, matchRepo.countByStatus(s));
        long verificadas = ongRepo.countByVerified(true);
        return new ResumoResponse(empresaRepo.count(), ongRepo.count(), verificadas, ongRepo.count() - verificadas,
                candidatoRepo.count(), vagaRepo.countByStatus(StatusVaga.ABERTA), porStatus);
    }
}
