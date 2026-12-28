# Reporte mensual por cliente

Consulta de solo lectura sobre PostgreSQL. La vista está en `/reportes`.

## Endpoint

`GET /api/reports/monthly?fromMonth=YYYY-MM&toMonth=YYYY-MM[&customerId=UUID]`

| Parámetro | Obligatorio | Regla |
|---|---|---|
| `fromMonth` | Sí | Primer mes incluido |
| `toMonth` | Sí | Último mes incluido; no anterior a `fromMonth`; máximo 24 meses |
| `customerId` | No | Limita el reporte a un cliente |

Respuesta `200`: lista ordenada por mes (el más reciente primero) y nombre del cliente. Un período sin facturas devuelve `[]`.

```json
[
  {
    "month": "2026-12",
    "customerId": "…",
    "customerName": "Comercial Istmo S.A.",
    "invoiceCount": 2,
    "invoicedTotal": "214.00",
    "collectedTotal": "107.00",
    "pendingTotal": "107.00"
  }
]
```

Los filtros inválidos devuelven `400`.

## Significado de los totales (USD)

- El mes es el de `issueDate` (fecha de emisión).
- `invoiceCount`: número de facturas `EMITIDA` y `PAGADA`.
- `invoicedTotal`: `EMITIDA` + `PAGADA`.
- `collectedTotal`: `PAGADA`. Es lo ya pagado de las facturas **emitidas** ese mes, no el dinero recibido durante el mes: una factura de noviembre pagada en diciembre cuenta en noviembre.
- `pendingTotal`: `EMITIDA`.
- `BORRADOR` y `ANULADA` no se incluyen.
- `customerName` es el nombre actual del cliente, no el guardado en la factura.
- No hay fila de total general: el frontend no calcula importes.

## Cómo probarlo

- `npm test` y `npm run test:e2e` (rango de meses y filtros) y `npm run test:integration` (agregación en PostgreSQL) desde `backend/`.
- Carpeta «Reporte mensual» de `backend/test/postman/Invoicer-Backend.postman_collection.json`.
