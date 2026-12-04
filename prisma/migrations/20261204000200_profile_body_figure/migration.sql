-- Figura del holograma del panel (elegida por el usuario)
ALTER TABLE "profiles" ADD COLUMN "bodyFigure" TEXT;
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_bodyFigure_check" CHECK ("bodyFigure" IS NULL OR "bodyFigure" IN ('female', 'male'));
