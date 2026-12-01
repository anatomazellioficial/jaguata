package com.jaguata.plataforma;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jaguata.plataforma.domain.enums.NivelCapacidade;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.time.LocalDate;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Nível (banda) da ONG pelo volume do banco de talentos e a prioridade das ONGs menores na distribuição em lote.
 * Banco próprio (container à parte) e limiares pequenos (Nível 2 com 2 candidatos, Nível 3 com 4), para não depender
 * dos outros testes nem precisar cadastrar dezenas de pessoas.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(IntegracoesStub.class)
@Testcontainers
@TestPropertySource(properties = {"app.ong.nivel-2-minimo=2", "app.ong.nivel-3-minimo=4"})
class NivelOngTest {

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

    // ---------- limiares (sem banco) ----------
    @Test
    void volumeDefineAFaixaNasBordas() {
        assertEquals(NivelCapacidade.NIVEL_1, NivelCapacidade.paraVolume(0, 50, 200));
        assertEquals(NivelCapacidade.NIVEL_1, NivelCapacidade.paraVolume(49, 50, 200));
        assertEquals(NivelCapacidade.NIVEL_2, NivelCapacidade.paraVolume(50, 50, 200));
        assertEquals(NivelCapacidade.NIVEL_2, NivelCapacidade.paraVolume(199, 50, 200));
        assertEquals(NivelCapacidade.NIVEL_3, NivelCapacidade.paraVolume(200, 50, 200));
        assertEquals(NivelCapacidade.NIVEL_3, NivelCapacidade.paraVolume(5000, 50, 200));
    }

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

    String login(String email, String senha) throws Exception {
        return body(call(HttpMethod.POST, "/api/auth/login",
                "{\"email\":\"%s\",\"senha\":\"%s\"}".formatted(email, senha), null).andExpect(status().isOk())).get("accessToken").asText();
    }

    void verificarEmail(String email) throws Exception {
        String token = emails.ultimoToken(email, "verificar-email");
        call(HttpMethod.POST, "/api/auth/email/verificar", "{\"token\":\"" + token + "\"}", null).andExpect(status().isNoContent());
    }

    record Conta(String id, String token) {
    }

    /** ONG verificada; {@code nivelNoCadastro} é enviado de propósito (o sistema deve ignorá-lo). */
    Conta ongVerificada(String nivelNoCadastro) throws Exception {
        String email = email();
        String id = body(call(HttpMethod.POST, "/api/auth/registro/ong", """
                {"email":"%s","senha":"%s","cnpj":"%s","nivelCapacidade":"%s"}
                """.formatted(email, SENHA, TestCnpjs.com("55"), nivelNoCadastro), null)
                .andExpect(status().isCreated())).get("entidadeId").asText();
        verificarEmail(email);
        call(HttpMethod.POST, "/api/ongs/" + id + "/verificar", null, login(ADMIN_EMAIL, ADMIN_SENHA)).andExpect(status().isOk());
        return new Conta(id, login(email, SENHA));
    }

    Conta empresa() throws Exception {
        String email = email();
        String id = body(call(HttpMethod.POST, "/api/auth/registro/empresa", """
                {"email":"%s","senha":"%s","cnpj":"%s"}
                """.formatted(email, SENHA, TestCnpjs.com("11")), null).andExpect(status().isCreated())).get("entidadeId").asText();
        verificarEmail(email);
        return new Conta(id, login(email, SENHA));
    }

    String candidato(Conta ong, String nome, String cep) throws Exception {
        return body(call(HttpMethod.POST, "/api/ongs/" + ong.id() + "/candidatos", """
                {"nomeCompleto":"%s","dataNascimento":"%s","cep":"%s","modeloTrabalhoPref":"PRESENCIAL",
                 "tags":[],"consentimentoConfirmado":true}
                """.formatted(nome, LocalDate.now().minusYears(30), cep), ong.token()).andExpect(status().isCreated())).get("id").asText();
    }

    // ---------- o nível acompanha o volume ----------
    @Test
    void nivelSobeComOsCandidatosCaiNaAnonimizacaoEIgnoraOQueOCadastroInforma() throws Exception {
        Conta ong = ongVerificada("NIVEL_3");                 // tentativa de escolher o nível: ignorada
        call(HttpMethod.GET, "/api/ongs/" + ong.id() + "/capacidade", null, ong.token())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nivel").value("NIVEL_1"))
                .andExpect(jsonPath("$.candidatosAtivos").value(0))
                .andExpect(jsonPath("$.proximoNivel").value("NIVEL_2"))
                .andExpect(jsonPath("$.faltamParaProximo").value(2));

        String c1 = candidato(ong, "Ana", "01310100");
        call(HttpMethod.GET, "/api/ongs/" + ong.id() + "/capacidade", null, ong.token())
                .andExpect(jsonPath("$.nivel").value("NIVEL_1")).andExpect(jsonPath("$.faltamParaProximo").value(1));
        candidato(ong, "Bia", "01310100");
        call(HttpMethod.GET, "/api/ongs/" + ong.id() + "/capacidade", null, ong.token())
                .andExpect(jsonPath("$.nivel").value("NIVEL_2")).andExpect(jsonPath("$.proximoNivel").value("NIVEL_3"))
                .andExpect(jsonPath("$.faltamParaProximo").value(2));
        candidato(ong, "Caio", "01310100");
        candidato(ong, "Duda", "01310100");
        call(HttpMethod.GET, "/api/ongs/" + ong.id() + "/capacidade", null, ong.token())
                .andExpect(jsonPath("$.nivel").value("NIVEL_3")).andExpect(jsonPath("$.proximoNivel").doesNotExist());

        // anonimizar tira a pessoa da contagem: volta ao Nível 2
        call(HttpMethod.DELETE, "/api/ongs/" + ong.id() + "/candidatos/" + c1, null, ong.token()).andExpect(status().isNoContent());
        call(HttpMethod.GET, "/api/ongs/" + ong.id() + "/capacidade", null, ong.token())
                .andExpect(jsonPath("$.nivel").value("NIVEL_2")).andExpect(jsonPath("$.candidatosAtivos").value(3));
    }

    @Test
    void capacidadeEhSoDaPropriaOng() throws Exception {
        Conta a = ongVerificada("NIVEL_1");
        Conta b = ongVerificada("NIVEL_1");
        call(HttpMethod.GET, "/api/ongs/" + a.id() + "/capacidade", null, b.token()).andExpect(status().isForbidden());
        call(HttpMethod.GET, "/api/ongs/" + a.id() + "/capacidade", null, null).andExpect(status().isUnauthorized());
    }

    // ---------- pool de ONGs: as menores abrem a distribuição ----------
    @Test
    void distribuirEntreOngsComecaPelasMenoresMesmoQuandoACandidataDaMaiorPontuaMais() throws Exception {
        Conta grande = ongVerificada("NIVEL_1");
        for (String n : new String[]{"G1", "G2", "G3", "G4"}) candidato(grande, n, "01001000");   // Nível 3, na Sé (distância 0)
        Conta pequena = ongVerificada("NIVEL_1");
        candidato(pequena, "P1", "01310100");                                                        // Nível 1, a ~2,6 km

        Conta emp = empresa();
        String vaga = body(call(HttpMethod.POST, "/api/empresas/" + emp.id() + "/vagas", """
                {"nivelCargo":"ASSISTENTE","tipoContrato":"FIXO","modeloTrabalho":"PRESENCIAL","cepAtuacao":"01001000"}
                """, emp.token()).andExpect(status().isCreated())).get("id").asText();

        // com uma só vaga na cota, a ONG menor leva: sem a regra, a candidata da ONG maior (mais perto, nota maior) ganharia
        JsonNode uma = body(call(HttpMethod.POST, "/api/vagas/" + vaga + "/matches/sugestoes?raioKm=10&limite=1&distribuir=true",
                null, emp.token()).andExpect(status().isCreated()));
        assertEquals(1, uma.size());
        assertEquals(pequena.id(), uma.get(0).get("ongId").asText(), "a ONG menor abre a distribuição");

        // as demais rodadas seguem alternando entre as ONGs
        JsonNode resto = body(call(HttpMethod.POST, "/api/vagas/" + vaga + "/matches/sugestoes?raioKm=10&limite=2&distribuir=true",
                null, emp.token()).andExpect(status().isCreated()));
        assertEquals(2, resto.size());
        assertEquals(grande.id(), resto.get(0).get("ongId").asText());
    }
}
