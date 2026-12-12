# Contrato del reporte del agente de código

El reporte radial de cada estudiante consume un único endpoint. Mientras el
agente no esté conectado, el backend responde `501` y la UI muestra un reporte
de ejemplo generado localmente.

## Endpoint

```
GET /api/students/:id/report
```

- `:id` es el identificador del estudiante (`s-101`, `s-<uuid>`, etc.).
- El endpoint es local: el servidor escucha en `127.0.0.1` por defecto.
- Si el estudiante no existe: `404 { error, code: "NOT_FOUND" }`.
- Si el agente no está configurado: `501 { error, code: "AGENT_NOT_CONFIGURED" }`.

## Respuesta esperada

```json
{
  "source": "agent",
  "status": "ready",
  "generatedAt": "2026-12-11T12:00:00.000Z",
  "summary": "El estudiante demuestra...",
  "repository": {
    "url": "https://github.com/usuario/repo",
    "defaultBranch": "main",
    "commits": 42,
    "lastCommitAt": "2026-12-10T18:30:00.000Z"
  },
  "axes": [
    {
      "key": "abstraccion",
      "label": "Abstracción",
      "score": 8.5,
      "confidence": 0.82,
      "evidence": ["TP2: jerarquía de figuras con clase abstracta"]
    }
  ]
}
```

### Ejes de Programación Orientada a Objetos

Los `key` deben coincidir exactamente con los definidos en
`src/lib/report.js` (`POO_AXES`):

| key | Eje |
| --- | --- |
| `abstraccion` | Abstracción |
| `encapsulamiento` | Encapsulamiento |
| `herencia` | Herencia |
| `polimorfismo` | Polimorfismo |
| `diseno` | Diseño de clases |
| `testing` | Testing |
| `git` | Trabajo con Git |
| `calidad` | Calidad de código |

Reglas de datos:

- `score`: número entre `0` y `10`.
- `confidence`: número entre `0` y `1` (opcional, por defecto `0`).
- `evidence`: lista de textos cortos que justifican la nota del eje (opcional).
- Si falta un eje, la UI lo muestra en `0`; conviene devolver los ocho.
- Los textos `summary` y `evidence` se muestran en la ficha del estudiante.

## Cómo conectarlo

1. Implementar `getStudentReport(student)` en `server/agent.js`.
2. Leer el repositorio del estudiante con `student.github`.
3. Devolver el objeto con el contrato anterior.
4. No bloquear la API: si el análisis tarda, se recomienda ejecutarlo aparte
   (cola/job) y que este endpoint devuelva el último reporte persistido.

La UI no necesita cambios: `src/services/agentApi.js` ya consume el endpoint y
`src/lib/report.js` normaliza la respuesta.

## Seguridad

- Nunca guardar tokens de GitHub, claves de IA ni `client_secret*.json` en el
  repositorio. Usar variables de entorno locales (`.env`, ignorado por git).
- El servidor no debe exponerse fuera de `127.0.0.1`.
- Si el agente accede a repositorios privados, usar una cuenta institucional
  dedicada con permisos mínimos, no una cuenta personal.
- Registrar solo metadatos y evidencias; evitar clonar repositorios dentro de
  `data/`.
