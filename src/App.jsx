import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  GraduationCap,
  LayoutDashboard,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { createStudent, deleteStudent, listStudents, updateStudent } from './services/studentsApi.js';

const TABS = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'asignaturas', label: 'Asignaturas', icon: BookOpen },
  { id: 'estudiantes', label: 'Estudiantes', icon: Users },
  { id: 'seguimiento', label: 'Seguimiento', icon: ClipboardList },
];

const FILTERS = ['Todos', 'Activos', 'En riesgo', 'Libres', 'Sin notas'];
const CONTEXT_KEY = 'unq-tracker-context';

const defaultContext = {
  institution: 'Universidad Nacional de Quilmes',
  faculty: 'Escuela / Unidad académica',
  program: 'Carrera o comisión',
  teacher: 'Docente',
};

function loadContext() {
  try {
    const raw = localStorage.getItem(CONTEXT_KEY);
    if (!raw) return defaultContext;
    return { ...defaultContext, ...JSON.parse(raw) };
  } catch {
    return defaultContext;
  }
}

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function studentAverage(student) {
  const grades = student.grades || [];
  if (!grades.length) return null;
  return grades.reduce((sum, item) => sum + Number(item.grade), 0) / grades.length;
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function formatAverage(value) {
  if (value === null || Number.isNaN(value)) return '—';
  return Number(value).toFixed(1);
}

function isLibre(student) {
  return Number(student.attendance) < 75;
}

function statusLabel(student) {
  if (isLibre(student)) return 'Libre';
  if (student.status === 'En riesgo') return 'En riesgo';
  return 'Al día';
}

function statusTone(student) {
  if (isLibre(student)) return 'danger';
  if (student.status === 'En riesgo') return 'warning';
  return 'success';
}

function attendanceTone(value) {
  if (value < 75) return 'danger';
  if (value < 85) return 'warning';
  return 'success';
}

function todayLabel() {
  return new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

function csvEscape(value) {
  const text = String(value ?? '');
  if (/["\n,;]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function downloadCsv(filename, rows) {
  const content = rows.map((row) => row.map(csvEscape).join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function formatDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' }).format(value);
}

function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [tab, setTab] = useState('resumen');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', attendance: '100', grades: [] });
  const [context, setContext] = useState(loadContext);
  const [showContext, setShowContext] = useState(false);
  const [contextDraft, setContextDraft] = useState(loadContext);

  async function loadStudents({ silent = false } = {}) {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const data = await listStudents();
      setStudents(Array.isArray(data) ? data : []);
      setLastUpdated(new Date());
    } catch (cause) {
      setError(cause.message || 'No se pudieron cargar los estudiantes.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  useEffect(() => {
    localStorage.setItem(CONTEXT_KEY, JSON.stringify(context));
  }, [context]);

  const metrics = useMemo(() => {
    const total = students.length;
    const averages = students.map(studentAverage).filter((value) => value !== null);
    const attendanceAvg = Math.round(average(students.map((s) => Number(s.attendance) || 0)));
    const gradeAvg = average(averages);
    const atRisk = students.filter((s) => s.status === 'En riesgo').length;
    const libres = students.filter(isLibre).length;
    const approved = students.filter((s) => {
      const avg = studentAverage(s);
      return avg !== null && avg >= 6;
    }).length;
    const regular = students.filter((s) => Number(s.attendance) >= 75).length;
    const noGrades = students.filter((s) => (s.grades || []).length === 0).length;
    const withGrades = total - noGrades;
    const approvalRate = withGrades ? Math.round((approved / withGrades) * 100) : 0;
    const regularRate = total ? Math.round((regular / total) * 100) : 0;

    const gradeBands = [
      { label: '0 - 3.9', count: 0, tone: 'danger' },
      { label: '4 - 5.9', count: 0, tone: 'warning' },
      { label: '6 - 7.9', count: 0, tone: 'info' },
      { label: '8 - 10', count: 0, tone: 'success' },
    ];
    averages.forEach((value) => {
      if (value < 4) gradeBands[0].count += 1;
      else if (value < 6) gradeBands[1].count += 1;
      else if (value < 8) gradeBands[2].count += 1;
      else gradeBands[3].count += 1;
    });

    const attendanceBands = [
      { label: 'Menos de 75%', count: students.filter((s) => Number(s.attendance) < 75).length, tone: 'danger' },
      { label: '75% a 84%', count: students.filter((s) => Number(s.attendance) >= 75 && Number(s.attendance) < 85).length, tone: 'warning' },
      { label: '85% a 100%', count: students.filter((s) => Number(s.attendance) >= 85).length, tone: 'success' },
    ];

    const gradeMap = new Map();
    students.forEach((student) => {
      (student.grades || []).forEach((item) => {
        const key = String(item.label || '').trim();
        if (!key) return;
        const entry = gradeMap.get(key) || { label: key, values: [], passing: 0 };
        const value = Number(item.grade);
        if (Number.isFinite(value)) {
          entry.values.push(value);
          if (value >= 6) entry.passing += 1;
        }
        gradeMap.set(key, entry);
      });
    });
    const evaluations = Array.from(gradeMap.values())
      .map((entry) => {
        const count = entry.values.length;
        const passing = entry.passing;
        const failing = Math.max(0, count - passing);
        const missing = Math.max(0, total - count);
        return {
          label: entry.label,
          count,
          average: count ? average(entry.values) : null,
          passing,
          failing,
          missing,
        };
      })
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));

    const priority = students
      .map((student) => {
        const avg = studentAverage(student);
        const reasons = [];
        if (isLibre(student)) reasons.push('Asistencia bajo 75%');
        else if (Number(student.attendance) < 85) reasons.push('Asistencia baja');
        if (avg !== null && avg < 6) reasons.push('Promedio debajo de 6');
        if ((student.grades || []).length === 0) reasons.push('Sin notas cargadas');
        if (student.status === 'En riesgo' && reasons.length === 0) reasons.push('Marcado en riesgo');
        const score = (isLibre(student) ? 100 : 0) + (Number(student.attendance) < 85 ? 20 : 0) + (avg !== null && avg < 6 ? 30 : 0) + ((student.grades || []).length === 0 ? 10 : 0);
        return { student, avg, reasons, score };
      })
      .filter((item) => item.reasons.length > 0)
      .sort((a, b) => b.score - a.score || (a.avg ?? 99) - (b.avg ?? 99))
      .slice(0, 6);

    return {
      total,
      attendanceAvg,
      gradeAvg,
      atRisk,
      libres,
      approved,
      regular,
      noGrades,
      withGrades,
      approvalRate,
      regularRate,
      gradeBands,
      attendanceBands,
      evaluations,
      priority,
    };
  }, [students]);

  const visibleStudents = useMemo(() => {
    return students.filter((student) => {
      const avg = studentAverage(student);
      const matchesFilter =
        filter === 'Todos' ||
        (filter === 'Activos' && student.status === 'Activo') ||
        (filter === 'En riesgo' && student.status === 'En riesgo') ||
        (filter === 'Libres' && isLibre(student)) ||
        (filter === 'Sin notas' && (student.grades || []).length === 0);
      const searchText = `${student.name} ${student.email} ${avg ?? ''}`.toLowerCase();
      return matchesFilter && searchText.includes(query.toLowerCase());
    });
  }, [students, filter, query]);

  function openForm(student = null) {
    setError('');
    setNotice('');
    setEditing(student);
    setForm(
      student
        ? {
            name: student.name,
            email: student.email,
            attendance: String(student.attendance),
            grades: (student.grades || []).map((item) => ({ label: item.label, grade: String(item.grade) })),
          }
        : { name: '', email: '', attendance: '100', grades: [] },
    );
    setShowForm(true);
  }

  function exportStudentsCsv() {
    const rows = [
      ['Nombre', 'Correo', 'Asistencia (%)', 'Promedio', 'Condición', 'Notas'],
      ...students.map((student) => {
        const avg = studentAverage(student);
        const grades = (student.grades || [])
          .map((item) => `${item.label}: ${Number(item.grade)}`)
          .join(' | ');
        return [
          student.name,
          student.email,
          student.attendance,
          avg === null ? '' : Number(avg).toFixed(1),
          statusLabel(student),
          grades,
        ];
      }),
    ];

    downloadCsv(`estudiantes-unq-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    setNotice('Archivo CSV exportado. Podés abrirlo en Excel o Google Sheets.');
  }

  async function saveStudent(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSaving(true);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      attendance: form.attendance,
      grades: form.grades.map((item) => ({ label: item.label.trim(), grade: item.grade })),
    };

    try {
      if (editing) {
        const updated = await updateStudent(editing.id, payload);
        setStudents((current) => current.map((student) => (student.id === updated.id ? updated : student)));
        setNotice(`Cambios guardados para ${updated.name}.`);
      } else {
        const created = await createStudent(payload);
        setStudents((current) => [created, ...current]);
        setNotice(`${created.name} fue agregado al seguimiento.`);
      }
      setShowForm(false);
      setEditing(null);
      setLastUpdated(new Date());
    } catch (cause) {
      setError(cause.message || 'No se pudo guardar el estudiante.');
    } finally {
      setSaving(false);
    }
  }

  async function removeStudent(student) {
    if (!student) return;
    if (!window.confirm(`¿Eliminar a ${student.name} del seguimiento? Esta acción no se puede deshacer.`)) return;

    setError('');
    setNotice('');
    setDeletingId(student.id);
    try {
      await deleteStudent(student.id);
      setStudents((current) => current.filter((entry) => entry.id !== student.id));
      setNotice(`${student.name} fue eliminado del seguimiento.`);
      setLastUpdated(new Date());
      if (editing?.id === student.id) {
        setShowForm(false);
        setEditing(null);
      }
    } catch (cause) {
      setError(cause.message || 'No se pudo eliminar el estudiante.');
    } finally {
      setDeletingId('');
    }
  }

  function openContext() {
    setContextDraft(context);
    setShowContext(true);
  }

  function saveContext(event) {
    event.preventDefault();
    setContext({
      institution: contextDraft.institution.trim() || defaultContext.institution,
      faculty: contextDraft.faculty.trim() || defaultContext.faculty,
      program: contextDraft.program.trim() || defaultContext.program,
      teacher: contextDraft.teacher.trim() || defaultContext.teacher,
    });
    setShowContext(false);
  }

  const maxBand = Math.max(1, ...metrics.gradeBands.map((band) => band.count), ...metrics.attendanceBands.map((band) => band.count));

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            <span className="brand-q">Q</span>
          </div>
          <div className="brand-copy">
            <strong>UNQ</strong>
            <span>Seguimiento académico</span>
          </div>
        </div>

        <div className="context-card">
          <p className="context-eyebrow">CONTEXTO</p>
          <p className="context-institution">{context.institution}</p>
          <p className="context-faculty">{context.faculty}</p>
          <p className="context-program">{context.program}</p>
          <button type="button" className="context-edit" onClick={openContext}>
            <Settings2 size={14} /> Configurar espacio
          </button>
        </div>

        <p className="nav-label">NAVEGACIÓN</p>
        <nav className="main-nav" aria-label="Secciones">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'nav-link active' : 'nav-link'}
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === 'estudiantes' && <span className="nav-count">{students.length}</span>}
              {id === 'seguimiento' && metrics.atRisk > 0 && <span className="nav-count nav-count-alert">{metrics.atRisk}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="tip-card">
            <span className="tip-icon"><TrendingUp size={16} /></span>
            <p className="tip-title">Vista útil para el docente</p>
            <p>El resumen prioriza riesgo académico, regularidad y carga de notas para tomar decisiones rápidas.</p>
            <button type="button" className="tip-link" onClick={() => setTab('seguimiento')}>
              Ir a seguimiento <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="teacher-profile">
            <span className="teacher-avatar">{initials(context.teacher)}</span>
            <span className="teacher-copy">
              <strong>{context.teacher}</strong>
              <small>Espacio docente</small>
            </span>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>{context.institution}</span>
            <span className="crumb-slash">/</span>
            <strong>{TABS.find((item) => item.id === tab)?.label}</strong>
          </div>
          <div className="topbar-actions">
            <span className="today-label"><CalendarDays size={14} /> {todayLabel()}</span>
            <span className="topbar-pill">{context.program}</span>
            <span className="topbar-avatar">{initials(context.teacher)}</span>
          </div>
        </header>

        <section className="page-heading">
          <div>
            <p className="eyebrow">SEGUIMIENTO ACADÉMICO</p>
            <h1>
              {tab === 'resumen' && `Panel general, ${context.teacher.split(' ')[0] || 'docente'}`}
              {tab === 'asignaturas' && 'Asignaturas y evaluaciones'}
              {tab === 'estudiantes' && 'Gestión de estudiantes'}
              {tab === 'seguimiento' && 'Seguimiento y alertas'}
            </h1>
            <p className="heading-subtitle">
              {tab === 'resumen' && `Vista general de ${context.faculty} · ${context.program}.`}
              {tab === 'asignaturas' && 'Resumen por evaluación/nota cargada para detectar dónde hay más dificultad.'}
              {tab === 'estudiantes' && 'Altas, edición, búsqueda y estado académico de cada estudiante.'}
              {tab === 'seguimiento' && 'Prioriza intervenciones docentes con foco en asistencia, promedio y carga de notas.'}
            </p>
            <p className="last-updated">Última actualización: {formatDateTime(lastUpdated)}</p>
          </div>
          <div className="heading-actions">
            <button type="button" className="secondary-button" onClick={() => loadStudents({ silent: true })} disabled={loading || refreshing}>
              <RefreshCw size={16} className={refreshing ? 'spin' : ''} /> {refreshing ? 'Actualizando…' : 'Actualizar'}
            </button>
            <button type="button" className="secondary-button" onClick={exportStudentsCsv} disabled={loading || students.length === 0}>
              <Download size={16} /> Exportar CSV
            </button>
            <button type="button" className="secondary-button" onClick={openContext}>
              <Settings2 size={16} /> Configurar
            </button>
            <button type="button" className="primary-button" onClick={() => openForm()}>
              <Plus size={17} strokeWidth={2.4} /> Añadir estudiante
            </button>
          </div>
        </section>

        {error && (
          <div className="error-banner" role="alert">
            <AlertCircle size={17} />
            <span>{error}</span>
            <button type="button" aria-label="Cerrar aviso" onClick={() => setError('')}>
              <X size={15} />
            </button>
          </div>
        )}

        {notice && !error && (
          <div className="notice-banner" role="status" aria-live="polite">
            <CheckCircle2 size={17} />
            <span>{notice}</span>
            <button type="button" aria-label="Cerrar mensaje" onClick={() => setNotice('')}>
              <X size={15} />
            </button>
          </div>
        )}

        {tab === 'resumen' && (
          <>
            <section className="stats-grid" aria-label="Indicadores principales">
              <article className="stat-card">
                <div className="stat-top"><span>Total estudiantes</span><span className="stat-icon burgundy"><Users size={17} /></span></div>
                <div className="stat-value">{metrics.total}<span className="stat-unit">en seguimiento</span></div>
              </article>
              <article className="stat-card">
                <div className="stat-top"><span>Asistencia media</span><span className="stat-icon green"><CheckCircle2 size={17} /></span></div>
                <div className="stat-value">{metrics.attendanceAvg}<span className="stat-unit">%</span></div>
                <div className="mini-progress"><span style={{ width: `${Math.min(metrics.attendanceAvg, 100)}%` }} /></div>
              </article>
              <article className="stat-card">
                <div className="stat-top"><span>Promedio general</span><span className="stat-icon blue"><GraduationCap size={17} /></span></div>
                <div className="stat-value">{formatAverage(metrics.gradeAvg)}<span className="stat-unit">/ 10</span></div>
              </article>
              <article className="stat-card">
                <div className="stat-top"><span>Necesitan atención</span><span className="stat-icon amber"><AlertCircle size={17} /></span></div>
                <div className="stat-value">{metrics.atRisk}<span className="stat-unit">estudiantes</span></div>
              </article>
            </section>

            <section className="stats-grid stats-grid-secondary" aria-label="Indicadores secundarios">
              <article className="metric-mini">
                <span className="metric-mini-label">Aprobados</span>
                <strong className="metric-mini-value">{metrics.approved}</strong>
              </article>
              <article className="metric-mini">
                <span className="metric-mini-label">Regulares</span>
                <strong className="metric-mini-value">{metrics.regular}</strong>
              </article>
              <article className="metric-mini">
                <span className="metric-mini-label">Libres</span>
                <strong className="metric-mini-value">{metrics.libres}</strong>
              </article>
              <article className="metric-mini">
                <span className="metric-mini-label">Sin calificaciones</span>
                <strong className="metric-mini-value">{metrics.noGrades}</strong>
              </article>
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="section-heading">
                  <div>
                    <h2>Distribución académica</h2>
                    <p>Cómo se reparte el grupo según promedio y asistencia.</p>
                  </div>
                </div>
                <div className="distribution-grid">
                  <div className="distribution-card">
                    <div className="distribution-title">
                      <span>Promedios</span>
                      <span className="distribution-meta">{metrics.withGrades} estudiantes con nota</span>
                    </div>
                    <div className="bar-list">
                      {metrics.gradeBands.map((band) => (
                        <div className="bar-row" key={band.label}>
                          <span className="bar-label">{band.label}</span>
                          <div className="bar-track"><span className={`bar-fill tone-${band.tone}`} style={{ width: `${(band.count / maxBand) * 100}%` }} /></div>
                          <span className="bar-count">{band.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="distribution-card">
                    <div className="distribution-title">
                      <span>Asistencia</span>
                      <span className="distribution-meta">{metrics.total} estudiantes</span>
                    </div>
                    <div className="bar-list">
                      {metrics.attendanceBands.map((band) => (
                        <div className="bar-row" key={band.label}>
                          <span className="bar-label">{band.label}</span>
                          <div className="bar-track"><span className={`bar-fill tone-${band.tone}`} style={{ width: `${(band.count / maxBand) * 100}%` }} /></div>
                          <span className="bar-count">{band.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="section-heading section-heading-compact">
                  <div>
                    <h2>Rendimiento por evaluación</h2>
                    <p>Se genera automáticamente a partir de las notas cargadas.</p>
                  </div>
                </div>
                <div className="evaluation-grid">
                  {metrics.evaluations.length === 0 && <p className="empty-state">Todavía no hay evaluaciones cargadas.</p>}
                  {metrics.evaluations.map((item) => (
                    <article className="evaluation-card" key={item.label}>
                      <div className="evaluation-top">
                        <strong>{item.label}</strong>
                        <span className={`pill tone-${item.average >= 6 ? 'success' : 'warning'}`}>Prom. {formatAverage(item.average)}</span>
                      </div>
                      <div className="evaluation-meta">
                        <span>{item.count} evaluados</span>
                        <span>{item.missing} pendientes</span>
                      </div>
                      <div className="evaluation-bar">
                        <span className="ok" style={{ width: `${metrics.total ? (item.passing / metrics.total) * 100 : 0}%` }} />
                        <span className="bad" style={{ width: `${metrics.total ? (item.failing / metrics.total) * 100 : 0}%` }} />
                      </div>
                      <div className="evaluation-legend">
                        <span><i className="dot ok" /> {item.passing} aprobados</span>
                        <span><i className="dot bad" /> {item.failing} desaprobados</span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <aside className="panel">
                <div className="section-heading">
                  <div>
                    <h2>Prioridad de seguimiento</h2>
                    <p>Estudiantes que conviene revisar primero.</p>
                  </div>
                </div>
                <div className="priority-list">
                  {metrics.priority.length === 0 && <p className="empty-state">No hay alertas por ahora.</p>}
                  {metrics.priority.map(({ student, avg, reasons }) => (
                    <button type="button" className="priority-item" key={student.id} onClick={() => openForm(student)}>
                      <span className="priority-avatar">{initials(student.name)}</span>
                      <span className="priority-copy">
                        <strong>{student.name}</strong>
                        <small>{reasons.join(' · ')}</small>
                      </span>
                      <span className="priority-meta">
                        <span className={`pill tone-${statusTone(student)}`}>{statusLabel(student)}</span>
                        <small>{avg === null ? 'Sin promedio' : `Prom. ${formatAverage(avg)}`}</small>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="panel-note">
                  <p className="panel-note-title">Criterio sugerido</p>
                  <p>Priorizar estudiantes con asistencia menor a 75%, promedio menor a 6 o sin calificaciones cargadas.</p>
                </div>
              </aside>
            </section>
          </>
        )}
        {tab === 'asignaturas' && (
          <section className="panel">
            <div className="section-heading">
              <div>
                <h2>Evaluaciones y asignaturas</h2>
                <p>Vista basada en las notas cargadas (TP, parcial, recuperatorio, etc.). Se adapta a cualquier cátedra.</p>
              </div>
              <div className="heading-inline-meta">
                <span className="meta-chip">{metrics.evaluations.length} evaluaciones</span>
                <span className="meta-chip">{metrics.total} estudiantes</span>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Evaluación</th>
                    <th>Evaluados</th>
                    <th>Pendientes</th>
                    <th>Promedio</th>
                    <th>Aprobados</th>
                    <th>Desaprobados</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.evaluations.length === 0 && (
                    <tr><td colSpan="7" className="table-message">No hay evaluaciones cargadas. Podés agregarlas desde la ficha de cada estudiante.</td></tr>
                  )}
                  {metrics.evaluations.map((item) => {
                    const rate = item.count ? Math.round((item.passing / item.count) * 100) : 0;
                    return (
                      <tr key={item.label}>
                        <td>
                          <div className="name-cell">
                            <span className="name-cell-icon"><BookOpen size={15} /></span>
                            <span className="name-cell-copy"><strong>{item.label}</strong><small>Registro de calificaciones</small></span>
                          </div>
                        </td>
                        <td>{item.count}</td>
                        <td>{item.missing}</td>
                        <td><strong>{formatAverage(item.average)}</strong> <span className="muted">/ 10</span></td>
                        <td>{item.passing}</td>
                        <td>{item.failing}</td>
                        <td>
                          <span className={`pill tone-${rate >= 70 ? 'success' : rate >= 50 ? 'warning' : 'danger'}`}>
                            {rate}% aprobación
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {metrics.evaluations.length > 0 && (
              <div className="subject-cards">
                {metrics.evaluations.map((item) => (
                  <article className="subject-card" key={`card-${item.label}`}>
                    <div className="subject-card-top">
                      <div>
                        <p className="subject-card-label">Evaluación</p>
                        <h3>{item.label}</h3>
                      </div>
                      <span className="subject-score">{formatAverage(item.average)}</span>
                    </div>
                    <div className="subject-stats">
                      <div><span>Evaluados</span><strong>{item.count}</strong></div>
                      <div><span>Aprobados</span><strong>{item.passing}</strong></div>
                      <div><span>Pendientes</span><strong>{item.missing}</strong></div>
                    </div>
                    <div className="mini-progress"><span style={{ width: `${item.count ? (item.passing / item.count) * 100 : 0}%` }} /></div>
                    <p className="subject-foot">Tasa de aprobación sobre evaluados: {item.count ? Math.round((item.passing / item.count) * 100) : 0}%</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
        {tab === 'estudiantes' && (
          <section className="panel">
            <div className="section-heading">
              <div>
                <h2>Estudiantes</h2>
                <p>Gestión del listado completo. Hacé click en una fila para editar.</p>
              </div>
              <button type="button" className="text-button" onClick={() => { setFilter('Todos'); setQuery(''); }}>
                Limpiar filtros <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="toolbar">
              <div className="filter-tabs" role="tablist" aria-label="Filtros de estudiantes">
                {FILTERS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={filter === item}
                    className={filter === item ? 'filter-tab selected' : 'filter-tab'}
                    onClick={() => setFilter(item)}
                  >
                    {item}
                    {item === 'En riesgo' && <span className="filter-count">{metrics.atRisk}</span>}
                    {item === 'Libres' && <span className="filter-count">{metrics.libres}</span>}
                  </button>
                ))}
              </div>
              <div className="toolbar-tools">
                <label className="search-box">
                  <Search size={16} />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Buscar por nombre o correo"
                    aria-label="Buscar estudiante"
                  />
                </label>
                <div className="toolbar-hint"><SlidersHorizontal size={15} /> {visibleStudents.length} visibles</div>
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Estudiante</th>
                    <th>Asistencia</th>
                    <th>Promedio</th>
                    <th>Notas</th>
                    <th>Condición</th>
                    <th className="actions-col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && <tr><td className="table-message" colSpan="6">Cargando estudiantes…</td></tr>}
                  {!loading && visibleStudents.map((student) => {
                    const avg = studentAverage(student);
                    return (
                      <tr
                        key={student.id}
                        className="clickable-row"
                        onClick={() => openForm(student)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openForm(student);
                          }
                        }}
                        tabIndex={0}
                      >
                        <td>
                          <div className="student-cell">
                            <span className="student-avatar">{initials(student.name)}</span>
                            <span className="student-info">
                              <strong>{student.name}</strong>
                              <small>{student.email}</small>
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="attendance-cell">
                            <span className={`pill tone-${attendanceTone(student.attendance)}`}>{student.attendance}%</span>
                            <div className="mini-progress mini-progress-inline"><span style={{ width: `${student.attendance}%` }} /></div>
                          </div>
                        </td>
                        <td><strong>{formatAverage(avg)}</strong> <span className="muted">/ 10</span></td>
                        <td>
                          <div className="grade-list">
                            {(student.grades || []).length ? (
                              (student.grades || []).map((item, index) => (
                                <span className={`grade-chip ${Number(item.grade) >= 6 ? 'ok' : 'bad'}`} key={`${student.id}-${item.label}-${index}`}>
                                  <b>{item.label}</b> {Number(item.grade).toFixed(Number(item.grade) % 1 ? 1 : 0)}
                                </span>
                              ))
                            ) : (
                              <span className="grade-chip empty">Sin notas</span>
                            )}
                          </div>
                        </td>
                        <td><span className={`pill tone-${statusTone(student)}`}>{statusLabel(student)}</span></td>
                                                  <td className="actions-col">
                            <div className="row-actions">
                              <button
                                type="button"
                                className="icon-action"
                                aria-label={`Editar ${student.name}`}
                                onClick={(event) => { event.stopPropagation(); openForm(student); }}
                                disabled={deletingId === student.id || saving}
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="icon-action danger"
                                aria-label={`Eliminar ${student.name}`}
                                onClick={(event) => { event.stopPropagation(); removeStudent(student); }}
                                disabled={deletingId === student.id || saving}
                                title="Eliminar estudiante"
                              >
                                {deletingId === student.id ? <RefreshCw size={15} className="spin" /> : <Trash2 size={15} />}
                              </button>
                            </div>
                          </td>
                      </tr>
                    );
                  })}
                  {!loading && visibleStudents.length === 0 && (
                    <tr><td className="table-message" colSpan="6">No hay estudiantes que coincidan con la búsqueda o el filtro.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Mostrando <strong>{visibleStudents.length}</strong> de <strong>{students.length}</strong> estudiantes</span>
              <span className="muted">Criterio de riesgo base: asistencia &lt; 85% o promedio &lt; 6</span>
            </div>
          </section>
        )}
        {tab === 'seguimiento' && (
          <section className="content-grid">
            <div className="panel">
              <div className="section-heading">
                <div>
                  <h2>Cola de seguimiento</h2>
                  <p>Casos que requieren intervención o carga de información.</p>
                </div>
              </div>
              <div className="followup-list">
                {metrics.priority.length === 0 && <p className="empty-state">No hay casos pendientes de seguimiento.</p>}
                {metrics.priority.map(({ student, avg, reasons }) => (
                  <article className="followup-card" key={student.id}>
                    <div className="followup-main">
                      <span className="student-avatar">{initials(student.name)}</span>
                      <div className="followup-copy">
                        <div className="followup-title-row">
                          <strong>{student.name}</strong>
                          <span className={`pill tone-${statusTone(student)}`}>{statusLabel(student)}</span>
                        </div>
                        <p className="followup-reason">{reasons.join(' · ')}</p>
                        <div className="followup-meta">
                          <span>Asistencia: <b>{student.attendance}%</b></span>
                          <span>Promedio: <b>{formatAverage(avg)}</b></span>
                          <span>Notas: <b>{(student.grades || []).length}</b></span>
                        </div>
                      </div>
                    </div>
                    <div className="followup-actions">
                      <button type="button" className="secondary-button small" onClick={() => openForm(student)}>
                        <Pencil size={14} /> Abrir ficha
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <aside className="panel">
              <div className="section-heading">
                <div>
                  <h2>Resumen de acción</h2>
                  <p>Indicadores para planificar la semana.</p>
                </div>
              </div>
              <div className="action-summary">
                <div className="action-row"><span className="action-dot danger" /> <span>En riesgo / libres</span> <strong>{metrics.atRisk}</strong></div>
                <div className="action-row"><span className="action-dot warning" /> <span>Asistencia entre 75% y 84%</span> <strong>{metrics.attendanceBands[1].count}</strong></div>
                <div className="action-row"><span className="action-dot info" /> <span>Sin calificaciones cargadas</span> <strong>{metrics.noGrades}</strong></div>
                <div className="action-row"><span className="action-dot success" /> <span>Al día (sin alertas)</span> <strong>{Math.max(0, metrics.total - metrics.priority.length)}</strong></div>
              </div>
              <div className="panel-note">
                <p className="panel-note-title">Sugerencias rápidas</p>
                <ul className="note-list">
                  <li>Contactar primero a estudiantes con asistencia &lt; 75% (condición libre).</li>
                  <li>Revisar recuperatorios en evaluaciones con baja aprobación.</li>
                  <li>Completar notas faltantes para mejorar el diagnóstico del curso.</li>
                </ul>
              </div>
              <div className="panel-note soft">
                <p className="panel-note-title">Contexto actual</p>
                <p><strong>{context.faculty}</strong></p>
                <p className="muted">{context.program}</p>
                <p className="muted">{context.teacher}</p>
              </div>
            </aside>
          </section>
        )}

        <footer className="page-footer">
          <span><span className="online-dot" /> Datos sincronizados con el registro local</span>
          <span>UNQ · Seguimiento académico</span>
        </footer>
      </main>
      {showForm && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setShowForm(false)}>
          <section className="student-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">FICHA DE ESTUDIANTE</p>
                <h2 id="modal-title">{editing ? 'Editar estudiante' : 'Nuevo estudiante'}</h2>
                <p className="modal-subtitle">Registrá datos de contacto, asistencia y calificaciones.</p>
              </div>
              <button type="button" className="icon-button" aria-label="Cerrar" onClick={() => setShowForm(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveStudent} className="modal-form">
              <div className="form-grid">
                <label>Nombre completo
                  <input required autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Ana García" />
                </label>
                <label>Correo electrónico
                  <input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="ana@estudiantes.unq.edu.ar" />
                </label>
              </div>
              <label>Asistencia (%)
                <input required type="number" min="0" max="100" value={form.attendance} onChange={(event) => setForm({ ...form, attendance: event.target.value })} />
              </label>

              <div className="grades-editor">
                <div className="grades-editor-heading">
                  <span>Notas / evaluaciones</span>
                  <button type="button" onClick={() => setForm((current) => ({ ...current, grades: [...current.grades, { label: '', grade: '' }] }))}>
                    <Plus size={14} /> Agregar nota
                  </button>
                </div>
                {form.grades.map((item, index) => (
                  <div className="grade-editor-row" key={index}>
                    <input
                      required
                      aria-label={`Etiqueta de nota ${index + 1}`}
                      value={item.label}
                      onChange={(event) => setForm((current) => ({ ...current, grades: current.grades.map((entry, entryIndex) => (entryIndex === index ? { ...entry, label: event.target.value } : entry)) }))}
                      placeholder="Ej. TP1, Parcial, Recuperatorio"
                    />
                    <input
                      required
                      aria-label={`Valor de nota ${index + 1}`}
                      type="number"
                      min="0"
                      max="10"
                      step="0.1"
                      value={item.grade}
                      onChange={(event) => setForm((current) => ({ ...current, grades: current.grades.map((entry, entryIndex) => (entryIndex === index ? { ...entry, grade: event.target.value } : entry)) }))}
                      placeholder="Nota"
                    />
                    <button
                      type="button"
                      className="remove-grade"
                      aria-label={`Eliminar nota ${index + 1}`}
                      onClick={() => setForm((current) => ({ ...current, grades: current.grades.filter((_, entryIndex) => entryIndex !== index) }))}
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
                {form.grades.length === 0 && <p className="grades-empty">Sin notas cargadas. Podés agregar TPs, parciales o recuperatorios.</p>}
              </div>

              <div className="modal-actions">
                {editing && (
                  <button type="button" className="danger-button" onClick={() => { removeStudent(editing); setShowForm(false); }}>
                    <Trash2 size={15} /> Eliminar
                  </button>
                )}
                <div className="modal-actions-right">
                  <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancelar</button>
                  <button type="submit" className="primary-button">{editing ? 'Guardar cambios' : 'Añadir estudiante'}</button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}

      {showContext && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setShowContext(false)}>
          <section className="student-modal context-modal" role="dialog" aria-modal="true" aria-labelledby="context-title">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">CONFIGURACIÓN</p>
                <h2 id="context-title">Contexto académico</h2>
                <p className="modal-subtitle">Adaptá el espacio a tu facultad, carrera o comisión.</p>
              </div>
              <button type="button" className="icon-button" aria-label="Cerrar" onClick={() => setShowContext(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveContext} className="modal-form">
              <label>Institución
                <input value={contextDraft.institution} onChange={(event) => setContextDraft({ ...contextDraft, institution: event.target.value })} placeholder="Universidad Nacional de Quilmes" />
              </label>
              <label>Facultad / Escuela / Unidad
                <input value={contextDraft.faculty} onChange={(event) => setContextDraft({ ...contextDraft, faculty: event.target.value })} placeholder="Ej. Escuela Universitaria de Artes" />
              </label>
              <label>Carrera / Comisión / Materia
                <input value={contextDraft.program} onChange={(event) => setContextDraft({ ...contextDraft, program: event.target.value })} placeholder="Ej. Licenciatura en ... - Comisión 1" />
              </label>
              <label>Nombre docente
                <input value={contextDraft.teacher} onChange={(event) => setContextDraft({ ...contextDraft, teacher: event.target.value })} placeholder="Ej. María Pérez" />
              </label>
              <div className="modal-actions">
                <div />
                <div className="modal-actions-right">
                  <button type="button" className="secondary-button" onClick={() => setShowContext(false)}>Cancelar</button>
                  <button type="submit" className="primary-button">Guardar contexto</button>
                </div>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
