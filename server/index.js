import express from 'express';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT) || 3001;
const root = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = path.join(root, '..', 'data');
const dataFile = path.join(dataDirectory, 'students.json');
const buildDirectory = path.join(root, '..', 'dist');

const initialStudents = [
  { id: 's-101', name: 'Lucía Fernández', email: 'lucia.fernandez@alumnos.edu', course: 'Matemáticas', attendance: 96, grade: 9.2, status: 'Activo' },
  { id: 's-102', name: 'Mateo Ruiz', email: 'mateo.ruiz@alumnos.edu', course: 'Ciencias', attendance: 72, grade: 6.1, status: 'En riesgo' },
  { id: 's-103', name: 'Valentina López', email: 'valentina.lopez@alumnos.edu', course: 'Historia', attendance: 91, grade: 8.7, status: 'Activo' },
  { id: 's-104', name: 'Nicolás Torres', email: 'nicolas.torres@alumnos.edu', course: 'Matemáticas', attendance: 84, grade: 7.4, status: 'En riesgo' },
  { id: 's-105', name: 'Camila Sánchez', email: 'camila.sanchez@alumnos.edu', course: 'Literatura', attendance: 98, grade: 9.6, status: 'Activo' },
  { id: 's-106', name: 'Santiago Díaz', email: 'santiago.diaz@alumnos.edu', course: 'Ciencias', attendance: 89, grade: 8.1, status: 'Activo' },
  { id: 's-107', name: 'Martina Castro', email: 'martina.castro@alumnos.edu', course: 'Historia', attendance: 67, grade: 5.8, status: 'En riesgo' },
  { id: 's-108', name: 'Thiago Romero', email: 'thiago.romero@alumnos.edu', course: 'Literatura', attendance: 93, grade: 8.9, status: 'Activo' },
];

async function loadStudents() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    return JSON.parse(await readFile(dataFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(dataFile, `${JSON.stringify(initialStudents, null, 2)}\n`);
    return initialStudents;
  }
}

let students = await loadStudents();

async function saveStudents() {
  await writeFile(dataFile, `${JSON.stringify(students, null, 2)}\n`);
}

app.use(express.json());

app.get('/api/students', (_request, response) => {
  response.json(students);
});

app.post('/api/students', async (request, response) => {
  const { name, email, course, attendance = 100, grade = 0 } = request.body;
  if (![name, email, course].every((value) => typeof value === 'string' && value.trim())) {
    return response.status(400).json({ error: 'Nombre, correo y asignatura son obligatorios.' });
  }
  if (!Number.isFinite(Number(attendance)) || Number(attendance) < 0 || Number(attendance) > 100
    || !Number.isFinite(Number(grade)) || Number(grade) < 0 || Number(grade) > 10) {
    return response.status(400).json({ error: 'La asistencia debe estar entre 0 y 100 y la nota entre 0 y 10.' });
  }

  const attendanceValue = Number(attendance);
  const gradeValue = Number(grade);
  const student = {
    id: `s-${Date.now()}`,
    name: name.trim(),
    email: email.trim(),
    course: course.trim(),
    attendance: attendanceValue,
    grade: gradeValue,
    status: attendanceValue < 85 || gradeValue < 6 ? 'En riesgo' : 'Activo',
  };
  students = [student, ...students];
  await saveStudents();
  response.status(201).json(student);
});

app.patch('/api/students/:id', async (request, response) => {
  const index = students.findIndex((student) => student.id === request.params.id);
  if (index === -1) return response.status(404).json({ error: 'Estudiante no encontrado.' });

  const { name, email, course, attendance, grade } = request.body;
  const updates = {};
  for (const [field, value] of Object.entries({ name, email, course })) {
    if (value !== undefined) {
      if (typeof value !== 'string' || !value.trim()) {
        return response.status(400).json({ error: 'Nombre, correo y asignatura no pueden estar vacíos.' });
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
  if (grade !== undefined) {
    if (!Number.isFinite(Number(grade)) || Number(grade) < 0 || Number(grade) > 10) {
      return response.status(400).json({ error: 'La nota debe estar entre 0 y 10.' });
    }
    updates.grade = Number(grade);
  }
  students[index] = { ...students[index], ...updates };
  students[index].status = students[index].attendance < 85 || students[index].grade < 6 ? 'En riesgo' : 'Activo';
  await saveStudents();
  response.json(students[index]);
});

app.delete('/api/students/:id', async (request, response) => {
  const remainingStudents = students.filter((student) => student.id !== request.params.id);
  if (remainingStudents.length === students.length) {
    return response.status(404).json({ error: 'Estudiante no encontrado.' });
  }

  students = remainingStudents;
  await saveStudents();
  response.status(204).end();
});

app.use(express.static(buildDirectory));
app.get('*', (_request, response) => {
  response.sendFile(path.join(buildDirectory, 'index.html'));
});

app.listen(port, () => {
  console.log(`API lista en http://localhost:${port}`);
});