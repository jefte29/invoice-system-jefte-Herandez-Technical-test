-- Conserva el orden en que se escribieron las líneas de cada factura.
ALTER TABLE "invoice_lines" ADD COLUMN "position" INTEGER;

-- El orden original de las líneas existentes no se guardó: se mantiene el que la API mostraba (por id).
UPDATE "invoice_lines" AS line
SET "position" = ordered."position"
FROM (
    SELECT "id", ROW_NUMBER() OVER (PARTITION BY "invoice_id" ORDER BY "id") - 1 AS "position"
    FROM "invoice_lines"
) AS ordered
WHERE line."id" = ordered."id";

ALTER TABLE "invoice_lines" ALTER COLUMN "position" SET NOT NULL;
ALTER TABLE "invoice_lines" ADD CONSTRAINT "invoice_lines_position_non_negative" CHECK ("position" >= 0);

-- El índice único cubre también las búsquedas por invoice_id.
DROP INDEX "invoice_lines_invoice_id_idx";
CREATE UNIQUE INDEX "invoice_lines_invoice_id_position_key" ON "invoice_lines"("invoice_id", "position");
