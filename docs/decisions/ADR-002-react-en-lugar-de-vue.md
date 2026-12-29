# ADR-002: React en lugar de Vue 3 para el frontend

- **Estado:** Aceptada
- **Fecha:** 2026-12-28

## Contexto

El enunciado propone Vue 3 con TypeScript para el frontend mínimo, pero permite React o Angular por ser prueba tenica con UI sencilla. La interfaz consume la API REST de NestJS y necesita vistas para facturas, clientes y productos, formularios con líneas dinámicas y acciones que dependen del estado de la factura. El alcance original no requería autenticación; posteriormente se añadió autenticación JWT mediante cookie HttpOnly en el backend. La aplicación sigue siendo una SPA y no requiere renderizado del lado del servidor ni una capa BFF.

## Decisión

Se elige **React con Vite y TypeScript** para construir una SPA porque es una alternativa permitida por el enunciado y permite completar las vistas requeridas sin agregar complejidad que no aporte al alcance. React cubre el listado y detalle de facturas, los formularios con líneas dinámicas, la administración básica de clientes y productos, el login y las acciones por estado. La autenticación reside en la API NestJS; no se introduce un BFF. El frontend envía la cookie con `credentials: 'include'`, usa la protección de rutas solo como experiencia de navegación y trata al backend como autoridad de autenticación.

La navegación utiliza `react-router`, lo que permite separar vistas y conservar filtros en la URL. Para el estado de esta aplicación no se incorpora una librería adicional: `useState`, `useEffect` y el hook propio `useAsync` son suficientes para las peticiones y estados de carga. El estilo se implementa con CSS propio y enfoque mobile-first, sin añadir una librería de componentes. El frontend conoce únicamente el contrato HTTP a través de sus tipos y servicios; no comparte entidades del dominio ni decide los importes de factura. Cualquier vista previa de importes es informativa y el backend continúa siendo la fuente autoritativa del cálculo.

## Consecuencias

La principal consecuencia es que el proyecto se aparta de la tecnología preferida en el enunciado, por lo que este ADR deja explícita la justificación de la alternativa permitida. La decisión mantiene el frontend desacoplado de las entidades y la persistencia del backend, pero implica que la caché, los reintentos y la sincronización de datos entre vistas no vienen resueltos por una librería especializada; si el producto crece y esas necesidades aparecen, se deberá evaluar una solución de datos dedicada. Las rutas de negocio de la API requieren sesión; la SPA lo resuelve con su pantalla de login y el envío de la cookie, según [ADR-003](./ADR-003-cookie-jwt-authentication.md). Un servidor estático debe devolver `index.html` en las rutas internas; de lo contrario, recargar una vista distinta de la raíz produciría un `404`. En Docker Compose lo hace Nginx (ver [despliegue con Docker](../despliegue-docker.md)).
