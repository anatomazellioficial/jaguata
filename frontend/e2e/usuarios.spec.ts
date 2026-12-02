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
