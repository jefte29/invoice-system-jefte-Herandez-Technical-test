# Frontend

**Autor:** Jefte Hernandez dev JR

## Instalación y ejecución sin Docker

Requiere Node.js y npm. Desde la carpeta `frontend`:

```bash
npm ci
npm run dev
```

La aplicación inicia en `http://localhost:5173`.

## Dependencias

Instalación de las bibliotecas principales:

```bash
npm install react react-dom react-router
npm install --save-dev vite typescript @vitejs/plugin-react eslint @eslint/js typescript-eslint eslint-plugin-react-hooks eslint-plugin-react-refresh globals @types/node @types/react @types/react-dom @vitejs/devtools @vitejs/devtools-rolldown @vitejs/devtools-vite
```

`npm ci` instala las versiones fijadas en `package-lock.json`.

## Configuración de la API

La URL predeterminada es `http://localhost:3001/api`. Para usar otra, configura `VITE_API_URL` en `frontend/.env`.
