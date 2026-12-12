import { BookOpen, ClipboardList, LayoutDashboard, Users } from 'lucide-react';

export const TABS = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'seguimiento', label: 'Seguimiento', icon: ClipboardList },
  { id: 'estudiantes', label: 'Estudiantes', icon: Users },
  { id: 'asignaturas', label: 'Asignaturas', icon: BookOpen },
];

export const FILTERS = ['Todos', 'Activos', 'En riesgo', 'Libres', 'Sin notas'];

export const CONTEXT_KEY = 'unq-tracker-context';

export const defaultContext = {
  institution: 'Universidad Nacional de Quilmes',
  facultyAcronym: 'DCyT',
  facultyLetter: 'C',
  faculty: 'Departamento de Ciencia y Tecnología',
  program: 'Licenciatura en Informática',
  subject: 'Programación Orientada a Objetos',
  teacher: 'Docente',
};

export const TAB_HEADINGS = {
  resumen: {
    title: 'Panel general',
    subtitle: 'Rendimiento por evaluación, prioridades y distribución del grupo.',
  },
  seguimiento: {
    title: 'Seguimiento y alertas',
    subtitle: 'Priorizá intervenciones con foco en asistencia, promedio y carga de notas.',
  },
  estudiantes: {
    title: 'Gestión de estudiantes',
    subtitle: 'Altas, edición, cuentas de GitHub y estado académico de cada estudiante.',
  },
  asignaturas: {
    title: 'Asignaturas y evaluaciones',
    subtitle: 'Resumen por evaluación para detectar dónde hay más dificultad.',
  },
};
