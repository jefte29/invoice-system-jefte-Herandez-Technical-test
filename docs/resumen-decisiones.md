# Resumen de decisiones arquitectónicas

Invoicer administra clientes y productos, emite facturas con ITBMS en USD y sigue su cobro. El criterio de diseño fue que las reglas de facturación sean correctas y fáciles de probar, sin complejidad que un producto de este tamaño no necesita.

## Estructura adoptada

El backend es un monolito modular en NestJS sobre PostgreSQL, dividido en autenticación, clientes, productos, facturas y reportes. Cada módulo separa dominio, aplicación, infraestructura y presentación; los casos de uso solo conocen interfaces que Prisma implementa. La factura protege sus líneas, importes y estados. La interfaz es React con Vite, una alternativa a Vue que el enunciado permite ([ADR-002](decisions/ADR-002-react-en-lugar-de-vue.md)).

## Reglas de facturación

Para que no se descuadre ni un centavo, el dinero no se calcula con `number`, que falla con decimales (`0.1 + 0.2` no da `0.3`). El servidor hace las cuentas con decimales exactos, redondea cada línea antes de sumar y entrega los importes como texto.

Una factura nace como borrador, el único estado en el que puede cambiarse. Al emitirse queda fija: después solo puede pagarse o anularse. En ese momento recibe su número `INV-AAAA-000001`, dentro de una transacción: si algo falla, no se guarda nada y el número no se desperdicia.

Dos personas pueden tener abierta la misma factura. Si una la paga y la otra, que aún la ve emitida, intenta anularla, el sistema comprueba que la factura ya cambió de estado y rechaza la segunda acción en lugar de pisar el pago.

Por último, la factura guarda su propia copia de los datos del cliente y de los productos, tomada al crear el borrador. Si luego cambia un precio o una dirección, las facturas existentes no se alteran.

Se asumió que el impuesto es el ITBMS de Panamá (0, 7, 10 o 15 %) y que las fechas siguen su zona horaria.

## API y entrega

Los errores salen con un formato único y sin detalles internos ([ADR-001](decisions/ADR-001-error-handling-http-contract.md)). El inicio de sesión usa un JWT en cookie `HttpOnly` y contraseñas con scrypt ([ADR-003](decisions/ADR-003-cookie-jwt-authentication.md)). El reporte mensual es una consulta de solo lectura ([ADR-004](decisions/ADR-004-mensual.md)). Docker Compose levanta la base, la API y la web en un solo origen ([despliegue](despliegue-docker.md)).

## Compromisos asumidos

- **Monolito en lugar de microservicios**, sin CQRS ni Event Sourcing: menos piezas a cambio de no escalar por partes.
- **Sin *refresh token*:** es más simple, pero al vencer la sesión se pierde lo no guardado y cerrar sesión no revoca un token copiado.
- **Sin control de versión entre dos ediciones del mismo borrador:** prevalece la última.
- **Fechas de emisión pasadas permitidas:** la numeración sigue el año de `issueDate`, no el orden en que se emite.
- **Clientes y productos se paginan en el navegador**, suficiente para catálogos pequeños.
- **Compose pensado para uso local por HTTP.**

## Qué mejoraría con más tiempo

1. Copiar los datos del cliente al emitir, y no solo al crear el borrador.
2. Versionar el borrador para avisar de ediciones simultáneas, y tratar la identificación fiscal sin distinguir mayúsculas.
3. Añadir roles, auditoría, límite de intentos de acceso y sesiones renovables.
4. Incorporar integración continua, logs con `correlationId` y pruebas del frontend.
5. Ofrecer pagos parciales, exportación a PDF y Excel, y paginación en el servidor para los catálogos.
