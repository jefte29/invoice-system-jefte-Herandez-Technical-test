# Guía de análisis e implementación — Prueba técnica Invoicer

**Proyecto:** API de facturación «Invoicer»  
**Stack propuesto:** NestJS + TypeScript + PostgreSQL + Prisma + React + Vite  
**Organización:** monorepo sencillo  
**Modalidad:** Docker Compose (full stack: PostgreSQL + API + frontend) y desarrollo local opcional  
**Plan:** dos días de trabajo  
**Documento base:** *Prueba Técnica: Invoicer — Davey Resource Group*, 4 páginas.

> Esta guía separa los requisitos expresos del enunciado de las decisiones técnicas propuestas. Las propuestas no deben presentarse como requisitos originales: son criterios razonados para construir una solución coherente, defendible y acotada al tiempo disponible.

---

## 0. Resumen ejecutivo y decisiones iniciales

La prueba solicita una API REST con NestJS para administrar clientes, productos/servicios y facturas, junto con una interfaz web mínima. La evaluación se concentra en el backend: arquitectura, reglas del dominio de facturación y pruebas. No conviene dedicar el tiempo a crear una interfaz visual compleja ni a añadir muchas funcionalidades opcionales antes de cerrar el núcleo.

### Decisiones recomendadas

| Tema | Decisión | Motivo |
|---|---|---|
| Backend | NestJS + TypeScript estricto | Es obligatorio en el enunciado. |
| Base de datos | PostgreSQL | Es obligatorio. |
| ORM | Prisma | Es la opción sugerida; ofrece tipado y migraciones. Mantenerlo aislado en infraestructura. |
| Frontend | React + Vite + TypeScript, SPA | Está permitido como alternativa a Vue 3 si se justifica. Es suficiente para una UI mínima que consume una API REST. |
| Moneda | USD (`currency = 'USD'`) | Se confirmó una sola moneda; no hace falta persistir un código de moneda por factura ni desarrollar multidivisa. |
| Impuesto | ITBMS como impuesto de la línea | Usar tasas de referencia 0%, 7%, 10% y 15%; el 7% es la tarifa general y existen categorías específicas con 10% y 15%. |
| Precio e impuesto de línea | Editables en el borrador, con el catálogo como valor predeterminado | Permite cotizar una factura sin modificar el producto maestro; guardar snapshots en cada línea. |
| Cantidad | Decimal de hasta tres posiciones | Permite facturar servicios por horas o cantidades fraccionarias; una unidad indivisible se representa con cantidad entera. |
| BFF | No implementarlo | No se necesita SSR, sesión de servidor ni una capa adicional para esta prueba local. |
| Arquitectura | Clean Architecture organizada por módulos funcionales, con DDD táctico selectivo | Coincide con la separación solicitada sin añadir capas que no aporten valor. |
| Monorepo | Sí, simple, con `backend/` y `frontend/` | Mantiene una sola entrega y facilita instrucciones y scripts. No usar Nx/Turborepo para esta prueba. |
| Ejecución | Todo empaquetado con Docker Compose (PostgreSQL con migraciones y seed inicial, API NestJS y frontend React) | Permite levantar el entorno completo de forma reproducible con un solo comando; también puede ejecutarse localmente con npm durante desarrollo. |
| Pruebas | Jest: dominio, casos de uso y e2e | La rúbrica asigna 15 puntos a las pruebas y exige casos de uso con repositorios simulados. |
| Extras | `GET /api/health` (seleccionado); reporte mensual solo si sobra tiempo | Mantiene el alcance enfocado en el núcleo. |

### Distribución del puntaje según el enunciado

| Criterio | Puntos base | Consecuencia para el plan |
|---|---:|---|
| API REST funcional | 20 | Clientes, productos y facturas deben operar de extremo a extremo. |
| Arquitectura y organización | 25 | Es el criterio de mayor peso: respetar módulos, capas, casos de uso y puertos de repositorio. |
| Reglas de negocio de factura | 20 | Cálculos, transiciones y numeración concurrente no pueden quedar como lógica del controlador. |
| Pruebas backend | 15 | Probar reglas críticas y al menos tres casos de uso con mocks/fakes. |
| Documentación técnica | 10 | README, diagrama ER, diagrama de clases y decisiones. |
| Frontend mínimo | 5 | Una pantalla funcional basta: listado, formulario de líneas dinámicas y acciones de estado. |

**Orden de prioridad:** reglas de negocio y persistencia correcta → pruebas backend → arquitectura clara → API documentada → frontend mínimo → extras.

---

## 1. Revisión de tus reglas: contradicciones, matices y resolución

### 1.1 NestJS se mantiene

No existe contradicción. NestJS, Node.js 20+ y TypeScript estricto son obligatorios. PostgreSQL también es obligatorio. El ORM queda a elección; Prisma es sugerido, no impuesto.

**Ajuste de versión:** aunque el documento dice Node.js 20+, Node 20 aparece actualmente como End-of-Life. Para iniciar el proyecto, utilizar una versión LTS mantenida —por ejemplo **Node.js 22 LTS** (instalado en este equipo: `v22.22.2`) o Node.js 24 LTS— y comprobar que NestJS, Prisma y Vite soportan la versión elegida. No utilizar Node 27 Alpha para una prueba técnica.

### 1.2 React + Vite frente a Vue 3

El enunciado declara Vue 3 + TypeScript como frontend obligatorio mínimo, pero permite expresamente React o Angular cuando no se domina Vue, con la condición de justificar brevemente la elección. Por tanto, React no contradice el PDF.

**Decisión:** usar React + Vite + TypeScript como SPA.

**Justificación que puede quedar en el README:**

> Se utiliza React con Vite y TypeScript como alternativa permitida por el enunciado. La interfaz solicitada es pequeña y está orientada a consumir una API REST; React permite implementar el listado, el formulario de factura y las acciones de estado sin introducir complejidad adicional. Se prioriza entregar una interfaz funcional y concentrar el esfuerzo en la arquitectura, las reglas de negocio y las pruebas del backend.

### 1.3 SPA o BFF

**Mantener SPA.** El alcance original no solicitaba autenticación, pero posteriormente se añadió login con JWT en cookie HttpOnly gestionado por el backend. La SPA sigue consumiendo la API NestJS directamente; compartir el origen permitido mediante `WEB_ORIGIN` y enviar credenciales no requiere agregar SSR ni un BFF para esta prueba.

Flujo recomendado:

```text
Navegador (React + Vite)
        |
        | HTTP / JSON
        v
API REST (NestJS)
        |
        | puertos / adaptadores
        v
PostgreSQL (Prisma)
```

Configurar CORS para el origen local de Vite. La URL de la API debe venir de una variable `VITE_API_URL`. No colocar secretos en variables `VITE_*`, porque son variables expuestas al navegador.

### 1.4 DDD y Clean Architecture

No son alternativas excluyentes. El PDF ya pide separación por dominio, aplicación, infraestructura y presentación, y solicita reglas de negocio fuera de los controladores. Es razonable aplicar Clean Architecture y usar DDD táctico en el módulo de facturas.

**No implementar DDD estratégico completo.** No hay suficiente alcance para bounded contexts múltiples, mensajería entre dominios, CQRS separado, Event Sourcing ni microservicios. La prueba se resuelve con un monolito modular.

Elementos recomendados:

| Elemento | ¿Implementarlo? | Aplicación concreta |
|---|---|---|
| Entity | Sí | `Customer`, `Product` e `Invoice`. |
| Aggregate Root | Sí, especialmente `Invoice` | La factura controla sus líneas, totales y transiciones. |
| Value Object | Sí, de forma selectiva | `Money`, `TaxRate` y `InvoiceNumber`. |
| Repository interface | Sí, obligatorio | Interfaces de repositorio en aplicación/dominio; Prisma solo en infraestructura. |
| Repository implementation | Sí, obligatorio | Adaptadores Prisma que implementan las interfaces. |
| Use Cases / Application Services | Sí, obligatorio | Crear factura, editar borrador, emitir, pagar, anular y consultar. |
| Domain Service | No inicialmente | Solo agregarlo si una regla realmente no pertenece a una entidad/VO. |
| Domain Events | No inicialmente | Es opcional y no hay un consumidor que justifique añadir un bus de eventos. |
| Unit of Work | Solo si se necesita para transacciones | Para emitir, encapsular la asignación del consecutivo y el cambio de estado en una transacción. |
| CQRS / Event Sourcing | No | Exceso de arquitectura para el alcance y tiempo. |

### 1.5 Monorepo

No contradice el enunciado. Se recomienda un monorepo sencillo porque hay una API y una interfaz que se entregan juntas. No se necesita una plataforma de monorepo avanzada.

**Regla:** mantener límites claros entre backend y frontend. No importar clases de dominio del backend desde React. El contrato de integración es HTTP/OpenAPI, no compartir entidades de dominio.

### 1.6 Tiempo: dos días, 72 horas y 4–6 horas

El PDF fija un plazo de entrega de **72 horas desde la recepción** y, por separado, indica una **dedicación estimada de 4 a 6 horas**. Tu propuesta de terminar en dos días cabe dentro de las 72 horas; no es una contradicción de calendario. Sí hay una diferencia entre dos días disponibles y solo 4–6 horas efectivas de trabajo.

Esta guía plantea dos jornadas con aproximadamente **8–10 horas efectivas en total**, porque incluye diseño, backend, pruebas, frontend y documentación. Si el límite real fuese estrictamente 4–6 horas de dedicación total, se debe reducir la profundidad de extras y el pulido visual, sin recortar la numeración concurrente ni las pruebas de dominio.

### 1.7 Nice-to-have

No intentar implementar todos los extras. La calidad de la funcionalidad base vale más que una lista larga de extras incompletos.

**Prioridad acordada:**

1. **Health check (`GET /api/health`).** Seleccionado para verificar disponibilidad de la API y conectividad con PostgreSQL.
2. **Reporte mensual por cliente, solo si sobra tiempo.** Iniciarlo únicamente cuando todos los requisitos principales, Docker Compose y las pruebas críticas estén terminados. Mantener el alcance de solo lectura y usar PostgreSQL existente, sin Redis ni servicios externos.
3. **Autenticación backend con JWT en cookie HttpOnly.** Añadida posteriormente por solicitud explícita; se usa configuración de entorno, usuario inicial del seed y un access token de duración corta, sin refresh tokens. La SPA ya incluye login, rutas protegidas y cierre de sesión.
4. **Otros extras (opcionales, no comprometidos):** logging estructurado/`correlationId` y CI básica de GitHub Actions solo si queda margen. El `correlationId` se deja para el final, después de completar y validar el reporte.

**No priorizar en esta prueba:** roles y permisos avanzados, refresh tokens, Redis (no hay una necesidad de rendimiento demostrada), Excel/PDF (trabajo de formato que no fortalece el núcleo), pagos parciales (cambian el modelo y las reglas de saldo), soft delete + auditoría (añaden reglas y consultas), ni eventos de dominio sin consumidor real.

---

## 2. Requisitos que deben quedar cubiertos

### 2.1 Clientes

- Crear, consultar, listar, actualizar y eliminar clientes.
- Campos: nombre, identificación fiscal única, correo electrónico, dirección y teléfono.
- Reglas: identificación fiscal no duplicada; validar formato básico de correo; no eliminar un cliente que ya esté referenciado por facturas.

### 2.2 Productos y servicios

- Crear, consultar, listar, actualizar y eliminar productos/servicios.
- Campos: código único, nombre, descripción, precio unitario y porcentaje de impuesto.
- Reglas: código único; precio no negativo; impuesto dentro del rango definido; no eliminar productos incluidos en líneas de factura.

### 2.3 Facturas

- Crear una factura en estado `BORRADOR` con cliente, fecha de emisión, vencimiento y una o más líneas.
- Cada línea puede tomar el precio y la tasa del producto como valores predeterminados, pero permite sobrescribirlos manualmente en el borrador.
- Calcular subtotal, ITBMS y total en el backend.
- Utilizar USD y precisión decimal; nunca utilizar `number` de JavaScript para realizar operaciones monetarias ni cálculos de cantidad.
- Asignar el número `INV-AAAA-000001` al emitir, no al crear el borrador.
- Garantizar números únicos y consecutivos ante solicitudes concurrentes.
- Transiciones:

```text
BORRADOR ───────> EMITIDA ───────> PAGADA
                       |
                       └────────> ANULADA

PAGADA y ANULADA son estados finales.
```

- Solo editar mientras permanezca en `BORRADOR`.
- Listar con paginación y filtros por estado y cliente.
- Responder incumplimientos con errores claros, tipados y consistentes.

### 2.4 Frontend mínimo

- Listado de facturas con número, cliente, fecha, total y estado.
- Formulario de factura con una o más líneas que se puedan agregar/quitar dinámicamente.
- En cada línea, mostrar cantidad, precio unitario y tasa ITBMS; permitir cambiar precio/tasa y recalcular visualmente solo como vista previa. El backend conserva la autoridad del cálculo.
- Acciones para emitir, pagar y anular según el estado actual.
- Indicadores de carga y mensajes de error de la API.

### 2.5 Requisitos técnicos transversales

- Migraciones y seed.
- Swagger/OpenAPI.
- Jest.
- DTOs validados.
- Casos de uso dependientes de interfaces, no de Prisma.
- Pruebas unitarias de cálculo, transiciones y numeración.
- Pruebas unitarias de al menos tres casos de uso con mocks/fakes.
- Una o dos pruebas e2e de facturas son deseables dentro del alcance principal.

---

## 3. Arquitectura propuesta

### 3.1 Estilo arquitectónico

**Monolito modular con Clean Architecture y DDD táctico selectivo.**

- **Módulos:** `customers`, `products`, `invoices`.
- **Domain:** entidades, objetos de valor, enums, errores y reglas invariantes.
- **Application:** casos de uso y puertos/interfaces que necesitan para operar.
- **Infrastructure:** Prisma, PostgreSQL, implementación de repositorios y transacciones.
- **Presentation:** controladores HTTP, DTOs, serialización y documentación Swagger.

La dependencia de código debe apuntar hacia el dominio:

```text
Presentation ───────> Application ───────> Domain
                           ^
                           |
Infrastructure ────────────┘

Domain no importa NestJS, Prisma, HTTP ni código de infraestructura.
Application depende de interfaces/puertos, no de adaptadores concretos.
Infrastructure implementa los puertos definidos hacia dentro.
```

### 3.2 Responsabilidad de cada capa

| Capa | Debe contener | No debe contener |
|---|---|---|
| Domain | `Invoice`, `InvoiceLine`, `Money`, `TaxRate`, `InvoiceStatus`, reglas y errores de negocio | Decoradores de Nest, `PrismaClient`, DTO HTTP, consultas SQL. |
| Application | `CreateInvoiceUseCase`, `IssueInvoiceUseCase`, contratos de repositorio, coordinación de operaciones | `Prisma.invoice.findMany`, `@Controller`, reglas duplicadas. |
| Infrastructure | `PrismaService`, `PrismaInvoiceRepository`, transacción y mapeadores Prisma ↔ dominio | Lógica de estado duplicada en condiciones del ORM. |
| Presentation | `InvoicesController`, DTOs, validación, filtro de excepciones, Swagger | Cálculo de impuestos, asignación de número, reglas de transición. |

### 3.3 Estructura de carpetas propuesta

```text
Prueba-Tecnica-Facturacion/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── customers/
│   │   │   │   ├── domain/
│   │   │   │   ├── application/
│   │   │   │   ├── infrastructure/
│   │   │   │   ├── presentation/
│   │   │   │   └── customers.module.ts
│   │   │   │
│   │   │   ├── products/
│   │   │   │   ├── domain/
│   │   │   │   ├── application/
│   │   │   │   ├── infrastructure/
│   │   │   │   ├── presentation/
│   │   │   │   └── products.module.ts
│   │   │   │
│   │   │   └── invoices/
│   │   │       ├── domain/
│   │   │       │   ├── entities/
│   │   │       │   ├── value-objects/
│   │   │       │   ├── enums/
│   │   │       │   ├── services/
│   │   │       │   └── errors/
│   │   │       ├── application/
│   │   │       │   ├── use-cases/
│   │   │       │   └── ports/
│   │   │       ├── infrastructure/
│   │   │       │   └── persistence/
│   │   │       │       └── prisma/
│   │   │       ├── presentation/
│   │   │       │   ├── controllers/
│   │   │       │   └── dtos/
│   │   │       └── invoices.module.ts
│   │   │
│   │   ├── shared/
│   │   ├── app.module.ts
│   │   └── main.ts
│   │
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   │
│   ├── test/
│   │   ├── e2e/
│   │   └── integration/
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── features/
│   │   │   ├── customers/
│   │   │   ├── products/
│   │   │   └── invoices/
│   │   ├── components/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── App.tsx
│   └── package.json
│
├── docs/
│   ├── architecture/
│   ├── diagrams/
│   └── decisions/
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

> **Convención de nombres y límites:** usar `customers` de forma consistente en todo el proyecto (módulo, rutas `/api/customers`, tabla `customers`, FK `customer_id`, errores `CUSTOMER_NOT_FOUND` y feature `frontend/src/features/customers/`). `invoices/domain/enums/` aloja `InvoiceStatus`, y `backend/test/` separa pruebas `e2e/` e `integration/` (incluyendo concurrencia). En `frontend/src/features/` no se duplica lógica de negocio: solo UI y tipos del contrato HTTP.

### 3.4 Inyección de dependencias

TypeScript elimina las interfaces en tiempo de ejecución; NestJS necesita un token de inyección. Definir un `Symbol` o una clase abstracta como token. Ejemplo conceptual:

```ts
export const INVOICE_REPOSITORY = Symbol('INVOICE_REPOSITORY');

export interface InvoiceRepository {
  findById(id: string): Promise<Invoice | null>;
  save(invoice: Invoice): Promise<void>;
  // Operación atómica descrita en la sección de numeración.
}
```

Registrar la implementación en el módulo de infraestructura con un provider `useClass` y utilizar `@Inject(INVOICE_REPOSITORY)` en el caso de uso. No inyectar `PrismaService` dentro de `IssueInvoiceUseCase`.

---


### 3.5 Máquina de estados de la factura

**¿Se puede utilizar una librería existente? Sí.** Una opción válida es [XState](https://stately.ai/docs/xstate/v5), cuya versión 5 estable permite definir máquinas de estados tipadas en TypeScript y utilizarlas tanto en backend como en frontend. La documentación actual también indica que XState v6 está en beta; para evitar APIs en evolución, si se decide incorporarlo a esta prueba se debe utilizar la rama estable v5.

**Decisión recomendada para esta prueba: no añadir XState al backend inicialmente.** El ciclo de vida solicitado es pequeño y fijo: `BORRADOR → EMITIDA → PAGADA` y `EMITIDA → ANULADA`. Un motor genérico de máquinas de estados aportaría poco valor adicional frente a una política de transición explícita en el dominio, y consumiría tiempo de aprendizaje e integración que conviene dedicar a concurrencia y pruebas.

Esto no significa distribuir condicionales por los casos de uso. La transición debe estar centralizada en el dominio, por ejemplo en `Invoice` o en un servicio puro `InvoiceStateMachine`, y debe ser la única autoridad para decidir si una transición es válida. Puede exponerse una operación como `transition(event)` o `changeStatus(nextStatus)` que:

1. Lea el estado actual de la factura.
2. Compruebe la transición contra una tabla explícita de estados/eventos permitidos.
3. Rechace las transiciones no permitidas con un error de dominio tipado.
4. Devuelva o aplique el nuevo estado sin realizar consultas a la base de datos.

Modelo de transición esperado:

```text
Estado actual   Evento       Estado siguiente
BORRADOR        EMITIR       EMITIDA
EMITIDA         PAGAR        PAGADA
EMITIDA         ANULAR       ANULADA
```

`PAGADA` y `ANULADA` no tienen transiciones salientes. La máquina/política no calcula impuestos, no genera el número de factura y no persiste datos; esas responsabilidades permanecen en el dominio y en los casos de uso/adaptadores correspondientes.

**Cuándo sí elegir XState:** si el flujo crece y aparecen estados intermedios, aprobaciones, expiraciones, reintentos, bifurcaciones, acciones asíncronas o coordinación de varios procesos. En ese caso, XState permitiría modelar estados, eventos, transiciones y guardas de forma declarativa. Para el alcance actual no es un requisito del PDF ni otorga puntos por sí mismo: lo que se evalúa es que las transiciones sean correctas y estén probadas.

### 3.6 Contratos (puertos) para desacoplar la base de datos

**Sí, la arquitectura trabaja explícitamente con contratos.** En Clean Architecture se implementan mediante puertos/interfaces que describen lo que la aplicación necesita, sin revelar qué ORM o motor de base de datos lo resuelve.

Hay que mantener separados dos contratos:

- **Contrato de persistencia:** interfaces como `CustomerRepository`, `ProductRepository` e `InvoiceRepository`, más un puerto específico para la operación atómica de emisión/numeración. Los casos de uso dependen de estos contratos.
- **Contrato HTTP:** DTOs de entrada/salida y endpoints documentados en Swagger/OpenAPI. React consume este contrato, no tablas, entidades Prisma ni entidades internas del dominio.

Ejemplo conceptual del puerto:

```ts
// application/ports/out/invoice.repository.ts
export interface InvoiceRepository {
  findById(id: string): Promise<Invoice | null>;
  save(invoice: Invoice): Promise<void>;
  // Otros métodos expresan necesidades de la aplicación,
  // no consultas ni tipos propios de Prisma.
}
```

La implementación concreta vive en infraestructura:

```ts
// infrastructure/persistence/prisma/prisma-invoice.repository.ts
export class PrismaInvoiceRepository implements InvoiceRepository {
  // Traduce el contrato a consultas Prisma y mapea
  // entre registros persistidos y objetos del dominio.
}
```

NestJS conecta el contrato con su implementación mediante un token de inyección. Las interfaces de TypeScript desaparecen en tiempo de ejecución, por lo que el contenedor de Nest necesita un token concreto, por ejemplo un `Symbol`:

```ts
export const INVOICE_REPOSITORY = Symbol('INVOICE_REPOSITORY');

// En el módulo de infraestructura:
{
  provide: INVOICE_REPOSITORY,
  useClass: PrismaInvoiceRepository,
}

// En el caso de uso:
constructor(
  @Inject(INVOICE_REPOSITORY)
  private readonly invoices: InvoiceRepository,
) {}
```

Así, `IssueInvoiceUseCase` conoce el contrato `InvoiceRepository` o `IssueInvoicePort`, pero no conoce `PrismaService`, `PrismaClient`, SQL ni PostgreSQL.

**Qué ocurre si cambia la base de datos:**

| Cambio futuro | Qué habría que modificar |
|---|---|
| Cambiar de servidor/host y seguir usando PostgreSQL | Principalmente la variable de conexión y configuración del entorno; revisar TLS, pool y despliegue. |
| Cambiar PostgreSQL por otro motor manteniendo Prisma | Configuración del proveedor, schema/modelos si hay diferencias, migraciones y adaptadores/consultas específicas. El dominio y los casos de uso deberían mantenerse. |
| Cambiar Prisma por otro ORM o usar SQL directo | Sustituir los adaptadores de persistencia, mapeadores y configuración de infraestructura. Los contratos internos y casos de uso deberían seguir iguales. |

No se debe prometer que cambiar de motor requiere únicamente cambiar `DATABASE_URL`: los tipos, restricciones, índices, migraciones, transacciones y SQL pueden variar. En particular, la numeración anual concurrente debe quedar detrás de un puerto específico —por ejemplo `IssueInvoicePort.issueDraftWithNextNumber(...)`— porque su implementación atómica depende de las capacidades del motor. Si se cambia PostgreSQL, se implementa ese mismo contrato con el mecanismo transaccional equivalente del nuevo motor.

**Criterio de aceptación arquitectónico:** los archivos de `domain` y `application` no importan Prisma ni un driver de base de datos; los casos de uso se prueban con fakes/mocks de los contratos; solamente `infrastructure` conoce el ORM y el motor. Esta es la garantía práctica de que una sustitución tecnológica afectará principalmente a los adaptadores y no a las reglas del negocio.

## 4. DDD: modelo del dominio y decisiones de diseño

### 4.1 Aggregate Roots y entidades

**`Customer` — Aggregate Root / Entity**

- Identidad: `customerId` (UUID).
- Datos: nombre, identificación fiscal, correo, dirección, teléfono.
- Reglas: identificación fiscal única (la unicidad final la protege PostgreSQL); datos básicos válidos.
- No contiene una colección de facturas en memoria. Se consulta mediante repositorio.

**`Product` — Aggregate Root / Entity**

- Identidad: `productId` (UUID).
- Datos: código, nombre, descripción, precio, tasa de ITBMS predeterminada.
- Reglas: precio no negativo, tasa válida y código único.
- El precio y la tasa del catálogo son valores predeterminados; modificarlos en una factura no actualiza el producto.
- No contiene una colección de líneas de factura.

**`Invoice` — Aggregate Root / Entity**

- Identidad: `invoiceId` (UUID).
- Contiene las líneas de factura, estado, fechas, número y totales.
- Es responsable de permitir o rechazar la edición y las transiciones.
- No contiene instancias completas de `Customer` o `Product`; guarda sus identificadores y snapshots necesarios.

### 4.2 Value Objects

**`Money`**

- Representa una cantidad monetaria en USD con dos decimales.
- No se compara por identidad, sino por valor.
- Encapsula suma, multiplicación, redondeo y validación.
- No exponer ni utilizar operaciones con `number` de JavaScript. La moneda es única para esta aplicación y puede mantenerse como configuración (`USD`).

**`TaxRate`**

- Representa el porcentaje de ITBMS de una línea.
- Para el alcance de esta prueba, aceptar las tasas de referencia `0`, `7`, `10` y `15` por ciento. La DGI publica el 7% como tarifa general, el 10% para bebidas alcohólicas y hospedaje, y el 15% para productos derivados del tabaco.
- La tasa predeterminada viene del producto; el usuario puede elegir otra tasa permitida para la línea de una factura en borrador.
- No interpretar automáticamente el 0% como una clasificación fiscal completa: el MVP solo representa que no se calcula ITBMS en esa línea. Una solución fiscal real necesitaría distinguir operaciones exentas, no sujetas y otros tratamientos.

**`Quantity`**

- Representa una cantidad mayor que cero con máximo tres decimales.
- Se calcula con aritmética decimal junto al precio unitario; ejemplos válidos: `1.000`, `1.500` y `0.750`.
- Rechaza más de tres decimales en lugar de permitir que la base de datos redondee silenciosamente la entrada.

**`InvoiceNumber`**

- Representa y valida el formato `INV-AAAA-000001`.
- La generación del siguiente consecutivo depende de PostgreSQL, no de la memoria del proceso.

**`InvoiceLine`**

- Se recomienda modelarla como Value Object propiedad de `Invoice`: no necesita ciclo de vida independiente ni operaciones fuera de la factura.
- En la base de datos sí tendrá una fila y una clave primaria, porque es necesario persistir cada línea. Tener una PK relacional no obliga a convertirla en Entity del dominio.
- Atributos: `productId`, snapshots de código/nombre/descripción, cantidad decimal, precio unitario editable, tasa de ITBMS editable, subtotal de línea, impuesto de línea y total de línea.

### 4.3 Por qué `Invoice` debe ser Aggregate Root

La factura debe mantener invariantes en conjunto:

- No puede existir sin cliente ni sin al menos una línea al momento de crearla.
- No se puede editar después de emitirse.
- Los importes deben ser coherentes con sus líneas.
- Solo debe aceptar transiciones permitidas.
- Una vez emitida, su número y snapshots comerciales deben permanecer estables.

Por eso, los cambios a líneas y estado se realizan mediante métodos del agregado, por ejemplo `addLine`, `removeLine`, `replaceLines`, `issue`, `markAsPaid` y `cancel`. No actualizar directamente `invoice.status` desde un controller.

### 4.4 Snapshots históricos de cliente y producto

Decisión recomendada: conservar en factura los datos comerciales que se usaron para emitirla.

- En el encabezado: snapshot de nombre e identificación fiscal del cliente y, si corresponde, dirección de facturación.
- En cada línea: snapshot de código, nombre, descripción, precio unitario y porcentaje de impuesto del producto.
- Al crear o editar un borrador, el backend consulta cliente/producto y recalcula snapshots/totales. Al emitir, el contenido queda congelado.

Así, modificar el catálogo posteriormente no cambia el contenido histórico de facturas emitidas. Esta es una decisión de diseño propuesta; el PDF no especifica explícitamente snapshots.

### 4.5 Reglas de dominio por validar

| Regla | Lugar de aplicación |
|---|---|
| Una factura debe tener una o más líneas | `Invoice` / caso de uso de creación. |
| Cantidad mayor que cero y máximo tres decimales | VO `Quantity` o validación del agregado y DTO. |
| Precio no negativo | `Money` / `Product`. |
| ITBMS dentro de las tasas permitidas para el MVP (`0`, `7`, `10`, `15`) | `TaxRate`. |
| Fecha de vencimiento no anterior a la fecha de emisión | `Invoice` o política de dominio. |
| Totales calculados en servidor | `Invoice` / `InvoiceLine`; nunca aceptar totales del cliente. |
| No editar fuera de `BORRADOR` | `Invoice` aggregate. |
| `BORRADOR → EMITIDA` | `Invoice.issue()`. |
| `EMITIDA → PAGADA` | `Invoice.markAsPaid()`. |
| `EMITIDA → ANULADA` | `Invoice.cancel(reason)`. |
| `PAGADA` y `ANULADA` no permiten transiciones adicionales | `Invoice`. |
| Número único y consecutivo por año | Adaptador transaccional PostgreSQL + restricción UNIQUE. |


### 4.6 Diagrama de clases del dominio

Este diagrama representa el modelo de dominio, no las tablas físicas. Los métodos se muestran como operaciones del agregado; el adaptador de persistencia se encarga de convertir estos objetos a modelos Prisma.

```mermaid
classDiagram
    class Customer {
        <<Entity / Aggregate Root>>
        +UUID id
        +string name
        +string taxId
        +string email
        +string address
        +string phone
        +updateContactData()
    }

    class Product {
        <<Entity / Aggregate Root>>
        +UUID id
        +string code
        +string name
        +string description
        +Money unitPrice
        +TaxRate taxRate
        +updateCatalogData()
    }

    class Invoice {
        <<Entity / Aggregate Root>>
        +UUID id
        +UUID customerId
        +InvoiceNumber number
        +InvoiceStatus status
        +Date issueDate
        +Date dueDate
        +InvoiceLine[] lines
        +Money subtotal
        +Money taxTotal
        +Money total
        +addLine(line)
        +removeLine(lineIndex)
        +replaceLines(lines)
        +recalculateTotals()
        +issue(number)
        +markAsPaid()
        +cancel(reason)
    }

    class InvoiceLine {
        <<Value Object>>
        +UUID productId
        +string productCodeSnapshot
        +string productNameSnapshot
        +Decimal quantity
        +Money unitPrice
        +TaxRate taxRate
        +Money lineSubtotal
        +Money lineTax
        +Money lineTotal
        +calculateAmounts()
    }

    class Money {
        <<Value Object>>
        +Decimal amount
        +add(other)
        +multiply(quantity)
        +round(scale)
    }

    class TaxRate {
        <<Value Object>>
        +Decimal percentage
        +toFactor()
    }

    class Quantity {
        <<Value Object>>
        +Decimal value
        +validatePositive()
        +validateScale(3)
    }

    class InvoiceNumber {
        <<Value Object>>
        +int year
        +int sequence
        +format()
    }

    class InvoiceStatus {
        <<Enumeration>>
        BORRADOR
        EMITIDA
        PAGADA
        ANULADA
    }

    Customer "1" <-- "0..*" Invoice : customerId
    Invoice "1" *-- "1..*" InvoiceLine : owns
    InvoiceLine "0..*" --> "1" Product : productId / snapshot
    Invoice --> InvoiceNumber : assigned on issue
    Invoice --> InvoiceStatus : current state
    InvoiceLine --> Money : amounts
    InvoiceLine --> TaxRate : ITBMS
    InvoiceLine --> Quantity : quantity
    Invoice --> Money : totals
```

La referencia `InvoiceLine → Product` es mediante `productId` y datos snapshot; no significa que la factura mantenga una instancia viva del agregado `Product`. `InvoiceLine` se modela como Value Object aunque tenga una PK técnica en PostgreSQL para persistir cada fila.

---

## 5. Diseño de base de datos

### 5.1 Entidades y atributos propuestos

Los nombres físicos pueden mantenerse en `snake_case`. Los identificadores serán UUID.

#### `customers`

| Columna | Tipo PostgreSQL | Restricción |
|---|---|---|
| `id` | UUID | PK |
| `name` | VARCHAR(160) | NOT NULL |
| `tax_id` | VARCHAR(60) | NOT NULL, UNIQUE |
| `email` | VARCHAR(254) | NOT NULL |
| `address` | VARCHAR(300) | NOT NULL |
| `phone` | VARCHAR(40) | NOT NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL |
| `updated_at` | TIMESTAMPTZ | NOT NULL |

#### `products`

| Columna | Tipo PostgreSQL | Restricción |
|---|---|---|
| `id` | UUID | PK |
| `code` | VARCHAR(60) | NOT NULL, UNIQUE |
| `name` | VARCHAR(160) | NOT NULL |
| `description` | TEXT | NULL |
| `unit_price` | NUMERIC(12,2) | NOT NULL, CHECK >= 0 |
| `tax_rate` | NUMERIC(5,2) | NOT NULL, CHECK IN (0, 7, 10, 15) para el MVP ITBMS |
| `created_at` | TIMESTAMPTZ | NOT NULL |
| `updated_at` | TIMESTAMPTZ | NOT NULL |

#### `invoices`

| Columna | Tipo PostgreSQL | Restricción / propósito |
|---|---|---|
| `id` | UUID | PK |
| `customer_id` | UUID | FK → `customers.id`, NOT NULL |
| `number` | VARCHAR(20) | UNIQUE, NULL mientras sea borrador |
| `status` | VARCHAR / ENUM | NOT NULL; `BORRADOR`, `EMITIDA`, `PAGADA`, `ANULADA` |
| `issue_date` | DATE | NOT NULL |
| `due_date` | DATE | NOT NULL |
| `customer_name_snapshot` | VARCHAR(160) | NOT NULL |
| `customer_tax_id_snapshot` | VARCHAR(60) | NOT NULL |
| `customer_address_snapshot` | VARCHAR(300) | NOT NULL |
| `subtotal` | NUMERIC(12,2) | NOT NULL |
| `tax_total` | NUMERIC(12,2) | NOT NULL |
| `total` | NUMERIC(12,2) | NOT NULL |
| `issued_at` | TIMESTAMPTZ | NULL |
| `paid_at` | TIMESTAMPTZ | NULL |
| `cancelled_at` | TIMESTAMPTZ | NULL |
| `cancellation_reason` | VARCHAR(300) | NULL; motivo de anulación |
| `created_at` | TIMESTAMPTZ | NOT NULL |
| `updated_at` | TIMESTAMPTZ | NOT NULL |

`number` se permite NULL únicamente en borradores. PostgreSQL permite varios valores NULL bajo una restricción UNIQUE; cada número emitido sí debe ser único.

#### `invoice_lines`

| Columna | Tipo PostgreSQL | Restricción / propósito |
|---|---|---|
| `id` | UUID | PK relacional |
| `invoice_id` | UUID | FK → `invoices.id`, NOT NULL |
| `product_id` | UUID | FK → `products.id`, NOT NULL |
| `position` | INTEGER | NOT NULL, CHECK >= 0, UNIQUE junto con `invoice_id`; conserva el orden de las líneas |
| `product_code_snapshot` | VARCHAR(60) | NOT NULL |
| `product_name_snapshot` | VARCHAR(160) | NOT NULL |
| `description_snapshot` | TEXT | NULL |
| `quantity` | NUMERIC(12,3) | NOT NULL, CHECK > 0 |
| `unit_price` | NUMERIC(12,2) | NOT NULL, CHECK >= 0; puede sobrescribir el precio del catálogo |
| `tax_rate` | NUMERIC(5,2) | NOT NULL, CHECK IN (0, 7, 10, 15); puede sobrescribir la tasa del catálogo |
| `line_subtotal` | NUMERIC(12,2) | NOT NULL |
| `line_tax` | NUMERIC(12,2) | NOT NULL |
| `line_total` | NUMERIC(12,2) | NOT NULL |

#### `invoice_sequences`

| Columna | Tipo PostgreSQL | Restricción / propósito |
|---|---|---|
| `year` | INTEGER | PK; año del consecutivo |
| `last_number` | INTEGER | NOT NULL; último número asignado |

La tabla de secuencias no necesita una FK a `invoices`; controla la numeración por año. Debe actualizarse en la misma transacción que emite la factura.

### 5.2 Cardinalidades y relaciones

| Relación | Cardinalidad | Interpretación |
|---|---|---|
| Cliente — Facturas | 1 : 0..N | Un cliente puede no tener facturas o tener muchas; cada factura corresponde a un cliente. |
| Factura — Líneas | 1 : 1..N | Una factura contiene una o más líneas; una línea pertenece a una sola factura. |
| Producto — Líneas | 1 : 0..N | Un producto puede aparecer en muchas líneas; cada línea referencia el producto de origen. |
| Año — Secuencia | 1 : 1 fila por año | La secuencia mantiene el último número emitido en ese año. |

Diagrama ER sugerido (Mermaid):

```mermaid
erDiagram
    CUSTOMERS ||--o{ INVOICES : "has"
    INVOICES ||--|{ INVOICE_LINES : "contains"
    PRODUCTS ||--o{ INVOICE_LINES : "referenced by"

    CUSTOMERS {
        uuid id PK
        varchar name
        varchar tax_id UK
        varchar email
        varchar address
        varchar phone
    }

    PRODUCTS {
        uuid id PK
        varchar code UK
        varchar name
        numeric unit_price
        numeric tax_rate
    }

    INVOICES {
        uuid id PK
        uuid customer_id FK
        varchar number UK
        varchar status
        date issue_date
        date due_date
        numeric subtotal
        numeric tax_total
        numeric total
    }

    INVOICE_LINES {
        uuid id PK
        uuid invoice_id FK
        uuid product_id FK
        numeric quantity
        numeric unit_price
        numeric tax_rate
        numeric line_total
    }

    INVOICE_SEQUENCES {
        int year PK
        int last_number
    }
```

### 5.3 Índices y restricciones

- `customers.tax_id`: UNIQUE.
- `products.code`: UNIQUE.
- `invoices.number`: UNIQUE.
- `invoices.customer_id`: índice para filtros por cliente.
- `invoices.status`: índice para filtros por estado.
- `invoices.created_at` o `issue_date`: índice si se ordena/filtra por fecha.
- `invoice_lines.invoice_id`: índice para cargar las líneas de una factura.
- `invoice_lines.product_id`: índice para búsquedas por producto y comprobaciones de referencias.
- Checks: cantidad mayor que cero; precio no negativo; ITBMS en (0, 7, 10, 15); totales no negativos. Además, validar en el DTO/dominio que la cantidad recibida no tenga más de tres decimales, porque PostgreSQL `NUMERIC(12,3)` puede redondear al almacenar una entrada con más escala.

No añadir índices indiscriminadamente. Los índices en claves únicas se crean por las restricciones UNIQUE; revisar las consultas reales del listado antes de agregar otros.

### 5.4 Política de eliminación

El enunciado solicita CRUD, pero no define soft delete. Recomendación para mantener coherencia histórica:

- Permitir eliminar clientes/productos que todavía no estén referenciados.
- Configurar FK con `ON DELETE RESTRICT` cuando existan facturas/líneas relacionadas.
- Convertir el conflicto de FK en HTTP `409 Conflict` con un mensaje de negocio claro.
- No eliminar facturas: el enunciado no exige borrado de facturas y su historial debe conservarse.
- No implementar soft delete en este alcance base; aparece como opcional.

### 5.5 Precisión monetaria, ITBMS y cantidades fraccionarias

**Moneda confirmada: USD.**

- Tratar todos los importes como dólares estadounidenses (`USD`).
- No implementar multidivisa ni agregar una columna `currency` a cada factura: para esta prueba la moneda es global y constante.
- En React, mostrar los importes con `Intl.NumberFormat('es-PA', { style: 'currency', currency: 'USD' })`.
- En la API, transportar precios y totales como strings decimales (por ejemplo, `"125.50"`). En la interfaz se pueden formatear para mostrar, pero no calcular de nuevo.

**Tipos y precisión:**

- PostgreSQL: `NUMERIC(12,2)` para precios e importes; `NUMERIC(5,2)` para la tasa porcentual.
- Cantidad: `NUMERIC(12,3)`, porque el alcance incluye productos y servicios y algunos servicios se pueden cobrar por horas o fracciones. Se permiten hasta tres decimales; cantidades enteras siguen siendo válidas.
- TypeScript: usar `decimal.js` o una abstracción decimal equivalente para precios, tasas, importes y cantidades. Mapear Prisma Decimal en infraestructura.
- No utilizar `number`, `parseFloat` ni multiplicaciones IEEE-754 para hacer cálculos monetarios o de cantidades.

**ITBMS para el alcance de la prueba:** la DGI publica una tarifa general de 7%; 10% para importación/venta de bebidas alcohólicas y servicios de hospedaje; y 15% para productos derivados del tabaco. También indica categorías que no pagan ITBMS. Para que el ejercicio siga siendo sencillo, el MVP manejará cuatro tasas seleccionables: `0%`, `7%`, `10%` y `15%`. El `0%` significa únicamente que esa línea no genera importe de ITBMS en el cálculo de la aplicación; no modela por separado las categorías fiscales exentas y no sujetas. La tasa debe elegirse según el tipo real de bien/servicio y la situación del contribuyente; el software de prueba no sustituye la validación fiscal. Fuente: [Dirección General de Ingresos — ITBMS](https://dgi.mef.gob.pa/itbms/itbms).

**Precio e impuesto editables por línea:**

1. Al seleccionar un producto, la API obtiene del catálogo el precio unitario y la tasa ITBMS predeterminada.
2. El formulario muestra ambos valores y permite modificarlos para esa línea mientras la factura sea `BORRADOR`.
3. Si el cliente de la API envía `unitPrice` o `taxRate`, el backend valida los valores y los usa como override. Si no los envía, usa el valor del producto.
4. La API guarda el precio y la tasa resultantes como snapshot en `invoice_lines`; no modifica `products.unit_price` ni `products.tax_rate`.
5. Al emitir, los snapshots, importes y número quedan congelados; los cambios posteriores al catálogo no afectan la factura.

Para el MVP, el precio debe ser mayor o igual a cero y la tasa debe pertenecer a `{0, 7, 10, 15}`. Los totales nunca se reciben como datos confiables desde el navegador.

**Política técnica de redondeo propuesta (no presentarla como una regla legal de la DGI):** calcular y redondear cada línea por separado a dos decimales con `ROUND_HALF_UP`; después sumar las líneas. Así se evita que los totales dependan del orden de los productos o de una operación con punto flotante.

```text
rawLineSubtotal = quantity × unitPrice
lineSubtotal    = round(rawLineSubtotal, 2, ROUND_HALF_UP)
lineTax         = round(lineSubtotal × taxRate / 100, 2, ROUND_HALF_UP)
lineTotal       = lineSubtotal + lineTax

invoiceSubtotal = sum(lineSubtotal)
invoiceTaxTotal = sum(lineTax)
invoiceTotal    = invoiceSubtotal + invoiceTaxTotal
```

**Ejemplo:** una línea de 3 unidades a USD 19.99 tiene base de USD 59.97. Con ITBMS del 7%, el impuesto exacto es USD 4.1979, que se redondea a USD 4.20. El total de esa línea es USD 64.17. Para una línea con cantidad 1.500 a USD 20.00, la base es USD 30.00; con 7%, ITBMS es USD 2.10 y el total USD 32.10.

El ITBMS se calcula por línea porque puede haber tasas distintas en una misma factura. `invoiceTaxTotal` es la suma de los impuestos ya redondeados de cada línea. Las pruebas deben incluir múltiples tasas y un caso de redondeo en el límite de medio centavo.

---

## 6. Numeración única y segura ante concurrencia

Este es uno de los requisitos más importantes. No resolverlo con un contador en memoria, un `MAX(number) + 1`, ni leyendo el último número para luego incrementarlo desde TypeScript: esas estrategias pueden producir duplicados cuando llegan dos peticiones a la vez o cuando hay más de una instancia de API.

### 6.1 Momento de asignación

- Crear factura → estado `BORRADOR`, `number = NULL`.
- Emitir factura → dentro de una transacción se asigna el siguiente consecutivo y se cambia a `EMITIDA`.
- **Decisión confirmada:** el año del consecutivo se obtiene de `issue_date`, porque es la fecha comercial/visible de emisión solicitada por el enunciado. Por ejemplo, una factura con `issue_date = 2026-12-31` recibe un número `INV-2026-...`, aunque la operación técnica se registre en `issued_at` unos segundos después o en otra fecha.
- `issued_at` se guarda aparte como timestamp UTC generado por el servidor/BD para auditoría y trazabilidad; no determina el año del número.
- Como `issue_date` puede editarse mientras la factura está en `BORRADOR`, el caso de uso de emisión debe leer la última fecha guardada y obtener de ella el año en el mismo flujo transaccional. Después de emitir, la fecha ya no se puede modificar.
- Tratar `issue_date` como fecha calendario (`DATE`), no convertirla con `toISOString()` para extraer el año, porque una conversión de zona horaria podría desplazar el día. La fecha ingresada es la fuente del año.
- **Decisión confirmada (fechas futuras):** bloquear fechas futuras al emitir. Se permiten fechas pasadas o actuales siempre que `due_date >= issue_date` y `issue_date <= fecha operativa actual en America/Panama`.

### 6.2 Estrategia PostgreSQL

La tabla `invoice_sequences` almacena una fila por año. Incrementarla de forma atómica usando `INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING`.

SQL conceptual:

```sql
INSERT INTO invoice_sequences (year, last_number)
VALUES ($1, 1)
ON CONFLICT (year)
DO UPDATE SET last_number = invoice_sequences.last_number + 1
RETURNING last_number;
```

La asignación del consecutivo y la actualización de la factura deben ejecutarse en **la misma transacción de PostgreSQL**:

1. Leer la factura y comprobar que existe y está en borrador.
2. Comprobar las reglas del agregado (por ejemplo, que tiene líneas válidas).
3. Obtener el año desde `issue_date` almacenado en la factura (tipo PostgreSQL `DATE`).
4. Incrementar/crear el contador de ese año mediante el upsert atómico.
5. Formatear `INV-${year}-${sequence.padStart(6, '0')}`.
6. Cambiar la factura a `EMITIDA`, asignar el número y guardar `issued_at` con el timestamp real de emisión.
7. Confirmar la transacción.

La actualización final debe tener condición de estado, por ejemplo `WHERE id = ... AND status = 'BORRADOR' AND number IS NULL`. Si dos solicitudes intentan emitir la misma factura, solo una podrá completar la transición. La otra debe recibir un conflicto de estado; al fallar la transacción no debe consumir el número.

Además:

- `invoices.number` debe tener UNIQUE como última protección.
- No generar el número dentro del proceso NestJS ni usar un singleton contador.
- No ejecutar la actualización de secuencia fuera de la transacción de emisión.
- Probar dos escenarios distintos: emitir facturas diferentes concurrentemente (números únicos y consecutivos) y emitir la misma factura concurrentemente (una operación exitosa y la otra rechazada).

### 6.3 Cómo mantener Clean Architecture

El caso de uso `IssueInvoiceUseCase` depende de un puerto con un contrato explícito de emisión atómica, por ejemplo `issueDraftWithNextNumber(invoiceId, year)`. La implementación Prisma encapsula la transacción y hace el mapeo entre registros y el agregado. El caso de uso no recibe `PrismaService` ni construye SQL.

Esta operación puede estar en un puerto específico (`IssueInvoicePort`) o en el contrato del repositorio de facturas. Para una prueba pequeña, el puerto específico deja más visible que se trata de una operación transaccional especial.

---

## 7. Casos de uso y API REST

### 7.1 Casos de uso de clientes

- `CreateCustomer`
- `GetCustomerById`
- `ListCustomers`
- `UpdateCustomer`
- `DeleteCustomer`

### 7.2 Casos de uso de productos

- `CreateProduct`
- `GetProductById`
- `ListProducts`
- `UpdateProduct`
- `DeleteProduct`

### 7.3 Casos de uso de facturas

- `CreateDraftInvoice`
- `GetInvoiceById`
- `ListInvoices`
- `UpdateDraftInvoice` (acepta cambios de cantidad, precio y tasa ITBMS por línea mientras esté en borrador)
- `IssueInvoice`
- `PayInvoice`
- `CancelInvoice`

Separar casos de uso por intención ayuda a probar las operaciones y a documentar las reglas. No crear una clase genérica `InvoiceService` con todos los métodos si termina siendo un gran servicio que mezcla persistencia, dominio y HTTP.

### 7.4 Endpoints sugeridos

**Clientes**

| Método | Ruta | Acción |
|---|---|---|
| POST | `/api/customers` | Crear cliente |
| GET | `/api/customers` | Listar clientes |
| GET | `/api/customers/:id` | Obtener cliente |
| PATCH | `/api/customers/:id` | Actualizar cliente |
| DELETE | `/api/customers/:id` | Eliminar si no está referenciado |

**Productos**

| Método | Ruta | Acción |
|---|---|---|
| POST | `/api/products` | Crear producto |
| GET | `/api/products` | Listar productos |
| GET | `/api/products/:id` | Obtener producto |
| PATCH | `/api/products/:id` | Actualizar producto |
| DELETE | `/api/products/:id` | Eliminar si no está referenciado |

**Facturas**

| Método | Ruta | Acción |
|---|---|---|
| POST | `/api/invoices` | Crear borrador |
| GET | `/api/invoices` | Listar con paginación/filtros |
| GET | `/api/invoices/:id` | Obtener factura y líneas |
| PATCH | `/api/invoices/:id` | Editar borrador |
| POST | `/api/invoices/:id/issue` | Emitir y asignar número |
| POST | `/api/invoices/:id/pay` | Marcar pagada |
| POST | `/api/invoices/:id/cancel` | Anular (requiere motivo en `reason` y lo guarda en `cancellation_reason`) |

Filtros propuestos para `GET /api/invoices`:

```text
GET /api/invoices?page=1&pageSize=10&status=EMITIDA&customerId=<uuid>
```

Respuesta de paginación sugerida:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 10,
  "totalItems": 0,
  "totalPages": 0
}
```

Establecer límites (por ejemplo `pageSize` máximo 100) y un orden estable (por ejemplo `createdAt DESC, id ASC`).

### 7.5 Contrato para crear factura

El frontend envía identificadores de producto, cantidades y, opcionalmente, overrides de precio/tasa por línea. El backend consulta el producto: si no hay override utiliza el valor del catálogo; si lo hay, valida y guarda el valor manual como snapshot de esa factura. Nunca modifica el producto maestro ni confía en totales enviados por el navegador.

Ejemplo de entrada conceptual. `issueDate` es la fecha comercial de la factura y su año gobierna el consecutivo; `issued_at` registra el instante real en que el servidor ejecuta la emisión.

```json
{
  "customerId": "<uuid>",
  "issueDate": "2026-12-25",
  "dueDate": "2027-01-24",
  "lines": [
    { "productId": "<uuid>", "quantity": "2.000", "unitPrice": "25.00", "taxRate": "7.00" },
    { "productId": "<uuid>", "quantity": "1.500" }
  ]
}
```

La respuesta devuelve el borrador y los importes calculados en USD. En el ejemplo, la primera línea sobrescribe precio y tasa del catálogo; la segunda usa los valores predeterminados del producto. Los overrides solo se permiten mientras la factura está en borrador y afectan a esa línea, no al catálogo.

### 7.6 Errores tipados y HTTP

Definir errores de dominio con códigos estables. Un filtro global los traduce a HTTP.

| Situación | HTTP | Código de dominio/API | Mensaje público |
|---|---:|---|---|
| Datos inválidos | 400 | `VALIDATION_ERROR` | `Verifica la información ingresada e intenta nuevamente.` |
| Cliente no encontrado | 404 | `CUSTOMER_NOT_FOUND` | `No se encontró el cliente solicitado.` |
| Identificación fiscal duplicada | 409 | `DUPLICATE_TAX_ID` | `Ya existe un cliente registrado con esta identificación fiscal.` |
| Cliente con facturas asociadas | 409 | `RESOURCE_IN_USE` | `No es posible eliminar este cliente porque tiene facturas asociadas.` |
| Producto no encontrado | 404 | `PRODUCT_NOT_FOUND` | `No se encontró el producto solicitado.` |
| Código de producto duplicado | 409 | `DUPLICATE_PRODUCT_CODE` | `Ya existe un producto registrado con este código.` |
| Producto incluido en facturas | 409 | `RESOURCE_IN_USE` | `No es posible eliminar este producto porque está incluido en una o más facturas.` |
| Precio negativo de producto | 400 | `VALIDATION_ERROR` | `El precio del producto debe ser mayor o igual a cero.` |
| ITBMS de producto inválido | 400 | `VALIDATION_ERROR` | `Selecciona un porcentaje de ITBMS válido.` |
| Importe negativo en cálculo | 400 | `NEGATIVE_PRICE`, `NEGATIVE_AMOUNT` | Mensaje específico del campo |
| ITBMS inválido en cálculo | 400 | `INVALID_TAX_RATE` | `Selecciona un porcentaje de ITBMS válido.` |
| Importe inválido en cálculo | 400 | `INVALID_AMOUNT` | Mensaje específico del campo |
| Resultado monetario negativo | 400 | `NEGATIVE_CALCULATION_RESULT` | `El resultado monetario no puede ser negativo.` |
| Factura creada | 201 | — | `La factura se ha guardado como borrador correctamente.` |
| Factura actualizada | 200 | — | `Los cambios de la factura se han guardado correctamente.` |
| Factura emitida | 200 | — | `La factura se ha emitido correctamente.` |
| Factura pagada | 200 | — | `La factura se ha marcado como pagada correctamente.` |
| Factura anulada | 200 | — | `La factura se ha anulado correctamente.` |
| Factura sin líneas | 400 | `VALIDATION_ERROR` | `Agrega al menos un producto o servicio antes de guardar la factura.` |
| Cantidad inválida | 400 | `VALIDATION_ERROR` | `La cantidad debe ser mayor que cero y tener como máximo tres decimales.` |
| Fechas inválidas | 400 | `INVALID_INVOICE_DATES` / `VALIDATION_ERROR` | `Verifica las fechas de emisión y vencimiento de la factura.` |
| Anulación sin motivo | 400 | `CANCELLATION_REASON_REQUIRED` / `VALIDATION_ERROR` | `Indica el motivo de anulación de la factura.` |
| Factura no encontrada | 404 | `INVOICE_NOT_FOUND` | `No se encontró la factura solicitada.` |
| Cliente inexistente al crear/editar factura | 404 | `CUSTOMER_NOT_FOUND` | `El cliente seleccionado no se encuentra registrado.` |
| Producto inexistente en una línea | 404 | `PRODUCT_NOT_FOUND` | `Uno de los productos seleccionados no se encuentra registrado.` |
| Transición de estado inválida | 409 | `INVALID_INVOICE_TRANSITION` | Mensaje específico de la transición |
| Edición de factura emitida/pagada/anulada | 409 | `INVOICE_NOT_EDITABLE` | Mensaje específico del estado |
| Referencia impide eliminar | 409 | `RESOURCE_IN_USE` | Mensaje específico de la relación |
| Regla de fechas o líneas inválidas | 422 o 400 | `INVALID_INVOICE_DATA` | Mensaje específico de la regla |
| Error inesperado | 500 | No se expone | `Ocurrió un problema al procesar tu solicitud. Inténtalo nuevamente.` |

Formato consistente sugerido:

```json
{
  "statusCode": 409,
  "code": "INVALID_INVOICE_TRANSITION",
  "message": "No se puede pagar una factura que no está emitida.",
  "path": "/api/invoices/<uuid>/pay",
  "timestamp": "2026-12-25T17:00:00.000Z"
}
```

No exponer stack traces, SQL ni detalles internos al cliente.

El `500` es la excepción al formato extendido: su cuerpo contiene exactamente
`statusCode` y `message`, sin `code`, `path` ni `timestamp`. El filtro registra
el detalle técnico en el servidor. Los errores tipados y de validación conservan
su código estable y su mensaje público; no deben convertirse indiscriminadamente
en un error genérico.

La respuesta genérica de `400` se mantiene para validaciones ordinarias. Se
preservan como excepciones explícitas los mensajes de precio, ITBMS, cantidad y
los errores tipados de importes/cálculos para que el usuario reciba el dato
financiero que debe corregir.

Para clientes, DELETE exitoso responde `200` con
`{"message":"El cliente se ha eliminado correctamente."}`. PATCH conserva los
campos del cliente en la respuesta y añade `message`, indicando el campo
modificado o la lista de campos modificados.

Para productos, DELETE exitoso responde `200` con
`{"message":"El producto se ha eliminado correctamente."}`. Los errores de
producto y los mensajes específicos de precio e ITBMS se documentan en la tabla
anterior.

Las operaciones que crean o modifican una factura conservan el DTO de factura
en la respuesta y agregan `message` con el resultado indicado arriba. Los
errores de edición y transición distinguen el estado actual:

| Situación | HTTP | Mensaje público |
|---|---:|---|
| Editar emitida | 409 | `Esta factura ya fue emitida y no permite modificaciones.` |
| Editar pagada | 409 | `Esta factura ya fue pagada y no permite modificaciones.` |
| Editar anulada | 409 | `Esta factura está anulada y no permite modificaciones.` |
| Pagar borrador | 409 | `No es posible registrar el pago de una factura que todavía no ha sido emitida.` |
| Pagar factura pagada | 409 | `Esta factura ya se encuentra pagada.` |
| Anular factura pagada | 409 | `No es posible anular una factura que ya ha sido pagada.` |
| Emitir nuevamente | 409 | `Esta factura ya fue emitida y tiene un número asignado.` |

Ejemplo de PATCH que modifica un solo campo:

```json
{
  "id": "<uuid>",
  "name": "Nombre actualizado",
  "taxId": "155700123-2-2026",
  "email": "facturacion@example.com",
  "address": "Panamá",
  "phone": "+507 300-1000",
  "createdAt": "2026-12-27T18:00:00.000Z",
  "updatedAt": "2026-12-27T18:30:00.000Z",
  "message": "Se ha modificado el campo \"name\" correctamente."
}
```

### 7.7 Validación de DTOs

Configurar `ValidationPipe` global con `whitelist: true`, `forbidNonWhitelisted: true` y `transform: true`. Validar IDs UUID, fechas ISO, arrays de líneas, cantidad positiva, strings decimales y longitud de campos. Las validaciones de DTO mejoran la frontera HTTP; las invariantes importantes también deben protegerse en el dominio y en PostgreSQL.

---

## 8. Pruebas: matriz mínima para la evaluación

### 8.1 Pruebas unitarias del dominio

**Cálculo monetario y de factura**

- Una línea sin impuesto.
- Una línea con impuesto.
- Varias líneas con tasas distintas.
- Cantidad fraccionaria (por ejemplo, 1.500 horas) y rechazo de más de tres decimales.
- Precio de línea sobrescrito sin modificar el precio del producto.
- Tasa ITBMS sobrescrita sin modificar la tasa del producto.
- Rechazar una tasa distinta de 0, 7, 10 o 15 en el MVP.
- Casos de redondeo de medio centavo para comprobar `ROUND_HALF_UP`.
- El total es la suma de subtotal e impuestos y no un valor enviado por el cliente.
- Valores negativos o tasa fuera de rango son rechazados.

**Transiciones**

- Borrador → emitida: válido.
- Emitida → pagada: válido.
- Emitida → anulada: válido.
- Borrador → pagada: inválido.
- Borrador → anulada: inválido según el flujo descrito.
- Pagada → anulada: inválido.
- Anulada → pagada/emitida: inválido.
- Editar una factura emitida, pagada o anulada: inválido.

**Numeración**

- Formato para el primer consecutivo: `INV-2026-000001`.
- Formato con número de seis dígitos.
- Cambio de año genera secuencia independiente.
- Rechazar año o número inválido al construir el Value Object.

### 8.2 Pruebas unitarias de casos de uso con fakes/mocks

El PDF pide al menos tres casos de uso. Selección recomendada:

1. `CreateDraftInvoiceUseCase`: cliente existente, productos existentes, líneas válidas, totales calculados y `save` llamado; comprobar error con cliente/producto inexistente.
2. `UpdateDraftInvoiceUseCase`: permite modificar una factura en borrador; rechaza si está emitida; comprueba que el caso de uso no llama a Prisma directamente.
3. `IssueInvoiceUseCase`: solicita emisión atómica al puerto; devuelve número y estado emitido; propaga el conflicto si ya no está en borrador.
4. `PayInvoiceUseCase` como prueba adicional: solo paga facturas emitidas.

Los repositorios de prueba deben ser fakes en memoria o mocks del contrato. No levantar PostgreSQL para cada prueba unitaria.

### 8.3 E2E / integración

Implementar una o dos e2e de extremo a extremo usando una base de datos de pruebas aislada y migraciones:

- Flujo principal: crear borrador → emitir → consultar factura emitida.
- Flujo de error: intentar editar una factura emitida o ejecutar una transición inválida y verificar HTTP + código de error.

**Prueba adicional muy valiosa:** emitir varias facturas distintas en paralelo contra PostgreSQL y comprobar que los números no se repiten y forman una serie continua para el año. También probar dos peticiones simultáneas sobre la misma factura: una debe triunfar y la otra recibir conflicto.

### 8.4 Pirámide de pruebas y comandos

- Muchas pruebas unitarias rápidas para dominio.
- Pruebas de casos de uso con mocks/fakes.
- Pocas pruebas e2e/integración para HTTP, persistencia y concurrencia.
- No perseguir un porcentaje de cobertura arbitrario; cubrir explícitamente las reglas que la rúbrica menciona.

---

## 9. Frontend React + Vite: alcance mínimo

### 9.1 Pantallas

**Vista de facturas**

- Tabla con número (mostrar `Borrador` si `number` es null), cliente, fecha de emisión, total y estado.
- Filtros por estado y cliente.
- Controles de paginación.
- Acciones visibles según estado: emitir solo borrador; pagar/anular solo emitida.

**Formulario de factura**

- Selección de cliente.
- Fecha de emisión y vencimiento.
- Selector de producto por línea.
- Campo cantidad.
- Botón para añadir/quitar líneas.
- Vista previa opcional de importes informativos, pero el cálculo autoritativo lo devuelve el servidor.
- Guardar borrador.

**Detalle sencillo**

- Encabezado, líneas, subtotal, impuestos, total y estado.
- Botones de transición válidos para ese estado.

### 9.2 Organización del frontend

- `features/customers`: vistas y componentes de clientes (solo UI y contrato HTTP).
- `features/products`: vistas y componentes de productos/servicios.
- `features/invoices`: listado, formulario/detalle, editor de líneas y acciones de estado.
- `components/`: componentes reutilizables compartidos.
- `services/`: cliente HTTP, lectura de errores y llamadas a la API NestJS.
- `hooks/`: hooks reutilizables de la interfaz.
- `types/`: tipos TypeScript del contrato HTTP/OpenAPI.

No compartir entidades de dominio del backend ni duplicar lógica de negocio en `frontend/src/features/`. Los tipos del frontend representan únicamente el contrato HTTP.

### 9.3 Estados de interfaz

- Loading al listar/guardar/emitir/pagar/anular.
- Empty state cuando no hay facturas.
- Error por campo o error general proveniente de API.
- Deshabilitar temporalmente el botón durante una petición para prevenir doble clic; el backend debe seguir garantizando concurrencia e invariantes.
- Confirmación simple antes de anular.
- Cuando se integre el login, validar la sesión con `/api/auth/me` al iniciar y al restaurar una página desde el historial; limpiar datos privados al cerrar sesión o recibir `401`.

No dedicar tiempo a diseño visual avanzado, recuperación de contraseñas, roles avanzados, dashboard o sistema de componentes amplio.

---

## 10. Ejecución local, configuración y migraciones

### 10.1 Variables de entorno

Crear `.env.example` sin secretos reales. Variables sugeridas:

```env
NODE_ENV=development
API_PORT=3001
DATABASE_URL=postgresql://invoicer:invoicer_dev@localhost:5432/invoicer?schema=public
WEB_ORIGIN=http://localhost:5173
VITE_API_URL=http://localhost:3001/api
JWT_SECRET=
JWT_ACCESS_TTL_SECONDS=900
AUTH_COOKIE_NAME=invoicer_session
AUTH_COOKIE_SECURE=false
AUTH_COOKIE_SAME_SITE=lax
INITIAL_ADMIN_EMAIL=
INITIAL_ADMIN_PASSWORD=
```

Generar `JWT_SECRET` con una herramienta criptográficamente segura (por ejemplo, `openssl rand -base64 48`) y mantenerlo únicamente en `.env`; nunca usar SHA-256 sin clave como contraseña ni exponer el secret en `VITE_*`. `JWT_ACCESS_TTL_SECONDS` controla la duración del único access token; el valor inicial es 900 segundos y no hay refresh token. En local, `AUTH_COOKIE_SECURE=false`; en producción con HTTPS, debe cambiarse a `true`. `AUTH_COOKIE_SAME_SITE` admite `lax` o `strict`. Configurar ambos valores `INITIAL_ADMIN_EMAIL` y `INITIAL_ADMIN_PASSWORD`; el password debe tener 12–128 caracteres. El seed falla explícitamente si falta cualquiera de ellos, y crea o actualiza el usuario inicial guardando únicamente el hash scrypt de la contraseña. Desde `backend`, ejecutar `npm run prisma:generate`, `npx prisma migrate deploy` y `npm run prisma:seed`, en ese orden. `VITE_API_URL` pertenece al proyecto web y no contiene credenciales. Añadir `.env` a `.gitignore`.

### 10.2 Docker Compose (todo empaquetado)

Crear `docker-compose.yml` en la raíz del proyecto con tres servicios:
1. **`db` (PostgreSQL):** volumen persistente local, puerto `5432` expuesto para inspección con DBeaver y `healthcheck`.
2. **`backend` (NestJS):** `Dockerfile` en `backend/`, depende de `db` (`condition: service_healthy`). Al arrancar ejecuta `prisma migrate deploy` y el `seed` idempotente antes de levantar el servidor en el puerto `3001`.
3. **`frontend` (React + Vite):** `Dockerfile` multi-stage en `frontend/` (build con Vite + Nginx o servidor estático), depende de `backend`, expuesto en el puerto `5173` (o `8080`/`80`).

De este modo, `docker compose up --build` (ejecutado desde la raíz) levanta base de datos (con esquema y datos iniciales), backend y frontend listos para probar. Durante desarrollo también es posible levantar solo `db` con `docker compose up -d db` y correr `backend/` y `frontend/` localmente con `npm`.

### 10.3 Migraciones y seed

Orden recomendado:

1. Definir `schema.prisma` con PK, FK, índices, UNIQUE y CHECKs.
2. Crear migración inicial con `prisma migrate dev`.
3. Generar Prisma Client.
4. Crear un seed idempotente con al menos dos clientes y tres productos.
5. Opcionalmente crear un borrador de demostración para facilitar la prueba de la UI.
6. Verificar que `prisma migrate deploy`/las instrucciones de despliegue reproducen el esquema desde cero.

No editar la base de datos manualmente sin reflejarlo en una migración.

---

## 11. Nice-to-have seleccionado y criterio de aceptación

### 11.1 Prioridad A — Health check

- Endpoint `GET /api/health`.
- Devuelve estado de API y conectividad con PostgreSQL.
- No revelar cadenas de conexión ni detalles internos.
- Criterio: devuelve éxito cuando la API y DB están disponibles, y un estado no saludable cuando la DB no responde.

### 11.2 Prioridad A — Logging estructurado y correlationId

- Generar un `correlationId` por petición si no llega uno válido del cliente; aceptar uno entrante bajo una política clara.
- Incluirlo en logs y devolverlo en header de respuesta.
- Registrar método, ruta, statusCode, duración y correlationId.
- Evitar registrar datos fiscales, correos, importes sensibles o payloads completos innecesariamente.

Se puede implementar con `nestjs-pino` o un logger estructurado equivalente. No construir un sistema de observabilidad completo.

### 11.3 Prioridad B — CI básica

Workflow de GitHub Actions:

1. Checkout.
2. Instalar versión Node LTS elegida.
3. `npm ci`.
4. Lint.
5. Pruebas unitarias.
6. Build de API y frontend.

Si las e2e necesitan PostgreSQL, usar un servicio PostgreSQL en el workflow o separarlas en un job que levante el servicio.

### 11.4 Prioridad C — Reporte mensual simple (solo si todo lo anterior está terminado)

- Endpoint de lectura que agrupe facturas por mes y muestre importes emitidos, pagados y pendientes, según el significado exacto acordado.
- Definir si anuladas quedan excluidas.
- Hacer agregación en PostgreSQL, no descargar todas las facturas para sumar en Node.
- Agregar prueba de la consulta y documentar la interpretación de cada total.

No comenzar el reporte antes de terminar numeración concurrente, pruebas y UI mínima.

---

## 12. Plan de trabajo de dos días

El siguiente plan presupone unas 8–10 horas efectivas distribuidas en dos días. Reservar margen para errores de instalación, migraciones y correcciones. El orden está pensado para no descubrir la lógica esencial al final.

### Día 1 — Núcleo backend y persistencia

#### Fase 1. Preparación y decisiones (30–45 min)

- [x] Crear repositorio Git.
- [x] Crear estructura `backend/` y `frontend/`.
- [x] Crear `docs/` (`architecture/`, `diagrams/`, `decisions/`).
- [x] Fijar Node LTS v24.24.0 en `.nvmrc`.
- [x] Usar npm como package manager del backend (`backend/package-lock.json`).
- [x] Inicializar NestJS con TypeScript estricto (`backend/tsconfig.json` tiene `strict: true`).
- [x] Documentar las decisiones iniciales en esta guía: React SPA, monorepo simple, Clean Architecture/DDD selectivo, Prisma y política monetaria.
- [x] Crear ADRs formales en `docs/decisions/`.
- [x] Crear `.gitignore` y `.env.example` en la raíz.
- [x] Crear primer commit (`b52b358`: migración, seed inicial y modelo de BD).

**Resultado:** repositorio ejecutable y decisiones iniciales registradas.

#### Fase 2. PostgreSQL y modelo de datos (45–60 min)

- [x] Crear `docker-compose.yml` en la raíz con PostgreSQL (volumen y healthcheck) y servicio `backend`.
- [x] Añadir el servicio `frontend` al Compose.
- [x] Ejecutar migraciones y seed al iniciar el contenedor del backend. *(Verificado desde una copia limpia con `docker compose up --build`.)*
- [x] Diseñar tablas `customers`, `products`, `invoices`, `invoice_lines`, `invoice_sequences`.
- [x] Definir PK/FK y cardinalidades.
- [x] Definir UNIQUE para identificación fiscal, código de producto y número de factura.
- [x] Definir índices para cliente, estado y fecha.
- [x] Definir CHECKs de cantidad (> 0), precio (>= 0) e ITBMS (0, 7, 10 o 15).
- [x] Definir moneda USD como configuración global del backend/frontend.
- [x] Permitir overrides de precio y tasa por línea solo en facturas en borrador.
- [x] Crear esquema Prisma y primera migración.
- [x] Implementar seed idempotente.
- [x] Confirmar que se puede eliminar/recrear el contenedor y levantar el esquema desde migraciones.

**Resultado:** base local reproducible con datos de demostración.

#### Fase 3. Dominio de facturación (60–75 min)

- [x] Crear `InvoiceStatus`.
- [x] Crear `Money` en USD con operaciones decimales y redondeo `ROUND_HALF_UP`.
- [x] Crear `TaxRate` para ITBMS (0, 7, 10 y 15), `Quantity` con hasta tres decimales e `InvoiceNumber`.
- [x] Crear `InvoiceLine` como VO.
- [x] Crear `Invoice` como Aggregate Root.
- [x] Implementar construcción de factura y cálculo de líneas/totales.
- [x] Implementar `issue`, `markAsPaid`, `cancel` y protección de edición.
- [x] Definir errores de dominio tipados.
- [x] Escribir pruebas unitarias del dominio desde el inicio.

**Resultado:** reglas críticas probadas sin NestJS ni PostgreSQL.

#### Fase 4. Casos de uso y puertos (60–75 min)

- [x] Definir interfaces de repositorio para clientes, productos y facturas.
- [x] Definir tokens de inyección.
- [x] Crear `CreateDraftInvoiceUseCase`.
- [x] Crear `UpdateDraftInvoiceUseCase`.
- [x] Crear `IssueInvoiceUseCase`.
- [x] Crear `PayInvoiceUseCase` y `CancelInvoiceUseCase`.
- [x] Mantener las dependencias hacia interfaces.
- [x] Crear fakes/mocks y probar al menos tres casos de uso.

**Resultado:** aplicación independiente de Prisma y reglas cubiertas con pruebas.

#### Fase 5. Adaptadores Prisma y emisión atómica (75–90 min)

- [x] Crear `PrismaService` dentro de infraestructura.
- [x] Crear mapeadores Prisma ↔ dominio.
- [x] Implementar repositorios de clientes/productos/facturas.
- [x] Implementar la operación de emisión en una transacción.
- [x] Añadir upsert SQL atómico para `invoice_sequences`.
- [x] Añadir actualización condicional de factura en estado borrador.
- [x] Verificar restricción UNIQUE de número.
- [x] Probar manualmente la emisión y el rollback ante fallo.

**Resultado:** persistencia real con protección de concurrencia a nivel de PostgreSQL.

#### Fase 6. Primera capa HTTP (45–60 min)

- [x] Crear controladores CRUD de clientes y productos.
- [x] Crear DTOs y validación global.
- [x] Crear endpoints de factura y acciones de estado.
- [x] Crear filtro global de errores y formato estándar.
- [x] Configurar Swagger/OpenAPI.
- [x] Probar endpoints con Postman/Swagger.
- [x] Crear commit backend (`feat: implement invoicing api and domain rules`).

**Resultado:** API principal disponible y documentada.

### Día 2 — Pruebas, frontend, documentación y entrega

#### Fase 7. Completar API y pruebas críticas (75–90 min)

- [x] Verificar CRUD y códigos HTTP.
- [x] Verificar paginación y filtros por estado/cliente.
- [x] Completar pruebas de cálculo y transiciones.
- [x] Completar pruebas de al menos tres casos de uso con mocks/fakes.
- [x] Crear e2e de crear → emitir → consultar.
- [x] Crear e2e de transición inválida o edición no permitida.
- [x] Crear prueba de concurrencia con PostgreSQL para facturas diferentes.
- [x] Probar solicitudes concurrentes para la misma factura.
- [x] Corregir cualquier diferencia de centavos o estado.
- [x] Conservar el orden de las líneas de factura (columna `position`, migración `20261227120000_invoice_line_position` y prueba e2e).

**Resultado:** criterios críticos de la rúbrica demostrados por pruebas.

#### Fase 8. Frontend React + Vite (90–120 min)

- [x] Crear proyecto React + TypeScript con Vite.
- [x] Configurar `VITE_API_URL` con la URL base de la API, incluyendo el prefijo `/api`.
- [x] Crear un cliente HTTP común que lea los mensajes de error del backend. Los errores esperados incluyen `statusCode`, `code`, `message`, `path` y `timestamp`; el error inesperado `500` contiene únicamente `statusCode` y `message`.
- [x] Crear listado paginado de facturas, con filtros por estado y cliente.
- [x] Navegación con `react-router`, diseño responsive (mobile-first, verificado en 320, 375, 768 y 1280 px) y paleta verde de la interfaz.
- [x] Crear los tipos del contrato HTTP y los servicios de clientes, productos y facturas (`frontend/src/types/`, `frontend/src/services/`).
- [x] Crear vista de detalle de factura con datos del cliente, fechas, número, estado, líneas, snapshots, totales y motivo de anulación cuando exista.
- [x] Crear formulario para crear/editar borradores con selección de cliente, fechas y selección de productos/servicios.
- [x] Implementar líneas dinámicas (agregar/quitar producto y cantidad); enviar cantidades y valores decimales como strings, no como números de punto flotante.
- [x] Permitir opcionalmente overrides de precio unitario y tasa ITBMS por línea, conforme al contrato de borradores.
- [x] Mostrar los importes y totales devueltos por el backend. No calcular importes monetarios con `number` en el frontend ni tratar un cálculo local como resultado autoritativo. La API no ofrece una operación de previsualización de totales; el total confirmado se obtiene al guardar/actualizar o consultar la factura. *(La vista previa del formulario usa `BigInt`, sin `number`, y se rotula como no definitiva.)*
- [x] Respetar las reglas de factura: edición solo en `BORRADOR`; emitir desde `BORRADOR`; pagar o anular desde `EMITIDA`; no ofrecer esas acciones para `PAGADA` o `ANULADA`.
- [x] Solicitar confirmación antes de emitir, pagar o anular; la anulación debe enviar un motivo no vacío.
- [x] Crear vistas de administración para listar, crear y editar clientes y productos/servicios. Usar sus listados para poblar los selectores del formulario de factura; contemplar que el borrado puede ser rechazado si existen facturas relacionadas.
- [x] Mostrar el mensaje de éxito del backend cuando esté disponible y manejar errores de validación, `404` y conflictos `409` sin ocultar el mensaje recibido. Para operaciones sin mensaje de éxito en la respuesta, mostrar una notificación propia de la UI.
- [x] Mostrar estados loading, empty, error y confirmación de éxito.
- [x] Integrar la pantalla de login con `POST /api/auth/login` y consultar `GET /api/auth/me` para verificar la sesión.
- [x] Enviar solicitudes a la API con credenciales (`credentials: "include"` en `fetch` o `withCredentials: true` en Axios); no guardar el JWT en `localStorage` ni en estado accesible a JavaScript.
- [x] Proteger las rutas React para navegación y experiencia de usuario, recordando que la autorización efectiva siempre la decide el backend.
- [x] Al cerrar sesión, llamar `POST /api/auth/logout` y limpiar el estado/datos privados de React; al restaurar la página (`pageshow` con `event.persisted`), volver a consultar `/api/auth/me` y redirigir si responde `401`.
- [x] No asumir que `Cache-Control: no-store` limpia el estado React ni desactiva de forma uniforme el back-forward cache; revalidar la sesión al restaurar la vista.
- [x] Documentar por qué se eligió React en vez de Vue. *(`docs/decisions/ADR-002-react-en-lugar-de-vue.md`)*
- [x] Pulir el menú y las páginas de Facturas, Clientes y Productos (encabezados con icono, tablas y pestañas que no se cortan desde 320 px).
- [x] Ampliar las tablas en escritorio y añadir en el listado de facturas el acceso directo para editar borradores (icono de lápiz).
- [x] Unificar la tipografía de las tres tablas y paginar Clientes y Productos (10 por página; se pagina en el frontend porque la API entrega el catálogo completo).
- [x] Mostrar ejemplos del formato esperado en los campos de los formularios de clientes y productos.
- [x] Corregir los botones Editar/Eliminar de Clientes y Productos, que quedaban recortados con textos largos (los textos se parten y en anchos intermedios los botones se apilan).
- [x] Pulir el login: botón de ojo para mostrar u ocultar la contraseña dentro del campo, campos del mismo tamaño y tarjeta más amplia.
- [x] Mover la sesión a un menú de cuenta flotante a la derecha de la cabecera (correo y, debajo, "Cerrar sesión"), que se cierra al tocar fuera, con `Esc` o al navegar.

**Resultado:** UI mínima completa según el enunciado.

#### Fase 9. Nice-to-have seleccionado (30–45 min)

- [x] Implementar `GET /api/health`.
- [x] Añadir autenticación backend por solicitud posterior: modelo `User` y migración aditiva, login/logout/consulta de sesión, JWT HS256 en cookie HttpOnly, hash de contraseñas con scrypt, guard global y validación de origen.
- [x] Configurar secret, expiración del access token, cookie y usuario inicial mediante variables de entorno; no se guardan secretos ni credenciales predeterminadas en código.
- [x] Añadir respuestas `no-store`, protección de origen para mutaciones, pruebas unitarias/HTTP y flujo de autenticación a la colección Postman.
- [x] Aplicar la migración en una base de pruebas, configurar `JWT_SECRET` y las credenciales `INITIAL_ADMIN_*` en `.env`, ejecutar el seed y validar login/logout contra PostgreSQL. *(Validado en una base temporal con credenciales desechables.)*
- [x] Ejecutar las pruebas e2e existentes contra una base de pruebas migrada.
- [x] Completar la integración de login y sesión en React según los pasos pendientes de la Fase 8.
- [x] Confirmar que los requisitos principales, Docker Compose y las pruebas críticas están completos antes de iniciar el reporte mensual. (Compose se completó después del reporte.)
- [x] Mantener el reporte como consulta de solo lectura sobre PostgreSQL existente, sin Redis ni servicios externos.
- [x] Agrupar por mes de `issueDate` y por `customerId`; mostrar el nombre actual del cliente como etiqueta.
- [x] Definir los estados del reporte: facturado = `EMITIDA` + `PAGADA`; cobrado = `PAGADA`; pendiente = `EMITIDA`; excluir `BORRADOR` y `ANULADA`.
- [x] Definir el contrato: `GET /api/reports/monthly?fromMonth=YYYY-MM&toMonth=YYYY-MM`, con `customerId=UUID` opcional.
- [x] Validar formato de ambos meses, que el mes inicial no sea posterior al final y un período máximo acotado (propuesta: 24 meses).
- [x] Crear una consulta de aplicación de solo lectura y un puerto de lectura para el reporte, siguiendo la arquitectura del backend.
- [x] Implementar el adaptador Prisma/PostgreSQL en infraestructura y ejecutar la agregación en la base de datos por mes, cliente y estado; no sumar todas las facturas en memoria ni calcular importes en el frontend.
- [x] Añadir controlador/DTO para validar los filtros y devolver por fila al menos `month`, `customerId`, `customerName`, `invoiceCount`, `invoicedTotal`, `collectedTotal` y `pendingTotal`.
- [x] Mantener importes como strings decimales en el contrato de respuesta.
- [x] Añadir pruebas de agrupación por mes/cliente, inclusión y exclusión de estados, límites de mes/año, período vacío, filtros inválidos y precisión decimal.
- [x] Probar desde Postman con varios clientes y meses; verificar status, estructura y totales comparándolos con las facturas persistidas. (Carpeta «Reporte mensual» de la colección, ejecutada con Newman: 21/21.)
- [x] Crear una vista sencilla en el frontend con filtros de período/cliente y tabla de resultados; mostrar los valores devueltos por la API sin recalcularlos.
- [x] Verificar el flujo integrado frontend → API → PostgreSQL y documentar el endpoint. (`docs/reporte-mensual.md`)
- [x] Marcar el reporte como listo solo cuando pasen las pruebas automatizadas, Postman y la verificación integrada, y los totales coincidan con las facturas persistidas.
- [x] Dejar logging estructurado/`correlationId` y CI básica de GitHub Actions como extras secundarios; abordar `correlationId` únicamente al final, después de completar y validar el reporte.

**Resultado:** extras pequeños que no comprometen el alcance obligatorio.

#### Fase 10. Documentación y revisión final (45–60 min)

- [x] Completar README con requisitos previos e instalación.
- [x] Documentar variables de entorno.
- [x] Documentar Docker Compose, migraciones, seed, dev y test. *(`docs/despliegue-docker.md`; el README queda pendiente.)*
- [x] Añadir diagrama ER consistente con `schema.prisma`. *(`docs/diagrams/diagramas.md`)*
- [x] Añadir diagrama de clases consistente con las clases reales. *(`docs/diagrams/diagramas.md`)*
- [x] Resumir decisiones arquitectónicas en máximo una página dentro de la documentación de entrega. *(`docs/resumen-decisiones.md`)*
- [x] Añadir enlace local de Swagger.
- [x] Confirmar que no se subieron `.env`, secretos ni archivos innecesarios.
- [x] Revisar historial de commits.
- [x] Ejecutar el flujo completo desde cero siguiendo el README.
- [x] Crear commit final (`docs: complete technical documentation and delivery checks`).

**Resultado:** repositorio reproducible, pruebas verificadas y documentación coherente.

---

## 13. Checklist de aceptación antes de entregar

### Requisitos obligatorios

- [x] NestJS + TypeScript estricto.
- [x] PostgreSQL y migraciones.
- [x] Seed funcional.
- [x] CRUD de clientes con identificación fiscal única.
- [x] CRUD de productos con código único.
- [x] Crear factura con cliente y una o más líneas.
- [x] Calcular subtotal, impuesto y total en servidor.
- [x] No utilizar `number` para cálculos monetarios.
- [x] Número asignado al emitir con formato `INV-AAAA-000001`.
- [x] Unicidad/consecutividad segura ante concurrencia.
- [x] Transiciones válidas e inválidas cubiertas.
- [x] Edición solo en borrador.
- [x] Listado paginado con filtros estado/cliente.
- [x] Errores claros, tipados y consistentes.
- [x] Swagger/OpenAPI operativo.
- [x] Pruebas unitarias de reglas de factura.
- [x] Pruebas de al menos tres casos de uso con repositorios simulados.
- [x] Una o dos e2e de factura, preferiblemente.
- [x] Frontend con listado y detalle de facturas, formulario de líneas dinámicas, acciones válidas según estado y vistas para administrar clientes y productos/servicios.

### Arquitectura

- [x] Módulos `auth`, `customers`, `products`, `invoices` y `reports`.
- [x] Capas domain, application, infrastructure y presentation.
- [x] Controladores sin reglas de negocio.
- [x] Casos de uso dependen de interfaces.
- [x] Domain y application no importan Prisma.
- [x] Errores de dominio se traducen en la capa HTTP.
- [x] Prisma solo se utiliza en infraestructura.

### Entrega

- [x] README reproducible desde cero.
- [x] Diagrama ER. *(`docs/diagrams/diagramas.md`)*
- [x] Diagrama de clases del dominio. *(`docs/diagrams/diagramas.md`)*
- [x] Decisiones de arquitectura (máximo una página para el apartado solicitado).
- [x] Ruta/URL de Swagger documentada.
- [x] `.env.example` sin credenciales reales.
- [x] Historial de commits claro.
- [x] Repositorio con acceso para el equipo evaluador.
- [x] Enviar enlace del repositorio y documentación según el correo indicado en el enunciado; asunto: `Prueba técnica - Backend - [Nombre Apellido]`.

---

## 14. Decisiones arquitectónicas (resumen breve para el README)

Esta sección puede copiarse y adaptarse para cumplir el apartado de máximo una página del documento de entrega.

1. **Monolito modular:** se elige una sola API NestJS organizada por clientes, productos y facturas para evitar la complejidad operativa de microservicios en un dominio pequeño.
2. **Clean Architecture:** cada módulo separa dominio, aplicación, infraestructura y presentación. Los casos de uso dependen de interfaces para permitir pruebas con repositorios simulados y evitar acoplamiento al ORM.
3. **DDD táctico selectivo:** `Invoice` es Aggregate Root porque protege líneas, totales y transiciones; `Money`, `TaxRate`, `Quantity` e `InvoiceNumber` son Value Objects. `InvoiceLine` es un objeto de valor propiedad de la factura y no tiene ciclo de vida de dominio independiente.
4. **Prisma y PostgreSQL:** Prisma implementa los repositorios en infraestructura; PostgreSQL protege unicidad, relaciones y numeración mediante restricciones y transacciones.
5. **Numeración concurrente:** el consecutivo anual se incrementa mediante una operación atómica y se guarda junto con la emisión de la factura dentro de una misma transacción.
6. **Moneda y precisión:** se usa USD como moneda única; PostgreSQL `NUMERIC` y aritmética decimal mantienen precisión. Los importes se transportan como strings y se redondea por línea con `ROUND_HALF_UP`.
7. **ITBMS y snapshots:** el catálogo proporciona precio/tasa predeterminados; cada línea de factura permite overrides en borrador y conserva snapshots inmutables al emitir. El MVP ofrece tasas ITBMS de 0%, 7%, 10% y 15%.
8. **Fecha y consecutivo:** el año del número se obtiene de `issue_date`, mientras `issued_at` conserva el instante técnico real de emisión en UTC.
9. **React SPA:** se utiliza la alternativa permitida por el enunciado porque el frontend es mínimo y consume la API directamente; un BFF no aporta valor en este escenario.
10. **Trade-offs:** se añadió autenticación básica con access JWT en cookie HttpOnly, sin refresh tokens ni roles; se omiten Redis, pagos parciales, Excel/PDF y soft delete para proteger el tiempo y la calidad del alcance principal. Como mejoras futuras se podrían agregar autorización granular, auditoría y eventos de dominio con consumidores.

---

## 15. Riesgos y preguntas del enunciado que no deben ocultarse

El PDF deja algunos detalles abiertos. La solución debe documentar las decisiones adoptadas en vez de fingir que estaban especificadas.

| Ambigüedad | Decisión inicial propuesta | Qué confirmar si hay oportunidad |
|---|---|---|
| Moneda | USD, moneda única para toda la aplicación. | Confirmado. |
| Precio/impuesto por línea | Editables en borrador; el catálogo aporta valores por defecto y la factura conserva snapshots. | Confirmado. |
| Año de consecutivo | Usar el año de `issue_date`; `issued_at` queda como timestamp técnico de auditoría. | Decisión recomendada y adoptada. |
| ITBMS | MVP con tasas 0%, 7%, 10% y 15%; redondeo por línea con `ROUND_HALF_UP`. | Política técnica propuesta; verificar la tasa aplicable según el bien/servicio real. |
| Cantidad | Permitir hasta tres decimales para horas/servicios o unidades fraccionarias. | Confirmado como decisión del proyecto. |
| Anulación | Solo desde `EMITIDA`; `PAGADA` y `ANULADA` finales. Se agrega campo `cancellation_reason` (motivo de anulación). | Decisión confirmada del proyecto. |
| Borradores | No reciben número hasta emitir. | No requiere confirmación: es la lectura más directa de “al emitir una factura se le asigna un número”. |
| Fechas al emitir | `due_date >= issue_date` y bloquear fechas futuras (`issue_date <= hoy` en `America/Panama`); fechas pasadas permitidas. | Decisión confirmada del proyecto. |
| Estados | Valores en español (`BORRADOR`, `EMITIDA`, `PAGADA`, `ANULADA`) en API y BD. | Decisión confirmada del proyecto. |
| Eliminación | Restringir cuando hay referencias; no borrar facturas. | ¿Se espera eliminación física o soft delete? Soft delete es opcional en el PDF. |
| Zona horaria | Persistir timestamps en UTC y fechas comerciales como DATE. | ¿Hay una zona horaria corporativa para `issued_at`? |

---

## 16. Referencias técnicas

Estas referencias complementan el enunciado; no cambian sus requisitos.

- [Node.js — Releases](https://nodejs.org/en/about/previous-releases): comprobar versiones LTS y fin de soporte. Node 20 figura como EOL en la tabla vigente consultada.
- [NestJS — First steps](https://docs.nestjs.com/first-steps): requisitos de Node y arranque del proyecto.
- [NestJS — Custom providers](https://docs.nestjs.com/fundamentals/custom-providers): tokens de inyección para interfaces y providers `useClass`.
- [XState v5 — documentación oficial](https://stately.ai/docs/xstate/v5): máquinas de estados, eventos, transiciones y guardas en TypeScript.
- [XState — conceptos](https://stately.ai/docs/what-is-xstate): uso de máquinas/actores y soporte para backend y frontend.
- [NestJS — Validation](https://docs.nestjs.com/techniques/validation): `ValidationPipe`, `whitelist`, `forbidNonWhitelisted` y `transform`.
- [NestJS — Prisma recipe](https://docs.nestjs.com/recipes/prisma): integración de Prisma con NestJS.
- [Prisma — Fields & types](https://www.prisma.io/docs/orm/v6/prisma-client/special-fields-and-types): soporte para `Decimal` con Decimal.js (consultar la documentación de la misma versión mayor instalada).
- [Vite — Getting started](https://vite.dev/guide/): plantillas React + TypeScript y requisitos de Node.
- [Dirección General de Ingresos (DGI) — ITBMS](https://dgi.mef.gob.pa/itbms/itbms): tasas publicadas para ITBMS general y categorías específicas en Panamá.

---

## 17. Conclusión y orden real de ejecución

La prueba debe resolverse como un **monolito modular**, no como microservicios. La combinación NestJS + PostgreSQL + Prisma + React SPA es compatible con el enunciado siempre que se justifique el uso de React y se mantengan estrictamente separadas las capas del backend.

La aplicación de DDD debe concentrarse en el dominio de facturación: `Invoice` como agregado, `Money`, `TaxRate` e `InvoiceNumber` como objetos de valor, y reglas explícitas para cálculo, edición y transición. No es necesario implementar todos los patrones de DDD.

El riesgo técnico más importante es la numeración consecutiva concurrente. Debe diseñarse con PostgreSQL y transacciones desde el principio, y debe tener una prueba de integración específica. Después se completa el mínimo de frontend y documentación. Los extras se implementan únicamente cuando los criterios obligatorios estén cubiertos.

**Orden recomendado para empezar:** estructura y migración → modelo de dominio y pruebas → puertos/casos de uso → adaptadores Prisma y emisión atómica → controladores/Swagger → e2e/concurrencia → React SPA → documentación → extras.
