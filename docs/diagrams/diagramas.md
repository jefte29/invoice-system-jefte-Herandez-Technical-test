# Diagramas

GitHub dibuja estos bloques Mermaid automáticamente. También se pueden pegar en [mermaid.live](https://mermaid.live).

## Entidad-relación

Refleja [`schema.prisma`](../../backend/prisma/schema.prisma) con los nombres de tablas y columnas de PostgreSQL.

```mermaid
erDiagram
    customers ||--o{ invoices : "tiene"
    invoices ||--|{ invoice_lines : "contiene"
    products ||--o{ invoice_lines : "se factura en"

    users {
        uuid id PK
        varchar(254) email UK
        varchar(255) password_hash
        timestamptz created_at
        timestamptz updated_at
    }
    customers {
        uuid id PK
        varchar(160) name
        varchar(60) tax_id UK
        varchar(254) email
        varchar(300) address
        varchar(40) phone
        timestamptz created_at
        timestamptz updated_at
    }
    products {
        uuid id PK
        varchar(60) code UK
        varchar(160) name
        text description "opcional"
        decimal(12,2) unit_price
        decimal(5,2) tax_rate
        timestamptz created_at
        timestamptz updated_at
    }
    invoices {
        uuid id PK
        uuid customer_id FK
        varchar(20) number UK "nulo en borrador"
        InvoiceStatus status "BORRADOR EMITIDA PAGADA ANULADA"
        date issue_date
        date due_date
        varchar(160) customer_name_snapshot
        varchar(60) customer_tax_id_snapshot
        varchar(300) customer_address_snapshot
        decimal(12,2) subtotal
        decimal(12,2) tax_total
        decimal(12,2) total
        timestamptz issued_at "opcional"
        timestamptz paid_at "opcional"
        timestamptz cancelled_at "opcional"
        varchar(300) cancellation_reason "opcional"
        timestamptz created_at
        timestamptz updated_at
    }
    invoice_lines {
        uuid id PK
        uuid invoice_id FK "única junto con position"
        uuid product_id FK
        int position "orden de la línea"
        varchar(60) product_code_snapshot
        varchar(160) product_name_snapshot
        text description_snapshot "opcional"
        decimal(12,3) quantity
        decimal(12,2) unit_price
        decimal(5,2) tax_rate
        decimal(12,2) line_subtotal
        decimal(12,2) line_tax
        decimal(12,2) line_total
    }
    invoice_sequences {
        int year PK
        int last_number
    }
```

- No se puede borrar un cliente o un producto usado en facturas (`Restrict`); las líneas se borran con su factura (`Cascade`).
- `invoice_sequences` guarda el último consecutivo de cada año y `users` las cuentas de acceso; ninguna tiene claves foráneas.
- Una factura tiene una o más líneas (1..N). La regla la garantizan la API y el dominio; PostgreSQL por sí solo no la impone, porque la clave foránea permite una factura sin líneas.

## Clases

Corresponden a las clases e interfaces de `backend/src`. Se omiten DTOs, módulos de NestJS, errores concretos y métodos de acceso. El frontend usa componentes de función, no clases.

### Dominio

```mermaid
classDiagram
    direction LR

    class Invoice {
        +createDraft(params)$ Invoice
        +reconstitute(props)$ Invoice
        +updateDraft(params) void
        +assertCanIssue(now) void
        +issue(number, now) void
        +markAsPaid(now) void
        +cancel(reason, now) void
        +getIssueYear() number
        +toSnapshot() InvoiceSnapshot
    }
    class InvoiceLine {
        +productId string
        +productCodeSnapshot string
        +productNameSnapshot string
        +descriptionSnapshot string
        +quantity Quantity
        +unitPrice Money
        +taxRate TaxRate
        +lineSubtotal Money
        +lineTax Money
        +lineTotal Money
        +create(input)$ InvoiceLine
        +toSnapshot() InvoiceLineSnapshot
    }
    class InvoiceNumber {
        +year number
        +sequence number
        +fromParts(year, sequence)$ InvoiceNumber
        +parse(value)$ InvoiceNumber
        +format() string
    }
    class InvoiceStateMachine {
        +canTransition(current, event)$ boolean
        +transition(current, event)$ InvoiceStatus
    }
    class InvoiceStatus {
        <<enumeration>>
        BORRADOR
        EMITIDA
        PAGADA
        ANULADA
    }
    class Money {
        +from(input, fieldName)$ Money
        +zero()$ Money
        +add(other) Money
        +multiplyByDecimal(factor) Money
    }
    class TaxRate {
        +from(input)$ TaxRate
        +toFactor() DecimalValue
    }
    class Quantity {
        +from(input)$ Quantity
        +toDecimal() DecimalValue
    }
    class Customer {
        +create(params)$ Customer
        +reconstitute(props)$ Customer
        +update(params) void
        +toSnapshot() CustomerProps
    }
    class Product {
        +create(params)$ Product
        +reconstitute(props)$ Product
        +update(params) void
        +toSnapshot() ProductSnapshot
    }

    Invoice "1" *-- "1..*" InvoiceLine : líneas
    Invoice "1" o-- "0..1" InvoiceNumber : número
    Invoice --> InvoiceStatus : estado
    Invoice ..> InvoiceStateMachine : valida transiciones
    Invoice --> Money : totales
    InvoiceLine --> Quantity
    InvoiceLine --> Money
    InvoiceLine --> TaxRate
    Product --> Money
    Product --> TaxRate
    Invoice ..> Customer : customerId y copia de datos
    InvoiceLine ..> Product : productId y copia de datos
```

### Facturas: casos de uso, puertos y adaptadores

Los casos de uso dependen de interfaces; los adaptadores Prisma las implementan.

```mermaid
classDiagram
    direction TB

    class InvoicesController
    class CreateDraftInvoiceUseCase
    class UpdateDraftInvoiceUseCase
    class GetInvoiceByIdUseCase
    class ListInvoicesUseCase
    class IssueInvoiceUseCase
    class PayInvoiceUseCase
    class CancelInvoiceUseCase

    class InvoiceRepository {
        <<interface>>
        +findById(id)
        +findPaginated(filter)
        +save(invoice)
        +update(invoice)
    }
    class IssueInvoicePort {
        <<interface>>
        +issueDraftWithNextNumber(invoiceId, now)
    }
    class CustomerRepository {
        <<interface>>
    }
    class ProductRepository {
        <<interface>>
    }
    class PrismaInvoiceRepository
    class PrismaIssueInvoiceAdapter

    InvoicesController --> CreateDraftInvoiceUseCase
    InvoicesController --> UpdateDraftInvoiceUseCase
    InvoicesController --> GetInvoiceByIdUseCase
    InvoicesController --> ListInvoicesUseCase
    InvoicesController --> IssueInvoiceUseCase
    InvoicesController --> PayInvoiceUseCase
    InvoicesController --> CancelInvoiceUseCase

    CreateDraftInvoiceUseCase --> InvoiceRepository
    CreateDraftInvoiceUseCase --> CustomerRepository
    CreateDraftInvoiceUseCase --> ProductRepository
    UpdateDraftInvoiceUseCase --> InvoiceRepository
    UpdateDraftInvoiceUseCase --> CustomerRepository
    UpdateDraftInvoiceUseCase --> ProductRepository
    GetInvoiceByIdUseCase --> InvoiceRepository
    ListInvoicesUseCase --> InvoiceRepository
    PayInvoiceUseCase --> InvoiceRepository
    CancelInvoiceUseCase --> InvoiceRepository
    IssueInvoiceUseCase --> IssueInvoicePort

    InvoiceRepository <|.. PrismaInvoiceRepository
    IssueInvoicePort <|.. PrismaIssueInvoiceAdapter
```

### Clientes, productos, reportes y autenticación

```mermaid
classDiagram
    direction LR

    class CustomersController
    class CustomerUseCases["Create, Get, List, Update y Delete CustomerUseCase"]
    class CustomerRepository {
        <<interface>>
    }
    class PrismaCustomerRepository
    CustomersController --> CustomerUseCases
    CustomerUseCases --> CustomerRepository
    CustomerRepository <|.. PrismaCustomerRepository

    class ProductsController
    class ProductUseCases["Create, Get, List, Update y Delete ProductUseCase"]
    class ProductRepository {
        <<interface>>
    }
    class PrismaProductRepository
    ProductsController --> ProductUseCases
    ProductUseCases --> ProductRepository
    ProductRepository <|.. PrismaProductRepository

    class ReportsController
    class GetMonthlyReportUseCase
    class MonthlyReportReader {
        <<interface>>
        +read(filter)
    }
    class PrismaMonthlyReportReader
    ReportsController --> GetMonthlyReportUseCase
    GetMonthlyReportUseCase --> MonthlyReportReader
    MonthlyReportReader <|.. PrismaMonthlyReportReader

    class AuthController
    class AuthenticateUserUseCase
    class AuthUserRepository {
        <<interface>>
        +findByEmail(email)
    }
    class PasswordHasher {
        <<interface>>
        +hash(password)
        +verify(password, storedHash)
    }
    class AccessTokenIssuer {
        <<interface>>
        +issue(principal)
    }
    class PrismaAuthUserRepository
    class ScryptPasswordHasher
    class JwtAccessTokenIssuerAdapter
    class JwtAuthGuard
    class RequestOriginGuard
    AuthController --> AuthenticateUserUseCase
    AuthenticateUserUseCase --> AuthUserRepository
    AuthenticateUserUseCase --> PasswordHasher
    AuthenticateUserUseCase --> AccessTokenIssuer
    AuthUserRepository <|.. PrismaAuthUserRepository
    PasswordHasher <|.. ScryptPasswordHasher
    AccessTokenIssuer <|.. JwtAccessTokenIssuerAdapter
```

`JwtAuthGuard` y `RequestOriginGuard` se aplican a toda la API, por eso no cuelgan de un controlador.
