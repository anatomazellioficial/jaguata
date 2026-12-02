import { expect, test } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_SENHA, SENHA, aguardarEmail, registrar } from "./apoio";

test("administração suspende, reativa e envia link de senha", async ({ page, request, browser, baseURL }) => {
  const email = `usuarios-${Date.now()}@e2e.test`;
  await registrar(request, "empresa", email);

  await page.goto("/login");
  await page.getByLabel("E-mail").fill(ADMIN_EMAIL);
  await page.getByLabel("Senha").fill(ADMIN_SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/admin/);

  await page.getByRole("tab", { name: "Usuários" }).click();
  await page.getByLabel(/Buscar/).fill(email);
  const linha = page.getByRole("listitem").filter({ hasText: email });
  await expect(linha).toBeVisible();

  await linha.getByRole("button", { name: /Enviar link de senha/ }).click();
  await expect(page.getByText("Link de redefinição de senha enviado")).toBeVisible();

  await linha.getByRole("button", { name: /Suspender/ }).click();
  await page.getByLabel(/Motivo/).fill("Teste e2e");
  await page.getByRole("button", { name: "Suspender conta" }).click();
  await expect(linha.getByText(/Suspensa em/)).toBeVisible();
  await aguardarEmail(request, email, "suspensa");

  // a pessoa suspensa não entra e vê o aviso
  const ctx = await browser.newContext({ baseURL });
  const outra = await ctx.newPage();
  await outra.goto("/login");
  await outra.getByLabel("E-mail").fill(email);
  await outra.getByLabel("Senha").fill(SENHA);
  await outra.getByRole("button", { name: "Entrar" }).click();
  await expect(outra.getByText(/conta está suspensa/i)).toBeVisible();
  await ctx.close();

  await linha.getByRole("button", { name: /Reativar/ }).click();
  await expect(linha.getByText(/Suspensa em/)).toHaveCount(0);
});

test("administração convida outro administrador, que define a senha pelo link e entra", async ({ page, request, browser, baseURL }) => {
  const novo = `admin-${Date.now()}@e2e.test`;
  const senhaNova = "senha-do-novo-admin-2026";

  await page.goto("/login");
  await page.getByLabel("E-mail").fill(ADMIN_EMAIL);
  await page.getByLabel("Senha").fill(ADMIN_SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/admin/);
  await page.getByRole("tab", { name: "Usuários" }).click();

  await page.getByRole("button", { name: "Convidar administrador" }).click();
  await page.getByLabel("E-mail da pessoa").fill(novo);
  await page.getByRole("button", { name: "Enviar convite", exact: true }).click();
  await expect(page.getByText("Convite enviado.")).toBeVisible();

  const email = await aguardarEmail(request, novo, "Convite");
  const token = /redefinir-senha\?token=([\w-]+)/.exec(email.texto)?.[1];
  expect(token).toBeTruthy();

  // a pessoa convidada, em outro navegador, cria a senha e entra na administração
  const ctx = await browser.newContext({ baseURL });
  const outra = await ctx.newPage();
  await outra.goto(`/redefinir-senha?token=${token}`);
  // preencher antes da hidratação da página é desfeito pelo React: repete até o valor permanecer
  for (const i of [0, 1]) {
    const campo = outra.locator("input[type=password]").nth(i);
    await expect(async () => {
      await campo.fill(senhaNova);
      await expect(campo).toHaveValue(senhaNova, { timeout: 500 });
    }).toPass({ timeout: 10_000 });
  }
  await outra.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(outra.getByText("Todas as sessões foram encerradas")).toBeVisible();
  await outra.goto("/login");
  await outra.getByLabel("E-mail").fill(novo);
  await outra.getByLabel("Senha").fill(senhaNova);
  await outra.getByRole("button", { name: "Entrar" }).click();
  await outra.waitForURL(/\/admin/);
  await ctx.close();
});

test("quem já está logado e clica em Entrar vai direto ao painel", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(ADMIN_EMAIL);
  await page.getByLabel("Senha").fill(ADMIN_SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/admin/);
  await page.goto("/");
  await page.getByRole("link", { name: "Entrar", exact: true }).click();
  await page.waitForURL(/\/admin/);
});

test("o campo do convite mantém o foco enquanto se digita", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(ADMIN_EMAIL);
  await page.getByLabel("Senha").fill(ADMIN_SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/admin/);
  await page.getByRole("tab", { name: "Usuários" }).click();
  await page.getByRole("button", { name: "Convidar administrador" }).click();
  const campo = page.getByLabel("E-mail da pessoa");
  await campo.click();
  await page.keyboard.type("pessoa@exemplo.com");   // tecla a tecla: o foco não pode sair do campo
  await expect(campo).toBeFocused();
  await expect(campo).toHaveValue("pessoa@exemplo.com");
});
