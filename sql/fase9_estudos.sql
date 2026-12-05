-- ============================================================================
-- FASE 9 — Histórico de estudo
--
-- Cada bloco concluído vira uma linha própria em `estudos`, que nenhum
-- caminho do app apaga (o JSON de estado é só a área de trabalho do ciclo
-- atual). Também persiste os ciclos usados pela revisão.
--
-- Aditiva e idempotente. Aplicada em produção (migração fase9_estudos).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.estudos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plano_id uuid,
  ciclo int,
  bloco_id text,
  legenda text,
  materia text,
  assunto text,
  item_ids uuid[],
  questoes_feitas int,
  questoes_corretas int,
  minutos int,
  minutos_estimado boolean NOT NULL DEFAULT true,
  concluido_em timestamptz NOT NULL DEFAULT now(),
  client_event_id uuid NOT NULL,
  UNIQUE (user_id, client_event_id)
);

CREATE INDEX IF NOT EXISTS estudos_user_data_idx
  ON public.estudos (user_id, concluido_em DESC);

ALTER TABLE public.estudos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS estudos_aluno_proprio ON public.estudos;
CREATE POLICY estudos_aluno_proprio ON public.estudos
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS estudos_professor_atribuidos ON public.estudos;
CREATE POLICY estudos_professor_atribuidos ON public.estudos
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.plano_atribuicoes pa
      WHERE pa.aluno_id = estudos.user_id
        AND pa.professor_id = (SELECT auth.uid())
    )
  );

-- Backfill: conclusões já registradas em eventos_estudo. Ciclo e minutos
-- não eram gravados: ficam NULL (legado).
INSERT INTO public.estudos
  (user_id, plano_id, ciclo, bloco_id, legenda, materia, assunto,
   questoes_feitas, questoes_corretas, minutos, minutos_estimado,
   concluido_em, client_event_id)
SELECT
  e.user_id,
  CASE WHEN (pr.estado->'planoAdotado'->>'id') ~ '^[0-9a-f-]{36}$'
       THEN (pr.estado->'planoAdotado'->>'id')::uuid END,
  NULL,
  e.payload->>'bloco_id',
  e.payload->>'legenda',
  e.payload->>'materia',
  NULLIF(e.payload->>'assunto', ''),
  NULLIF(e.payload->'questoes'->>'feitas', '')::int,
  NULLIF(e.payload->'questoes'->>'corretas', '')::int,
  NULL,
  true,
  e.criado_em,
  e.client_event_id
FROM public.eventos_estudo e
LEFT JOIN public.progresso pr ON pr.user_id = e.user_id
WHERE e.tipo = 'bloco_concluido'
ON CONFLICT (user_id, client_event_id) DO NOTHING;

-- Revisão: ciclos em que o item foi estudado e revisado pela última vez.
-- Antes ficavam só em memória e se perdiam a cada recarga da página.
ALTER TABLE public.edital_progresso ADD COLUMN IF NOT EXISTS ciclo_visto int;
ALTER TABLE public.edital_progresso ADD COLUMN IF NOT EXISTS ultimo_ciclo_revisado int;
