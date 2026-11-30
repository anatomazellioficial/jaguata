-- ---------------------------------------------------------------------
-- Chancela da ONG: referência técnica e comportamental escrita no envio do candidato à vaga.
-- (Sem CHECK por status: envios anteriores a esta versão ficam sem texto.)
-- ---------------------------------------------------------------------
ALTER TABLE matches
    ADD COLUMN chancela_tecnica TEXT,
    ADD COLUMN chancela_comportamental TEXT,
    ADD COLUMN chancela_em TIMESTAMPTZ;
