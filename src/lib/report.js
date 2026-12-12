import { studentAverage } from './students.js';

/**
 * Ejes de evaluación del agente para Programación Orientada a Objetos (UNQ).
 * Cada eje se corresponde con un `key` del contrato documentado en
 * docs/agent-report-contract.md. Si mañana cambia la materia, solo se
 * reemplaza esta lista y el resto de la UI se adapta.
 */
export const POO_AXES = [
  {
    key: 'abstraccion',
    label: 'Abstracción',
    short: 'Abstracción',
    hint: 'Modela el problema con clases, interfaces y responsabilidades claras.',
  },
  {
    key: 'encapsulamiento',
    label: 'Encapsulamiento',
    short: 'Encapsulamiento',
    hint: 'Oculta el estado interno y expone una interfaz pública coherente.',
  },
  {
    key: 'herencia',
    label: 'Herencia',
    short: 'Herencia',
    hint: 'Usa jerarquías cuando aportan valor y evita duplicación.',
  },
  {
    key: 'polimorfismo',
    label: 'Polimorfismo',
    short: 'Polimorfismo',
    hint: 'Resuelve variaciones de comportamiento sin condicionales rígidos.',
  },
  {
    key: 'diseno',
    label: 'Diseño de clases',
    short: 'Diseño',
    hint: 'Cohesión, bajo acoplamiento y principios SOLID aplicados.',
  },
  {
    key: 'testing',
    label: 'Testing',
    short: 'Testing',
    hint: 'Cobertura de casos relevantes y pruebas automatizadas.',
  },
  {
    key: 'git',
    label: 'Trabajo con Git',
    short: 'Git',
    hint: 'Commits claros, ramas y evolución ordenada del repositorio.',
  },
  {
    key: 'calidad',
    label: 'Calidad de código',
    short: 'Calidad',
    hint: 'Legibilidad, nombres, manejo de errores y buenas prácticas.',
  },
];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round1(value) {
  return Math.round(value * 10) / 10;
}

function hashSeed(text) {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 100000;
  }
  return hash || 1;
}

function pseudoRandom(seed, salt) {
  const value = Math.sin(seed * 9301 + salt * 49297) * 233280;
  return value - Math.floor(value);
}

/**
 * Reporte de ejemplo que se muestra mientras el agente no está conectado.
 * Es determinístico por estudiante: usa notas, asistencia y cuenta de GitHub.
 */
export function buildPlaceholderReport(student) {
  const avg = studentAverage(student);
  const attendance = Number(student?.attendance) || 0;
  const seed = hashSeed(
    `${student?.id || ''}:${student?.github || ''}:${student?.email || ''}:${avg ?? 'sin-nota'}`,
  );
  const base = (avg ?? 6) * 0.72 + (attendance / 100) * 2.2;

  const axes = POO_AXES.map((axis, index) => {
    const jitter = (pseudoRandom(seed, index + 1) - 0.5) * 2.2;
    return {
      ...axis,
      score: round1(clamp(base + jitter, 0, 10)),
      confidence: 0.3,
      evidence: ['Valor de ejemplo: el agente todavía no analizó el repositorio.'],
    };
  });

  return {
    source: 'placeholder',
    status: 'pending',
    generatedAt: null,
    summary:
      'Estimación provisional de comprensión de POO. Se calcula localmente con las notas y la asistencia para mostrar cómo se verá el reporte del agente de código.',
    repository: {
      url: student?.github ? `https://github.com/${student.github}` : '',
      commits: null,
      lastCommitAt: null,
    },
    axes,
  };
}

/**
 * Normaliza el reporte que devuelva el agente y completa los ejes faltantes.
 * Si el agente todavía no respondió, devuelve el reporte de ejemplo.
 */
export function normalizeReport(raw, student) {
  if (!raw || !Array.isArray(raw.axes) || raw.axes.length === 0) {
    return buildPlaceholderReport(student);
  }

  const byKey = new Map();
  raw.axes.forEach((item) => {
    if (item && (item.key || item.label)) {
      byKey.set(String(item.key || item.label).toLowerCase(), item);
    }
  });

  const axes = POO_AXES.map((axis) => {
    const item = byKey.get(axis.key) || byKey.get(axis.label.toLowerCase());
    return {
      ...axis,
      score: round1(clamp(Number(item?.score ?? 0), 0, 10)),
      confidence: clamp(Number(item?.confidence ?? 0), 0, 1),
      evidence: Array.isArray(item?.evidence) ? item.evidence.filter(Boolean) : [],
    };
  });

  return {
    source: raw.source || 'agent',
    status: raw.status || 'ready',
    generatedAt: raw.generatedAt || null,
    summary: raw.summary || '',
    repository: raw.repository || {},
    axes,
  };
}

export function reportAverage(report) {
  if (!report?.axes?.length) return null;
  const total = report.axes.reduce((sum, axis) => sum + Number(axis.score || 0), 0);
  return total / report.axes.length;
}
