import { CONTEXT_KEY, defaultContext } from '../constants.js';

function readText(value, fallback) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

export function normalizeContext(draft = {}) {
  return {
    institution: readText(draft.institution, defaultContext.institution),
    facultyAcronym: readText(draft.facultyAcronym, defaultContext.facultyAcronym).slice(0, 10),
    facultyLetter: readText(draft.facultyLetter, defaultContext.facultyLetter)
      .slice(0, 2)
      .toUpperCase(),
    faculty: readText(draft.faculty, defaultContext.faculty),
    program: readText(draft.program, defaultContext.program),
    subject: readText(draft.subject, defaultContext.subject),
    teacher: readText(draft.teacher, defaultContext.teacher),
  };
}

export function loadContext() {
  try {
    const raw = localStorage.getItem(CONTEXT_KEY);
    if (!raw) return defaultContext;
    return normalizeContext(JSON.parse(raw));
  } catch {
    return defaultContext;
  }
}

export function persistContext(context) {
  try {
    localStorage.setItem(CONTEXT_KEY, JSON.stringify(context));
  } catch {
    // El almacenamiento local puede estar deshabilitado; la app sigue funcionando.
  }
}
