import express from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT) || 3001;
const root = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = path.join(root, '..', 'data');
const dataFile = path.join(dataDirectory, 'students.json');
const topicsFile = path.join(dataDirectory, 'topics.json');
const buildDirectory = path.join(root, '..', 'dist');

const initialStudents = [
  { id: 's-101', name: 'Lucía Fernández', email: 'lucia.fernandez@alumnos.edu', attendance: 96, grades: [{ label: 'TP1', grade: 9 }, { label: 'TP2', grade: 9 }, { label: 'Parcial 1', grade: 9.2 }], status: 'Activo' },
  { id: 's-102', name: 'Mateo Ruiz', email: 'mateo.ruiz@alumnos.edu', attendance: 72, grades: [{ label: 'TP1', grade: 6.1 }], status: 'En riesgo' },
  { id: 's-103', name: 'Valentina López', email: 'valentina.lopez@alumnos.edu', attendance: 91, grades: [{ label: 'TP1', grade: 8 }, { label: 'Parcial 1', grade: 8.7 }], status: 'Activo' },
  { id: 's-104', name: 'Nicolás Torres', email: 'nicolas.torres@alumnos.edu', attendance: 84, grades: [{ label: 'TP1', grade: 7.4 }], status: 'En riesgo' },
  { id: 's-105', name: 'Camila Sánchez', email: 'camila.sanchez@alumnos.edu', attendance: 98, grades: [{ label: 'TP1', grade: 9.6 }], status: 'Activo' },
  { id: 's-106', name: 'Santiago Díaz', email: 'santiago.diaz@alumnos.edu', attendance: 89, grades: [{ label: 'TP1', grade: 8.1 }], status: 'Activo' },
  { id: 's-107', name: 'Martina Castro', email: 'martina.castro@alumnos.edu', attendance: 67, grades: [{ label: 'Parcial 1', grade: 5.8 }], status: 'En riesgo' },
  { id: 's-108', name: 'Thiago Romero', email: 'thiago.romero@alumnos.edu', attendance: 93, grades: [{ label: 'TP1', grade: 8.9 }], status: 'Activo' },
];

async function loadStudents() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    const stored = JSON.parse(await readFile(dataFile, 'utf8'));
    return stored.map((student) => {
      const { grade, ...rest } = student;
      delete rest.course;
      const grades = Array.isArray(student.grades)
        ? student.grades
        : grade !== undefined
          ? [{ label: 'Nota', grade: Number(grade) }]
          : [];
      return { ...rest, grades, status: calculateStatus(rest.attendance, grades) };
    });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(dataFile, `${JSON.stringify(initialStudents, null, 2)}\n`);
    return initialStudents;
  }
}

let students = await loadStudents();

async function loadTopics() {
  try {
    return JSON.parse(await readFile(topicsFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const hasLegacyGrades = students.some((student) => (student.grades || []).length > 0);
    const initialTopics = hasLegacyGrades ? [{ id: randomUUID(), name: 'Tema general' }] : [];
    await writeFile(topicsFile, `${JSON.stringify(initialTopics, null, 2)}\n`);
    return initialTopics;
  }
}

let topics = await loadTopics();

if (topics.length > 0) {
  const firstTopic = topics[0];
  let migratedLegacyGrades = false;
  students = students.map((student) => {
    if (student.topicWork) return student;
    const legacyAssessments = (student.grades || []).map((item) => ({
      id: randomUUID(),
      label: item.label,
      grade: Number(item.grade),
    }));
    if (legacyAssessments.length > 0) migratedLegacyGrades = true;
    return {
      ...student,
      topicWork: legacyAssessments.length > 0
        ? { [firstTopic.id]: { assessments: legacyAssessments, comment: '' } }
        : {},
    };
  });
  if (migratedLegacyGrades) await saveStudents();
}

async function saveStudents() {
  await writeFile(dataFile, `${JSON.stringify(students, null, 2)}\n`);
}

async function saveTopics() {
  await writeFile(topicsFile, `${JSON.stringify(topics, null, 2)}\n`);
}

app.use(express.json());

app.use('/api', (request, response, next) => {
  if (request.method !== 'POST' && request.method !== 'PATCH') return next();

  const body = request.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return response.status(400).json({ error: 'El cuerpo de la solicitud debe ser un objeto JSON.' });
  }
  return next();
});

function asyncHandler(handler) {
  return (request, response, next) => {
    Promise.resolve(handler(request, response, next)).catch(next);
  };
}

function normalizeGrades(grades) {
  if (!Array.isArray(grades)) return null;
  for (const item of grades) {
    if (!item || typeof item.label !== 'string' || !item.label.trim()
      || !Number.isFinite(Number(item.grade))
      || Number(item.grade) < 0
      || Number(item.grade) > 10) {
      return null;
    }
  }
  return grades.map((item) => ({ label: item.label.trim(), grade: Number(item.grade) }));
}

function calculateStatus(attendance, grades) {
  const average = grades.length
    ? grades.reduce((sum, item) => sum + item.grade, 0) / grades.length
    : 0;
  return attendance < 85 || (grades.length > 0 && average < 6) ? 'En riesgo' : 'Activo';
}

function normalizeTopicWork(topicWork) {
  if (!topicWork || typeof topicWork !== 'object' || Array.isArray(topicWork)) return null;

  const normalized = {};
  for (const [topicId, entry] of Object.entries(topicWork)) {
    if (!topics.some((topic) => topic.id === topicId)
      || !entry || typeof entry !== 'object' || Array.isArray(entry)
      || !Array.isArray(entry.assessments)
      || typeof entry.comment !== 'string') return null;

    const assessments = [];
    for (const item of entry.assessments) {
      if (!item || typeof item.label !== 'string' || !item.label.trim()
        || !Number.isFinite(Number(item.grade))
        || Number(item.grade) < 0 || Number(item.grade) > 10) return null;
      assessments.push({
        id: typeof item.id === 'string' && item.id ? item.id : randomUUID(),
        label: item.label.trim(),
        grade: Number(item.grade),
      });
    }
    normalized[topicId] = { assessments, comment: entry.comment };
  }
  return normalized;
}

app.get('/api/topics', (_request, response) => {
  response.json(topics);
});

app.post('/api/topics', asyncHandler(async (request, response) => {
  const { name } = request.body;
  if (typeof name !== 'string' || !name.trim()) {
    return response.status(400).json({ error: 'El nombre del tema es obligatorio.' });
  }
  if (topics.some((topic) => topic.name.toLocaleLowerCase() === name.trim().toLocaleLowerCase())) {
    return response.status(409).json({ error: 'Ya existe un tema con ese nombre.' });
  }

  const topic = { id: randomUUID(), name: name.trim() };
  topics = [...topics, topic];
  await saveTopics();
  response.status(201).json(topic);
}));

app.delete('/api/topics/:id', asyncHandler(async (request, response) => {
  const remainingTopics = topics.filter((topic) => topic.id !== request.params.id);
  if (remainingTopics.length === topics.length) {
    return response.status(404).json({ error: 'Tema no encontrado.' });
  }

  topics = remainingTopics;
  students = students.map((student) => {
    const topicWork = { ...(student.topicWork || {}) };
    delete topicWork[request.params.id];
    return { ...student, topicWork };
  });
  await Promise.all([saveTopics(), saveStudents()]);
  response.status(204).end();
}));

app.get('/api/students', (_request, response) => {
  response.json(students);
});

app.post('/api/students', asyncHandler(async (request, response) => {
  const { name, email, attendance = 100, grades = [] } = request.body;
  if (![name, email].every((value) => typeof value === 'string' && value.trim())) {
    return response.status(400).json({ error: 'Nombre y correo son obligatorios.' });
  }
  if (!Number.isFinite(Number(attendance)) || Number(attendance) < 0 || Number(attendance) > 100) {
    return response.status(400).json({ error: 'La asistencia debe estar entre 0 y 100.' });
  }
  const normalizedGrades = normalizeGrades(grades);
  if (!normalizedGrades) return response.status(400).json({ error: 'Cada nota necesita una etiqueta y un valor entre 0 y 10.' });

  const attendanceValue = Number(attendance);
  const student = {
    id: `s-${Date.now()}`,
    name: name.trim(),
    email: email.trim(),
    attendance: attendanceValue,
    grades: normalizedGrades,
    topicWork: {},
    status: calculateStatus(attendanceValue, normalizedGrades),
  };
  students = [student, ...students];
  await saveStudents();
  response.status(201).json(student);
}));

app.patch('/api/students/:id', asyncHandler(async (request, response) => {
  const index = students.findIndex((student) => student.id === request.params.id);
  if (index === -1) return response.status(404).json({ error: 'Estudiante no encontrado.' });

  const { name, email, attendance, grades, topicWork } = request.body;
  const updates = {};
  for (const [field, value] of Object.entries({ name, email })) {
    if (value !== undefined) {
      if (typeof value !== 'string' || !value.trim()) {
        return response.status(400).json({ error: 'Nombre y correo no pueden estar vacíos.' });
      }
      updates[field] = value.trim();
    }
  }
  if (attendance !== undefined) {
    if (!Number.isFinite(Number(attendance)) || Number(attendance) < 0 || Number(attendance) > 100) {
      return response.status(400).json({ error: 'La asistencia debe estar entre 0 y 100.' });
    }
    updates.attendance = Number(attendance);
  }
  if (grades !== undefined) {
    const normalizedGrades = normalizeGrades(grades);
    if (!normalizedGrades) return response.status(400).json({ error: 'Cada nota necesita una etiqueta y un valor entre 0 y 10.' });
    updates.grades = normalizedGrades;
  }
  if (topicWork !== undefined) {
    const normalizedTopicWork = normalizeTopicWork(topicWork);
    if (!normalizedTopicWork) return response.status(400).json({ error: 'Los TPs o comentarios de los temas no son válidos.' });
    updates.topicWork = normalizedTopicWork;
  }
  students[index] = { ...students[index], ...updates };
  students[index].status = calculateStatus(students[index].attendance, students[index].grades || []);
  await saveStudents();
  response.json(students[index]);
}));

app.delete('/api/students/:id', asyncHandler(async (request, response) => {
  const remainingStudents = students.filter((student) => student.id !== request.params.id);
  if (remainingStudents.length === students.length) {
    return response.status(404).json({ error: 'Estudiante no encontrado.' });
  }

  students = remainingStudents;
  await saveStudents();
  response.status(204).end();
}));

app.use('/api', (error, request, response, next) => {
  if (response.headersSent) return next(error);

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return response.status(400).json({ error: 'El cuerpo de la solicitud contiene JSON mal formado.' });
  }
  if (error.type === 'entity.too.large') {
    return response.status(413).json({ error: 'El cuerpo de la solicitud supera el tamaño permitido.' });
  }

  console.error('Error al procesar la solicitud API:', error);
  return response.status(500).json({ error: 'No se pudo completar la solicitud.' });
});

app.use(express.static(buildDirectory));
app.get('*', (_request, response) => {
  response.sendFile(path.join(buildDirectory, 'index.html'));
});

app.listen(port, () => {
  console.log(`API lista en http://localhost:${port}`);
});
