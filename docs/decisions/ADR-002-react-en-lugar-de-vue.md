# ADR-002: React en lugar de Vue 3 para el frontend

- **Estado:** Aceptada
- **Fecha:** 2026-12-28

## Contexto

El enunciado propone Vue 3 con TypeScript para el frontend mínimo, pero permite React o Angular por la flexibilidad de la prueba técnica,La interfaz requerida consume la API REST de NestJS y necesita vistas para facturas, clientes y productos, formularios con líneas dinámicas y acciones que dependen del estado de la factura. El alcance no requiere autenticación, renderizado del lado del servidor ni una capa BFF.

## Decisión

Se elige **React con Vite y TypeScript** para construir una SPA porque es una alternativa permitida por el enunciado y el equipo puede avanzar con ella sin asumir la curva de aprendizaje de Vue. React cubre las pantallas necesarias —listado y detalle de facturas, formularios con líneas dinámicas, administración básica de clientes y productos, y acciones por estado— sin agregar complejidad que no aporte al alcance. Esta elección permite dedicar el esfuerzo principal a terminar la interfaz y validar las reglas y pruebas del backend.

La navegación utiliza `react-router`, lo que permite separar vistas y conservar filtros en la URL. Para el estado de esta aplicación no se incorpora una librería adicional: `useState`, `useEffect` y el hook propio `useAsync` son suficientes para las peticiones y estados de carga. El estilo se implementa con CSS propio y enfoque mobile-first, sin añadir una librería de componentes. El frontend conoce únicamente el contrato HTTP a través de sus tipos y servicios; no comparte entidades del dominio ni decide los importes de factura. Cualquier vista previa de importes es informativa y el backend continúa siendo la fuente autoritativa del cálculo.

## Consecuencias

La principal consecuencia es que el proyecto se aparta de la tecnología preferida en el enunciado, por lo que este ADR deja explícita la justificación de la alternativa permitida. La decisión mantiene el frontend desacoplado de las entidades y la persistencia del backend, pero implica que la caché, los reintentos y la sincronización de datos entre vistas no vienen resueltos por una librería especializada; si el producto crece y esas necesidades aparecen, se deberá evaluar una solución de datos dedicada. Al desplegar la SPA en un servidor estático, la configuración debe enviar las rutas internas a `index.html`; de lo contrario, recargar una URL de una vista distinta a la raíz puede producir un `404`.
