# Aula Tracker

App local de seguimiento académico para docentes, construida con React, Vite y
Node.js/Express. Pensada para funcionar en la computadora del docente, sin
servicios externos obligatorios.

## Funcionalidad

- Navegación: **Resumen**, **Seguimiento**, **Estudiantes** y **Asignaturas**.
- Resumen: rendimiento por evaluación, prioridad de seguimiento, distribución
  académica y datos generales del grupo.
- Ficha de estudiante con notas, asistencia y **gráfico radial de comprensión
  de POO** alimentado por el agente de revisión de código (contrato en
  [`docs/agent-report-contract.md`](docs/agent-report-contract.md)).
- Alta de estudiantes con **nombre completo, correo y cuenta de GitHub**
  obligatorios.
- Contexto configurable: institución, siglas y letra de la facultad, carrera,
  materia y docente.
- Exportación CSV y persistencia local en `data/students.json`.

## Requisitos

- Node.js 18 o posterior
- npm

## Desarrollo

```sh
npm install
npm run dev
```

Abre http://localhost:5173. Vite reenvía las peticiones `/api` al servidor
Express en `http://127.0.0.1:3001`.

## Producción

```sh
npm run build
npm start
```

## Estructura

```
src/
  components/     Vistas y piezas de UI (tabs, modales, radar, reporte)
  hooks/          Estado de estudiantes y contexto académico
  lib/            Cálculos, métricas, contrato del reporte y helpers
  services/       Clientes HTTP de la API
  constants.js    Pestañas, filtros y contexto por defecto
server/
  index.js        Rutas Express y binding local
  store.js        Persistencia, validaciones y transacciones
  agent.js        Punto de integración del agente de código
data/             Datos locales (ignorados por git)
docs/             Contrato del reporte del agente
```

## API

| Método | Endpoint | Descripción |
| --- | --- | --- |
| `GET` | `/api/students` | Lista todos los estudiantes |
| `POST` | `/api/students` | Crea un estudiante (GitHub obligatorio) |
| `PATCH` | `/api/students/:id` | Actualiza campos enviados |
| `DELETE` | `/api/students/:id` | Elimina un estudiante |
| `GET` | `/api/students/:id/report` | Reporte del agente (`501` si no está configurado) |

Errores: `{ "error": "mensaje", "code": "CODIGO" }`.

## Datos y validaciones

- El servidor crea `data/students.json` con un grupo de ejemplo en el primer
  inicio y guarda allí los cambios de forma serializada.
- Si el archivo está corrupto, guarda un respaldo `students.json.corrupt-*.json`
  y regenera los datos.
- `name`, `email` y `github` son obligatorios; el correo debe ser único.
- `attendance` va de `0` a `100`; cada nota va de `0` a `10`.
- El estado (`Activo` / `En riesgo`) se calcula: asistencia menor a 85 o
  promedio menor a 6 (con notas cargadas).
- El servidor escucha en `127.0.0.1` por defecto (configurable con `HOST`).
