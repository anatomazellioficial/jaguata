-- ---------------------------------------------------------------------
-- Suspensão de contas pela administração: a conta suspensa não entra nem renova a sessão.
-- ---------------------------------------------------------------------
ALTER TABLE usuarios
    ADD COLUMN suspenso_em TIMESTAMPTZ,
    ADD COLUMN suspenso_motivo VARCHAR(200);

CREATE INDEX idx_usuarios_suspensos ON usuarios (suspenso_em) WHERE suspenso_em IS NOT NULL;
