# Aula Tracker

Tracker de estudiantes para docentes, construido con React, Vite y Node.js.

## Requisitos

- Node.js 18 o posterior
- npm

## Desarrollo

```sh
npm install
npm run dev
```

Abre http://localhost:5173. Vite reenvía las peticiones `/api` al servidor Express en el puerto 3001.

## Producción

```sh
npm run build
npm start
```

## Arquitectura

```mermaid
flowchart LR
	subgraph UI[UI React]
		App[App]
		Nav[Barra lateral y navegación]
		Summary[Resumen y métricas]
		Roster[Lista de estudiantes<br/>búsqueda y filtros]
		Insights[Panel de seguimiento]
		Form[Formulario modal<br/>crear y editar]
		Request[request: fetch JSON]
		App --> Nav
		App --> Summary
		App --> Roster
		App --> Insights
		App --> Form
		Nav --> App
		Roster --> Form
		Form --> Request
		Roster --> Request
	end

	subgraph Server[Servidor Express]
		Get[GET /api/students<br/>listar]
		Post[POST /api/students<br/>crear y validar]
		Patch[PATCH /api/students/:id<br/>editar y validar]
		Delete[DELETE /api/students/:id<br/>eliminar]
		Static[Archivos estáticos<br/>build de Vite]
	end

	Proxy[Vite proxy<br/>desarrollo] -. /api .-> Server
	Request -->|HTTP /api| Get
	Request -->|HTTP /api| Post
	Request -->|HTTP /api| Patch
	Request -->|HTTP /api| Delete
	Get --> Data[(data/students.json)]
	Post --> Data
	Patch --> Data
	Delete --> Data
	Static --> UI
```

## Datos

El servidor crea `data/students.json` con un grupo de ejemplo en el primer inicio y guarda allí los cambios. Un estudiante se marca «En riesgo» si su asistencia es inferior al 85 % o su nota es inferior a 6.

La API ofrece `GET`, `POST` y `DELETE /api/students`, además de `PATCH /api/students/:id`.