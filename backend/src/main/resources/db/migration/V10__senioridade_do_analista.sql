-- ---------------------------------------------------------------------
-- Analista em três níveis (Júnior, Pleno, Sênior): a senioridade só existe para vagas de ANALISTA.
-- Vagas de Analista anteriores a esta versão ficam como PLENO.
-- ---------------------------------------------------------------------
ALTER TABLE vagas ADD COLUMN senioridade VARCHAR(10);

UPDATE vagas SET senioridade = 'PLENO' WHERE nivel_cargo = 'ANALISTA';

ALTER TABLE vagas
    ADD CONSTRAINT ck_vagas_senioridade CHECK (
        (nivel_cargo = 'ANALISTA' AND senioridade IN ('JUNIOR', 'PLENO', 'SENIOR'))
        OR (nivel_cargo <> 'ANALISTA' AND senioridade IS NULL)
    );
