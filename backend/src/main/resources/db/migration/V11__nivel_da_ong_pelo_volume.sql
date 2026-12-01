-- ---------------------------------------------------------------------
-- A banda (Nível 1, 2 ou 3) passa a ser calculada pelo volume do banco de talentos (candidatos ativos).
-- Recalcula as ONGs existentes com os limiares padrão (50 e 200).
-- ---------------------------------------------------------------------
UPDATE ongs SET nivel_capacidade = 'NIVEL_1';

UPDATE ongs o
   SET nivel_capacidade = (CASE WHEN n.total >= 200 THEN 'NIVEL_3' ELSE 'NIVEL_2' END)::nivel_capacidade
  FROM (SELECT ong_id, COUNT(*) AS total FROM candidatos WHERE anonimizado_em IS NULL GROUP BY ong_id) n
 WHERE n.ong_id = o.id AND n.total >= 50;
