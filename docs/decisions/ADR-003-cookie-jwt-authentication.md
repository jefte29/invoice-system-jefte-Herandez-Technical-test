# ADR-003: Autenticación JWT en cookie HttpOnly

- **Estado:** Aceptada
- **Fecha:** 2026-12-28

## Contexto

El alcance inicial no tenía usuarios ni inicio de sesión. Más adelante se pidió que la aplicación y los datos de negocio solo fueran accesibles después de identificarse. Había que resolverlo sin añadir un BFF, sin guardar secretos en el repositorio y de forma que funcionara tanto en local, sin HTTPS, como en un despliegue con HTTPS.

## Decisión

La sesión se basa en un JWT de corta duración que viaja en una cookie `HttpOnly`. Se descartó guardarlo en `localStorage` porque cualquier script de la página podría leerlo; con la cookie, el navegador lo envía solo y JavaScript nunca lo ve. El backend decide quién puede acceder y el frontend se limita a acompañar al usuario.

### En el backend

Primero se añadió el modelo de usuario en PostgreSQL y el seed, que crea la cuenta inicial con `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD`. El correo se guarda en minúsculas y la contraseña como hash scrypt con sal, una función deliberadamente costosa; un hash rápido como SHA-256 no sería adecuado. El JWT se firma con HS256 usando `JWT_SECRET`, que debe ser aleatorio y de al menos 32 bytes.

El módulo `auth` expone `POST /api/auth/login`, `POST /api/auth/logout` y `GET /api/auth/me`. Un guard global protege todo lo demás, de modo que una ruta nueva nace protegida; solo login, logout y health son públicos. La cookie se limita a `/api`, usa `SameSite=Lax` (o `Strict`) y exige `Secure` cuando `NODE_ENV=production`. Como protección adicional frente a CSRF, las peticiones que modifican datos y declaran un `Origin` distinto de los de `WEB_ORIGIN` se rechazan con `403`; las que no lo declaran, como las de Postman, se aceptan. Las respuestas llevan `Cache-Control: no-store, no-cache, must-revalidate, private`.

La duración se configura con `JWT_ACCESS_TTL_SECONDS` (900 segundos por defecto). No hay refresh token: al vencer, se vuelve a iniciar sesión.

### En el frontend

La SPA pregunta al arrancar a `/api/auth/me` y según la respuesta muestra la aplicación o la pantalla de login. Todas las peticiones se envían con `credentials: 'include'` y en el navegador no se guarda ningún token: en memoria solo queda quién ha entrado.

Las rutas internas están envueltas en una guarda que lleva al login y, tras entrar, devuelve a la página que se había pedido. La guarda es una comodidad de navegación, no una medida de seguridad: los datos los protege la API. La pantalla de login pide correo y contraseña, valida ambos antes de enviar, permite mostrar la contraseña con un botón de ojo y muestra el mensaje del backend cuando las credenciales fallan.

Una vez dentro, un botón con la inicial del usuario, a la derecha de la cabecera, despliega una tarjeta con su correo y la opción de cerrar sesión. Cerrar sesión se trata como una navegación para que, si hay un formulario con cambios sin guardar, la aplicación avise antes de descartarlos. Si la sesión vence, cualquier respuesta `401` lleva al login con un aviso. Y si el navegador restaura una página con el botón "atrás", la sesión se vuelve a comprobar antes de mostrar datos, porque `no-store` por sí solo no borra lo que React conserva en memoria.

### En Docker Compose

Nginx sirve la SPA y reenvía `/api` al backend, así que el navegador ve un único origen y la cookie funciona sin configuración adicional. Como ese entorno es local y usa HTTP, Compose arranca el backend con `NODE_ENV=development` y `AUTH_COOKIE_SECURE=false`. Antes de publicar la aplicación hay que poner HTTPS delante y activar `production` y `Secure`. Ver [despliegue con Docker](../despliegue-docker.md).

## Consecuencias

La API protege los datos aunque se llame directamente, y el token no queda al alcance de JavaScript. A cambio, hay límites que se aceptan para este alcance:

- Cerrar sesión borra la cookie del navegador, pero no revoca un token ya copiado, que sigue siendo válido hasta que caduque.
- Si la sesión vence con un formulario a medias, lo escrito se pierde al volver al login. Subir `JWT_ACCESS_TTL_SECONDS` lo hace menos probable, a cambio de alargar la vida de un token copiado.
- Cambiar `JWT_SECRET` cierra todas las sesiones. Cambiar la contraseña inicial requiere volver a ejecutar el seed (en Compose, basta con recrear el backend).
- No hay registro, roles, recuperación de contraseña, MFA ni límite de intentos. Antes de exponer la API a internet se debe limitar los intentos de login.
