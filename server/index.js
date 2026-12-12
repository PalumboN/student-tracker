import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStudentReport } from './agent.js';
import { createStudentStore, StoreError } from './store.js';

const app = express();
const port = Number(process.env.PORT) || 3001;
const host = process.env.HOST || '127.0.0.1';
const root = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = path.join(root, '..', 'data');
const buildDirectory = path.join(root, '..', 'dist');

const store = await createStudentStore(dataDirectory);

app.use(express.json());

function handleError(response, error) {
  if (error instanceof StoreError) {
    return response.status(error.status).json({ error: error.message, code: error.code });
  }
  console.error('[api]', error);
  return response.status(500).json({
    error: 'Ocurrió un error inesperado. Intentá nuevamente.',
    code: 'INTERNAL_ERROR',
  });
}

app.get('/api/students', (_request, response) => {
  response.json(store.list());
});

app.post('/api/students', async (request, response) => {
  try {
    response.status(201).json(await store.create(request.body));
  } catch (error) {
    handleError(response, error);
  }
});

app.patch('/api/students/:id', async (request, response) => {
  try {
    response.json(await store.update(request.params.id, request.body));
  } catch (error) {
    handleError(response, error);
  }
});

app.delete('/api/students/:id', async (request, response) => {
  try {
    await store.remove(request.params.id);
    response.status(204).end();
  } catch (error) {
    handleError(response, error);
  }
});

app.get('/api/students/:id/report', async (request, response) => {
  const student = store.list().find((entry) => entry.id === request.params.id);
  if (!student) {
    return response.status(404).json({ error: 'Estudiante no encontrado.', code: 'NOT_FOUND' });
  }

  try {
    return response.json(await getStudentReport(student));
  } catch (error) {
    return response.status(error.status || 500).json({
      error: error.message || 'No se pudo generar el reporte del agente.',
      code: error.code || 'AGENT_ERROR',
    });
  }
});

app.use((error, _request, response, next) => {
  if (error?.type === 'entity.parse.failed') {
    return response.status(400).json({
      error: 'El cuerpo de la solicitud no es JSON válido.',
      code: 'INVALID_JSON',
    });
  }
  return next(error);
});

app.use(express.static(buildDirectory));
app.get('*', (_request, response) => {
  response.sendFile(path.join(buildDirectory, 'index.html'));
});

app.listen(port, host, () => {
  console.log(`API lista en http://${host}:${port}`);
});
