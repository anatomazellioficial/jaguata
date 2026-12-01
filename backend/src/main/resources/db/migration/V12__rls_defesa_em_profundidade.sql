-- ---------------------------------------------------------------------
-- Defesa em profundidade para hospedagens que expõem o schema public por uma API de dados (ex.: Supabase/PostgREST):
-- liga a Row Level Security (sem políticas = ninguém lê nem escreve por essa via) em todas as tabelas e tira os
-- privilégios dos papéis de API (anon e authenticated), quando existirem.
--
-- O backend não é afetado: ele conecta como dono das tabelas (que ignora a RLS) e é a única porta de entrada.
-- ATENÇÃO: tabelas criadas em migrations futuras precisam repetir isto (ENABLE ROW LEVEL SECURITY).
-- ---------------------------------------------------------------------
DO $$
DECLARE
    t record;
BEGIN
    -- flyway_schema_history fica de fora: o Flyway a mantém travada durante a migração (ligar a RLS aqui espera para sempre).
    -- Ela não é lida pela API de dados porque os privilégios de anon/authenticated são revogados abaixo.
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'flyway_schema_history' LOOP
        BEGIN
            EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
        EXCEPTION WHEN insufficient_privilege THEN
            RAISE NOTICE 'RLS não aplicada em % (tabela de extensão)', t.tablename;
        END;
    END LOOP;

    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
        REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
        REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
    END IF;
END $$;
