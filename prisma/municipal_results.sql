-- Aplicar antes de desplegar el código de resultados del Municipal.
ALTER TABLE "tournaments"
  ADD COLUMN IF NOT EXISTS "municipalResults" JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "municipalVersion" INTEGER NOT NULL DEFAULT 0;
