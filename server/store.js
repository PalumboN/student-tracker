import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const GITHUB_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const initialStudents = [
  { id: 's-101', name: 'Lucía Fernández', email: 'lucia.fernandez@alumnos.edu', github: 'luciafernandez', attendance: 96, grades: [{ label: 'TP1', grade: 9 }, { label: 'TP2', grade: 9 }, { label: 'Parcial 1', grade: 9.2 }] },
  { id: 's-102', name: 'Mateo Ruiz', email: 'mateo.ruiz@alumnos.edu', github: 'mateoruiz', attendance: 72, grades: [{ label: 'TP1', grade: 6.1 }] },
  { id: 's-103', name: 'Valentina López', email: 'valentina.lopez@alumnos.edu', github: 'valentinalopez', attendance: 91, grades: [{ label: 'TP1', grade: 8 }, { label: 'Parcial 1', grade: 8.7 }] },
  { id: 's-104', name: 'Nicolás Torres', email: 'nicolas.torres@alumnos.edu', github: 'nicolas-torres', attendance: 84, grades: [{ label: 'TP1', grade: 7.4 }] },
  { id: 's-105', name: 'Camila Sánchez', email: 'camila.sanchez@alumnos.edu', github: 'camilasanchez', attendance: 98, grades: [{ label: 'TP1', grade: 9.6 }] },
  { id: 's-106', name: 'Santiago Díaz', email: 'santiago.diaz@alumnos.edu', github: 'santiagodiaz', attendance: 89, grades: [{ label: 'TP1', grade: 8.1 }] },
  { id: 's-107', name: 'Martina Castro', email: 'martina.castro@alumnos.edu', github: 'martinacastro', attendance: 67, grades: [{ label: 'Parcial 1', grade: 5.8 }] },
  { id: 's-108', name: 'Thiago Romero', email: 'thiago.romero@alumnos.edu', github: 'thiagoromero', attendance: 93, grades: [{ label: 'TP1', grade: 8.9 }] },
];

export class StoreError extends Error {
  constructor(message, status = 400, code = 'INVALID_DATA') {
    super(message);
    this.name = 'StoreError';
    this.status = status;
    this.code = code;
  }
}

export function calculateStatus(attendance, grades = []) {
  const average = grades.length
    ? grades.reduce((sum, item) => sum + Number(item.grade), 0) / grades.length
    : 0;
  return Number(attendance) < 85 || (grades.length > 0 && average < 6)
    ? 'En riesgo'
    : 'Activo';
}

export function normalizeGithub(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  const match = text.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)/i);
  return (match ? match[1] : text).replace(/^@/, '').replace(/\/+$/, '');
}

function normalizeGrades(grades) {
  if (!Array.isArray(grades)) return null;
  const normalized = [];
  for (const item of grades) {
    if (
      !item ||
      typeof item.label !== 'string' ||
      !item.label.trim() ||
      !Number.isFinite(Number(item.grade)) ||
      Number(item.grade) < 0 ||
      Number(item.grade) > 10
    ) {
      return null;
    }
    normalized.push({ label: item.label.trim(), grade: Number(item.grade) });
  }
  return normalized;
}

function parseFields(payload) {
  const source = payload && typeof payload === 'object' ? payload : {};
  const data = {};

  if (source.name !== undefined) {
    if (typeof source.name !== 'string' || !source.name.trim()) {
      throw new StoreError('El nombre completo es obligatorio.');
    }
    data.name = source.name.trim().replace(/\s+/g, ' ');
  }

  if (source.email !== undefined) {
    const email = typeof source.email === 'string' ? source.email.trim().toLowerCase() : '';
    if (!EMAIL_PATTERN.test(email)) {
      throw new StoreError('El correo electrónico no es válido.');
    }
    data.email = email;
  }

  if (source.github !== undefined) {
    const github = normalizeGithub(source.github);
    if (!github) throw new StoreError('La cuenta de GitHub es obligatoria.');
    if (!GITHUB_PATTERN.test(github)) {
      throw new StoreError('La cuenta de GitHub no es válida.');
    }
    data.github = github;
  }

  if (source.attendance !== undefined) {
    const attendance = Number(source.attendance);
    if (!Number.isFinite(attendance) || attendance < 0 || attendance > 100) {
      throw new StoreError('La asistencia debe estar entre 0 y 100.');
    }
    data.attendance = attendance;
  }

  if (source.grades !== undefined) {
    const grades = normalizeGrades(source.grades);
    if (!grades) {
      throw new StoreError('Cada nota necesita una etiqueta y un valor entre 0 y 10.');
    }
    data.grades = grades;
  }

  return data;
}

function parseCreate(payload) {
  const data = parseFields(payload);
  if (data.name === undefined) throw new StoreError('El nombre completo es obligatorio.');
  if (data.email === undefined) throw new StoreError('El correo electrónico es obligatorio.');
  if (data.github === undefined) throw new StoreError('La cuenta de GitHub es obligatoria.');
  return {
    attendance: 100,
    grades: [],
    ...data,
  };
}

function assertUniqueEmail(students, email, ignoreId) {
  const duplicated = students.some(
    (student) => student.id !== ignoreId && student.email.toLowerCase() === email.toLowerCase(),
  );
  if (duplicated) {
    throw new StoreError('Ya existe un estudiante con ese correo electrónico.', 409, 'DUPLICATE_EMAIL');
  }
}

function normalizeStoredStudent(raw = {}) {
  const attendance = Number.isFinite(Number(raw.attendance)) ? Number(raw.attendance) : 0;
  const grades = Array.isArray(raw.grades)
    ? raw.grades
        .filter((item) => item && typeof item.label === 'string' && Number.isFinite(Number(item.grade)))
        .map((item) => ({ label: item.label.trim(), grade: Number(item.grade) }))
    : [];

  return {
    id: String(raw.id),
    name: String(raw.name || '').trim(),
    email: String(raw.email || '').trim().toLowerCase(),
    github: normalizeGithub(raw.github),
    attendance,
    grades,
    status: calculateStatus(attendance, grades),
  };
}

export async function createStudentStore(dataDirectory) {
  const dataFile = path.join(dataDirectory, 'students.json');
  let students = [];
  let queue = Promise.resolve();

  async function persist() {
    await mkdir(dataDirectory, { recursive: true });
    const temporaryFile = `${dataFile}.tmp`;
    await writeFile(temporaryFile, `${JSON.stringify(students, null, 2)}\n`);
    await rename(temporaryFile, dataFile);
  }

  async function seed() {
    const seeded = initialStudents.map(normalizeStoredStudent);
    students = seeded;
    await persist();
    return seeded;
  }

  async function load() {
    await mkdir(dataDirectory, { recursive: true });
    try {
      const stored = JSON.parse(await readFile(dataFile, 'utf8'));
      if (!Array.isArray(stored)) throw new Error('El archivo de datos no contiene una lista.');
      return stored.map(normalizeStoredStudent);
    } catch (error) {
      if (error.code === 'ENOENT') return seed();

      // Un archivo corrupto se conserva como respaldo antes de regenerar los datos.
      try {
        await rename(dataFile, `${dataFile}.corrupt-${Date.now()}.json`);
        console.warn('[store] Archivo de datos inválido: se guardó un respaldo y se regeneró.');
      } catch {
        console.error('[store] No se pudo respaldar el archivo de datos inválido.');
        throw error;
      }
      return seed();
    }
  }

  // Serializa las escrituras para que dos altas simultáneas no se pisen.
  function transact(mutator) {
    const run = queue.then(async () => {
      const result = await mutator();
      await persist();
      return result;
    });
    queue = run.catch(() => {});
    return run;
  }

  students = await load();

  return {
    list() {
      return students;
    },

    create(payload) {
      return transact(async () => {
        const data = parseCreate(payload);
        assertUniqueEmail(students, data.email);
        const student = {
          id: `s-${randomUUID()}`,
          ...data,
          status: calculateStatus(data.attendance, data.grades),
        };
        students = [student, ...students];
        return student;
      });
    },

    update(id, payload) {
      return transact(async () => {
        const index = students.findIndex((student) => student.id === id);
        if (index === -1) {
          throw new StoreError('Estudiante no encontrado.', 404, 'NOT_FOUND');
        }

        const data = parseFields(payload);
        if (data.email !== undefined) assertUniqueEmail(students, data.email, id);

        const updated = { ...students[index], ...data };
        updated.status = calculateStatus(updated.attendance, updated.grades);
        students = students.map((student, position) => (position === index ? updated : student));
        return updated;
      });
    },

    remove(id) {
      return transact(async () => {
        const next = students.filter((student) => student.id !== id);
        if (next.length === students.length) {
          throw new StoreError('Estudiante no encontrado.', 404, 'NOT_FOUND');
        }
        students = next;
      });
    },
  };
}
