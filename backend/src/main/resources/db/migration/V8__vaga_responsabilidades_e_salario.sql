-- ---------------------------------------------------------------------
-- Vaga: responsabilidades (escolhidas no template do cargo) e faixa salarial mensal (R$, opcional)
-- ---------------------------------------------------------------------
ALTER TABLE vagas
    ADD COLUMN responsabilidades TEXT,
    ADD COLUMN salario_min INTEGER,
    ADD COLUMN salario_max INTEGER,
    ADD CONSTRAINT ck_vagas_salario CHECK (
        (salario_min IS NULL AND salario_max IS NULL)
        OR (salario_min IS NOT NULL AND salario_max IS NOT NULL AND salario_min > 0 AND salario_max >= salario_min)
    );
