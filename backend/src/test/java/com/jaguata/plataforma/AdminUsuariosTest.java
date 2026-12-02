package com.jaguata.plataforma;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.util.concurrent.ThreadLocalRandom;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Gestão de contas pela administração: listar, suspender, reativar, link de senha e excluir. Banco próprio. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(IntegracoesStub.class)
@Testcontainers
class AdminUsuariosTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>(
            DockerImageName.parse("postgis/postgis:16-3.4").asCompatibleSubstituteFor("postgres"));

    static final String SENHA = "senha-forte-123";
    static final String ADMIN_EMAIL = "admin@teste.local";
    static final String ADMIN_SENHA = "girassol-azul-teste-42";

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired CapturaEmails emails;

    // ---------- helpers ----------
    ResultActions call(HttpMethod m, String url, String body, String token) throws Exception {
        MockHttpServletRequestBuilder b = MockMvcRequestBuilders.request(m, url);
        if (body != null && url.startsWith("/api/auth/registro/") && !body.contains("aceiteTermos")) {
            body = body.replaceFirst("\\{", "{\"aceiteTermos\":true,");
        }
        if (body != null) b.contentType(MediaType.APPLICATION_JSON).content(body);
        if (token != null) b.header("Authorization", "Bearer " + token);
        return mvc.perform(b);
    }

    JsonNode body(ResultActions r) throws Exception {
        return json.readTree(r.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8));
    }

    static String email() {
        return "u" + ThreadLocalRandom.current().nextLong(1_000_000_000L) + "@teste.local";
    }

    JsonNode loginCompleto(String email, String senha) throws Exception {
        return body(call(HttpMethod.POST, "/api/auth/login", "{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(email, senha), null)
                .andExpect(status().isOk()));
    }

    String tokenAdmin() throws Exception {
        return loginCompleto(ADMIN_EMAIL, ADMIN_SENHA).get("accessToken").asText();
    }

    record Conta(String id, String userId, String email, String access, String refresh) {
    }

    /** Cria e confirma uma conta; devolve também o id do usuário (visto pela lista da administração). */
    Conta criar(String tipo) throws Exception {
        String email = email();
        String extra = tipo.equals("ong") ? ",\"nivelCapacidade\":\"NIVEL_1\"" : "";
        String id = body(call(HttpMethod.POST, "/api/auth/registro/" + tipo, """
                {"email":"%s","senha":"%s","cnpj":"%s"%s}
                """.formatted(email, SENHA, TestCnpjs.com(tipo.equals("ong") ? "55" : "11"), extra), null)
                .andExpect(status().isCreated())).get("entidadeId").asText();
        String t = emails.ultimoToken(email, "verificar-email");
        call(HttpMethod.POST, "/api/auth/email/verificar", "{\"token\":\"" + t + "\"}", null).andExpect(status().isNoContent());
        JsonNode l = loginCompleto(email, SENHA);
        JsonNode lista = body(call(HttpMethod.GET, "/api/admin/usuarios?busca=" + email, null, tokenAdmin()).andExpect(status().isOk()));
        return new Conta(id, lista.get("itens").get(0).get("id").asText(), email, l.get("accessToken").asText(), l.get("refreshToken").asText());
    }

    // ---------- autorização ----------
    @Test
    void soAdministradorAcessa() throws Exception {
        Conta emp = criar("empresa");
        call(HttpMethod.GET, "/api/admin/usuarios", null, emp.access()).andExpect(status().isForbidden());
        call(HttpMethod.POST, "/api/admin/usuarios/" + emp.userId() + "/suspender", null, emp.access()).andExpect(status().isForbidden());
        call(HttpMethod.DELETE, "/api/admin/usuarios/" + emp.userId(), null, emp.access()).andExpect(status().isForbidden());
        call(HttpMethod.GET, "/api/admin/usuarios", null, null).andExpect(status().isUnauthorized());
    }

    // ---------- listagem e filtros ----------
    @Test
    void listaComFiltrosDePapelSituacaoEBusca() throws Exception {
        Conta ong = criar("ong");
        Conta emp = criar("empresa");
        String adm = tokenAdmin();

        // busca por trecho do e-mail e por CNPJ da empresa
        call(HttpMethod.GET, "/api/admin/usuarios?busca=" + emp.email(), null, adm).andExpect(status().isOk())
                .andExpect(jsonPath("$.itens", hasSize(1))).andExpect(jsonPath("$.itens[0].papel").value("EMPRESA"))
                .andExpect(jsonPath("$.itens[0].emailVerificado").value(true))
                .andExpect(jsonPath("$.itens[0].suspenso").value(false))
                .andExpect(jsonPath("$.itens[0].sessoesAtivas").value(1))
                .andExpect(jsonPath("$.itens[0].entidade").isNotEmpty());
        String cnpj = body(call(HttpMethod.GET, "/api/admin/usuarios?busca=" + emp.email(), null, adm)).get("itens").get(0).get("cnpj").asText();
        call(HttpMethod.GET, "/api/admin/usuarios?busca=" + cnpj, null, adm)
                .andExpect(jsonPath("$.itens[0].email").value(emp.email()));
        // o hash da senha e o segredo do segundo fator nunca saem
        String bruto = call(HttpMethod.GET, "/api/admin/usuarios?busca=" + emp.email(), null, adm).andReturn().getResponse().getContentAsString();
        assertFalse(bruto.contains("senhaHash") || bruto.contains("senha_hash") || bruto.contains("totpSegredo"));

        // papel e situação
        call(HttpMethod.GET, "/api/admin/usuarios?papel=ADMIN&busca=" + ADMIN_EMAIL, null, adm).andExpect(jsonPath("$.itens[0].email").value(ADMIN_EMAIL));
        call(HttpMethod.POST, "/api/admin/usuarios/" + ong.userId() + "/suspender", null, adm).andExpect(status().isNoContent());
        call(HttpMethod.GET, "/api/admin/usuarios?status=SUSPENSA&busca=" + ong.email(), null, adm)
                .andExpect(jsonPath("$.itens", hasSize(1))).andExpect(jsonPath("$.itens[0].suspenso").value(true));
        call(HttpMethod.GET, "/api/admin/usuarios?status=ATIVA&busca=" + ong.email(), null, adm).andExpect(jsonPath("$.itens", hasSize(0)));
        call(HttpMethod.GET, "/api/admin/usuarios?status=ATIVA&busca=" + emp.email(), null, adm).andExpect(jsonPath("$.itens", hasSize(1)));
        // caracteres especiais na busca não viram curinga
        call(HttpMethod.GET, "/api/admin/usuarios?busca=%25", null, adm).andExpect(jsonPath("$.itens", hasSize(0)));
    }

    // ---------- suspensão ----------
    @Test
    void suspenderBarraLoginTokenERenovacaoEReativarLibera() throws Exception {
        Conta c = criar("empresa");
        String adm = tokenAdmin();
        call(HttpMethod.GET, "/api/conta/dados", null, c.access()).andExpect(status().isOk());

        call(HttpMethod.POST, "/api/admin/usuarios/" + c.userId() + "/suspender", "{\"motivo\":\"Uso indevido da plataforma\"}", adm)
                .andExpect(status().isNoContent());

        // o token de acesso já emitido deixa de valer na hora, e a renovação da sessão é recusada
        call(HttpMethod.GET, "/api/conta/dados", null, c.access()).andExpect(status().isUnauthorized());
        call(HttpMethod.POST, "/api/auth/refresh", "{\"refreshToken\":\"" + c.refresh() + "\"}", null).andExpect(status().isUnauthorized());

        // com a senha certa, o login explica a suspensão (código estável); com a senha errada, nada é revelado
        call(HttpMethod.POST, "/api/auth/login", "{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(c.email(), SENHA), null)
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.codigo").value("CONTA_SUSPENSA"));
        call(HttpMethod.POST, "/api/auth/login", "{\"email\":\"%s\",\"senha\":\"errada-errada-1\"}".formatted(c.email()), null)
                .andExpect(status().isUnauthorized());
        assertEquals(1, emails.quantos(c.email(), "suspensa"));

        // a administração vê o motivo; a conta suspensa não recebe link de senha nem por "esqueci a senha"
        call(HttpMethod.GET, "/api/admin/usuarios?busca=" + c.email(), null, adm)
                .andExpect(jsonPath("$.itens[0].suspensoMotivo").value("Uso indevido da plataforma"));
        call(HttpMethod.POST, "/api/admin/usuarios/" + c.userId() + "/link-de-senha", null, adm).andExpect(status().isUnprocessableEntity());
        long antes = emails.para(c.email()).size();
        call(HttpMethod.POST, "/api/auth/senha/esqueci", "{\"email\":\"" + c.email() + "\"}", null).andExpect(status().is2xxSuccessful());
        assertEquals(antes, emails.para(c.email()).size());

        // regras: não suspende duas vezes; reativar quem não está suspenso também é recusado
        call(HttpMethod.POST, "/api/admin/usuarios/" + c.userId() + "/suspender", null, adm).andExpect(status().isUnprocessableEntity());

        call(HttpMethod.POST, "/api/admin/usuarios/" + c.userId() + "/reativar", null, adm).andExpect(status().isNoContent());
        loginCompleto(c.email(), SENHA);
        assertEquals(1, emails.quantos(c.email(), "reativada"));
        call(HttpMethod.POST, "/api/admin/usuarios/" + c.userId() + "/reativar", null, adm).andExpect(status().isUnprocessableEntity());
    }

    @Test
    void contaDeAdministradorNaoEhSuspensaNemExcluida() throws Exception {
        String adm = tokenAdmin();
        String admId = body(call(HttpMethod.GET, "/api/admin/usuarios?papel=ADMIN", null, adm)).get("itens").get(0).get("id").asText();
        call(HttpMethod.POST, "/api/admin/usuarios/" + admId + "/suspender", null, adm).andExpect(status().isUnprocessableEntity());
        call(HttpMethod.DELETE, "/api/admin/usuarios/" + admId, null, adm).andExpect(status().isUnprocessableEntity());
        loginCompleto(ADMIN_EMAIL, ADMIN_SENHA);     // nada mudou
    }

    // ---------- link de senha ----------
    @Test
    void administracaoEnviaOLinkDeSenhaAoTitularSemVerASenha() throws Exception {
        Conta c = criar("ong");
        String adm = tokenAdmin();
        call(HttpMethod.POST, "/api/admin/usuarios/" + c.userId() + "/link-de-senha", null, adm)
                .andExpect(status().isOk()).andExpect(jsonPath("$.resultado").value("REDEFINICAO"));
        String token = emails.ultimoToken(c.email(), "redefinir-senha");
        assertNotNull(token, "o titular recebe o link de redefinição");
        // reenvio imediato é contido (intervalo mínimo)
        call(HttpMethod.POST, "/api/admin/usuarios/" + c.userId() + "/link-de-senha", null, adm)
                .andExpect(jsonPath("$.resultado").value("AGUARDE"));
        // o titular define a senha nova com o link e entra com ela
        call(HttpMethod.POST, "/api/auth/senha/redefinir", "{\"token\":\"%s\",\"novaSenha\":\"outra-senha-forte-9\"}".formatted(token), null)
                .andExpect(status().isNoContent());
        loginCompleto(c.email(), "outra-senha-forte-9");
    }

    // ---------- exclusão e auditoria ----------
    @Test
    void excluirRemoveOAcessoAvisaOTitularEAuditaSemDadosPessoais() throws Exception {
        Conta c = criar("empresa");
        String adm = tokenAdmin();
        call(HttpMethod.DELETE, "/api/admin/usuarios/" + c.userId(), null, adm).andExpect(status().isNoContent());
        call(HttpMethod.POST, "/api/auth/login", "{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(c.email(), SENHA), null)
                .andExpect(status().isUnauthorized());
        call(HttpMethod.GET, "/api/conta/dados", null, c.access()).andExpect(status().isUnauthorized());
        call(HttpMethod.GET, "/api/admin/usuarios?busca=" + c.email(), null, adm).andExpect(jsonPath("$.itens", hasSize(0)));
        assertEquals(1, emails.quantos(c.email(), "excluída"));
        call(HttpMethod.DELETE, "/api/admin/usuarios/" + c.userId(), null, adm).andExpect(status().isNotFound());

        // a trilha registra a ação, sem e-mail nem motivo
        JsonNode trilha = body(call(HttpMethod.GET, "/api/admin/auditoria?acao=USUARIO_EXCLUIDO_PELA_ADMINISTRACAO", null, adm).andExpect(status().isOk()));
        assertTrue(trilha.get("itens").size() >= 1);
        String bruto = trilha.toString();
        assertFalse(bruto.contains("@"), "a auditoria não pode guardar e-mails");
    }

    @Test
    void motivoDaSuspensaoNaoVaiParaAAuditoria() throws Exception {
        Conta c = criar("ong");
        String adm = tokenAdmin();
        call(HttpMethod.POST, "/api/admin/usuarios/" + c.userId() + "/suspender", "{\"motivo\":\"segredo-do-motivo\"}", adm).andExpect(status().isNoContent());
        JsonNode trilha = body(call(HttpMethod.GET, "/api/admin/auditoria?acao=USUARIO_SUSPENSO", null, adm));
        assertTrue(trilha.get("itens").size() >= 1);
        assertFalse(trilha.toString().contains("segredo-do-motivo"));
        // motivo longo demais é recusado
        Conta d = criar("ong");
        call(HttpMethod.POST, "/api/admin/usuarios/" + d.userId() + "/suspender", "{\"motivo\":\"" + "x".repeat(201) + "\"}", adm)
                .andExpect(status().isBadRequest());
    }

    // ---------- convite de administrador ----------
    @Test
    void convidarAdministradorEnviaLinkEAPessoaDefineASenha() throws Exception {
        String adm = tokenAdmin();
        String novo = email();
        // só administrador convida
        Conta c = criar("empresa");
        call(HttpMethod.POST, "/api/admin/administradores", "{\"email\":\"" + novo + "\"}", c.access()).andExpect(status().isForbidden());
        call(HttpMethod.POST, "/api/admin/administradores", "{\"email\":\"nao-e-email\"}", adm).andExpect(status().isBadRequest());

        call(HttpMethod.POST, "/api/admin/administradores", "{\"email\":\"" + novo + "\"}", adm).andExpect(status().isCreated());
        String token = emails.ultimoToken(novo, "redefinir-senha");
        assertNotNull(token, "a pessoa convidada recebe o link");
        assertTrue(emails.para(novo).get(0).assunto().contains("Convite"));

        // antes de aceitar não entra (e-mail não confirmado), nem com chute de senha
        call(HttpMethod.POST, "/api/auth/login", "{\"email\":\"%s\",\"senha\":\"qualquer-senha-123\"}".formatted(novo), null)
                .andExpect(status().isUnauthorized());
        // e-mail já em uso
        call(HttpMethod.POST, "/api/admin/administradores", "{\"email\":\"" + novo + "\"}", adm).andExpect(status().isUnprocessableEntity());

        // reenvio imediato é contido; depois do aceite o link é de uso único
        call(HttpMethod.POST, "/api/admin/usuarios/" + idDe(novo, adm) + "/link-de-senha", null, adm)
                .andExpect(jsonPath("$.resultado").value("AGUARDE"));
        call(HttpMethod.POST, "/api/auth/senha/redefinir", "{\"token\":\"%s\",\"novaSenha\":\"senha-do-novo-admin-77\"}".formatted(token), null)
                .andExpect(status().isNoContent());
        call(HttpMethod.POST, "/api/auth/senha/redefinir", "{\"token\":\"%s\",\"novaSenha\":\"outra-senha-do-admin-88\"}".formatted(token), null)
                .andExpect(status().isBadRequest());

        String acesso = loginCompleto(novo, "senha-do-novo-admin-77").get("accessToken").asText();
        call(HttpMethod.GET, "/api/admin/usuarios", null, acesso).andExpect(status().isOk());

        JsonNode trilha = body(call(HttpMethod.GET, "/api/admin/auditoria?acao=ADMIN_CONVIDADO", null, adm).andExpect(status().isOk()));
        assertTrue(trilha.get("itens").size() >= 1);
        assertFalse(trilha.toString().contains("@"), "a auditoria não guarda e-mails");
    }

    String idDe(String email, String adm) throws Exception {
        return body(call(HttpMethod.GET, "/api/admin/usuarios?busca=" + email, null, adm).andExpect(status().isOk()))
                .get("itens").get(0).get("id").asText();
    }
}
