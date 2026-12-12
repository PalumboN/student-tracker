import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Download,
  Plus,
  RefreshCw,
  Settings2,
  TrendingUp,
  X,
} from 'lucide-react';
import { TABS, TAB_HEADINGS } from './constants.js';
import { buildMetrics } from './lib/metrics.js';
import {
  downloadCsv,
  formatDateTime,
  githubHandle,
  initials,
  statusLabel,
  studentAverage,
  todayLabel,
} from './lib/students.js';
import { useAcademicContext } from './hooks/useAcademicContext.js';
import { useStudents } from './hooks/useStudents.js';
import ResumenTab from './components/ResumenTab.jsx';
import SeguimientoTab from './components/SeguimientoTab.jsx';
import EstudiantesTab from './components/EstudiantesTab.jsx';
import AsignaturasTab from './components/AsignaturasTab.jsx';
import StudentModal from './components/StudentModal.jsx';
import ContextModal from './components/ContextModal.jsx';

function App() {
  const { context, saveContext } = useAcademicContext();
  const {
    students,
    loading,
    refreshing,
    saving,
    deletingId,
    error,
    notice,
    lastUpdated,
    load,
    addStudent,
    editStudent,
    removeStudent,
    clearMessages,
    setError,
    setNotice,
  } = useStudents();

  const [tab, setTab] = useState('resumen');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showContext, setShowContext] = useState(false);

  const metrics = useMemo(() => buildMetrics(students), [students]);

  const visibleStudents = useMemo(() => {
    const search = query.trim().toLowerCase();
    return students.filter((student) => {
      const avg = studentAverage(student);
      const matchesFilter =
        filter === 'Todos' ||
        (filter === 'Activos' && student.status === 'Activo') ||
        (filter === 'En riesgo' && student.status === 'En riesgo') ||
        (filter === 'Libres' && Number(student.attendance) < 75) ||
        (filter === 'Sin notas' && (student.grades || []).length === 0);

      if (!matchesFilter) return false;
      if (!search) return true;

      const searchable = [
        student.name,
        student.email,
        student.github,
        avg === null ? '' : avg.toFixed(1),
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(search);
    });
  }, [students, filter, query]);

  function openForm(student = null) {
    clearMessages();
    setEditing(student);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditing(null);
  }

  function clearFilters() {
    setFilter('Todos');
    setQuery('');
  }

  async function handleSave(payload) {
    try {
      if (editing) await editStudent(editing.id, payload);
      else await addStudent(payload);
      closeForm();
    } catch {
      // El hook useStudents ya expone el mensaje de error.
    }
  }

  async function handleDelete(student) {
    if (!student) return;
    const confirmed = window.confirm(
      `¿Eliminar a ${student.name} del seguimiento? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;

    const removed = await removeStudent(student);
    if (removed && editing?.id === student.id) closeForm();
  }

  function exportStudentsCsv() {
    const rows = [
      ['Nombre', 'Correo', 'GitHub', 'Asistencia (%)', 'Promedio', 'Condición', 'Notas'],
      ...students.map((student) => {
        const avg = studentAverage(student);
        const grades = (student.grades || [])
          .map((item) => `${item.label}: ${Number(item.grade)}`)
          .join(' | ');
        return [
          student.name,
          student.email,
          student.github ? `@${githubHandle(student.github)}` : '',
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

  const heading = TAB_HEADINGS[tab];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            <span className="brand-letter">{context.facultyLetter}</span>
          </div>
          <div className="brand-copy">
            <strong>UNQ</strong>
            <span>{context.facultyAcronym} · Seguimiento</span>
          </div>
        </div>

        <div className="context-card">
          <p className="context-eyebrow">CONTEXTO</p>
          <p className="context-institution">{context.institution}</p>
          <p className="context-faculty">
            <span className="context-badge">{context.facultyAcronym}</span>
            {context.faculty}
          </p>
          <p className="context-program">{context.subject}</p>
          <p className="context-program muted">{context.program}</p>
          <button type="button" className="context-edit" onClick={() => setShowContext(true)}>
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
              {id === 'seguimiento' && metrics.atRisk > 0 && (
                <span className="nav-count nav-count-alert">{metrics.atRisk}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="tip-card">
            <span className="tip-icon"><TrendingUp size={16} /></span>
            <p className="tip-title">Vista útil para el docente</p>
            <p>
              El resumen prioriza riesgo académico, regularidad y carga de notas para tomar
              decisiones rápidas.
            </p>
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
            <span className="topbar-pill">{context.subject}</span>
            <span className="topbar-avatar">{initials(context.teacher)}</span>
          </div>
        </header>

        <section className="page-heading">
          <div>
            <p className="eyebrow">SEGUIMIENTO ACADÉMICO</p>
            <h1>
              {tab === 'resumen'
                ? `${heading.title}, ${context.teacher.split(' ')[0] || 'docente'}`
                : heading.title}
            </h1>
            <p className="heading-subtitle">
              {heading.subtitle}{' '}
              <span className="heading-context">· {context.subject}</span>
            </p>
            <p className="last-updated">Última actualización: {formatDateTime(lastUpdated)}</p>
          </div>
          <div className="heading-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => load({ silent: true })}
              disabled={loading || refreshing}
            >
              <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
              {refreshing ? 'Actualizando…' : 'Actualizar'}
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={exportStudentsCsv}
              disabled={loading || students.length === 0}
            >
              <Download size={16} /> Exportar CSV
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setShowContext(true)}
            >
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
          <ResumenTab
            metrics={metrics}
            onOpenStudent={openForm}
            onGoToSeguimiento={() => setTab('seguimiento')}
          />
        )}
        {tab === 'seguimiento' && (
          <SeguimientoTab
            metrics={metrics}
            context={context}
            onOpenStudent={openForm}
          />
        )}
        {tab === 'estudiantes' && (
          <EstudiantesTab
            students={students}
            visibleStudents={visibleStudents}
            loading={loading}
            filter={filter}
            query={query}
            metrics={metrics}
            deletingId={deletingId}
            saving={saving}
            onFilter={setFilter}
            onQuery={setQuery}
            onClearFilters={clearFilters}
            onOpenStudent={openForm}
            onDelete={handleDelete}
          />
        )}
        {tab === 'asignaturas' && <AsignaturasTab metrics={metrics} />}

        <footer className="page-footer">
          <span><span className="online-dot" /> Datos sincronizados con el registro local</span>
          <span>
            {context.facultyAcronym} · {context.subject}
          </span>
        </footer>
      </main>

      {showForm && (
        <StudentModal
          key={editing?.id ?? 'new'}
          student={editing}
          saving={saving}
          onClose={closeForm}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}

      {showContext && (
        <ContextModal
          context={context}
          onClose={() => setShowContext(false)}
          onSave={(draft) => {
            saveContext(draft);
            setShowContext(false);
          }}
        />
      )}
    </div>
  );
}

export default App;
