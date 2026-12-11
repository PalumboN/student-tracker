import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, ArrowUpRight, Bell, BookOpen, Check, ChevronDown,
  ClipboardList, GraduationCap, LayoutDashboard, MoreHorizontal, Plus,
  Sparkles, Users, X,
} from 'lucide-react';
import { createStudent, deleteStudent, getStudents, updateStudent } from './api/students.js';
import StudentForm from './components/StudentForm.jsx';
import StudentRoster from './components/StudentRoster.jsx';
import { calculateStudentStats, filterStudents } from './utils/studentStats.js';

function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [removingStudentId, setRemovingStudentId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', attendance: '100', grades: [] });

  useEffect(() => {
    // Promise -> Programación asyncrónica
    getStudents()
      .then(setStudents)
      .catch((cause) => setError(cause.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleStudents = useMemo(() => filterStudents(students, filter, query), [students, filter, query]);

  const { averageAttendance, atRisk, averageGrade } = calculateStudentStats(students);

  function openForm(student = null) {
    setEditing(student);
    setForm(student
      ? {
          name: student.name,
          email: student.email,
          attendance: String(student.attendance),
          grades: (student.grades || []).map((item) => ({ label: item.label, grade: String(item.grade) })),
        }
      : { name: '', email: '', attendance: '100', grades: [] });
    setShowForm(true);
  }

  async function saveStudent(event) {
    event.preventDefault();
    setError('');
    try {
      if (editing) {
        const updated = await updateStudent(editing.id, form);
        setStudents((current) => current.map((student) => student.id === updated.id ? updated : student));
      } else {
        const created = await createStudent(form);
        setStudents((current) => [created, ...current]);
      }
      setShowForm(false);
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function removeStudent(student) {
    if (!window.confirm(`¿Eliminar a ${student.name} del seguimiento? Esta acción no se puede deshacer.`)) return;

    setError('');
    setRemovingStudentId(student.id);
    try {
      await deleteStudent(student.id);
      setStudents((current) => current.filter((entry) => entry.id !== student.id));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setRemovingStudentId(null);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#inicio" aria-label="Aula, inicio">
          <span className="brand-mark"><BookOpen size={19} strokeWidth={2.5} /></span>
          <span>aula<span className="brand-period">.</span></span>
        </a>
        <div className="school-switcher">
          <div className="school-monogram">IL</div>
          <div className="school-copy"><strong>Instituto Ladera</strong><span>Curso 2025–26</span></div>
          <ChevronDown size={15} />
        </div>
        <p className="nav-label">ESPACIO DE TRABAJO</p>
        <nav className="main-nav" aria-label="Navegación principal">
          <a className="nav-link active" href="#resumen"><LayoutDashboard size={18} /><span>Resumen</span></a>
          <a className="nav-link" href="#estudiantes"><Users size={18} /><span>Estudiantes</span><span className="nav-count">{students.length}</span></a>
          <a className="nav-link" href="#asignaturas"><BookOpen size={18} /><span>Asignaturas</span></a>
          <a className="nav-link" href="#seguimiento"><ClipboardList size={18} /><span>Seguimiento</span></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="tip-card">
            <span className="tip-icon"><Sparkles size={16} /></span>
            <p>Revisa a quienes podrían necesitar un empujón esta semana.</p>
            <button type="button" className="tip-link" onClick={() => setFilter('En riesgo')}>Ver estudiantes <ArrowUpRight size={14} /></button>
          </div>
          <button type="button" className="teacher-profile">
            <span className="teacher-avatar">MP</span>
            <span className="teacher-copy"><strong>María Pérez</strong><small>Docente</small></span>
            <MoreHorizontal size={19} />
          </button>
        </div>
      </aside>

      <main className="main-content" id="resumen">
        <header className="topbar">
          <div className="breadcrumb"><span>Mi espacio</span><span className="crumb-slash">/</span><strong>Resumen</strong></div>
          <div className="topbar-actions"><span className="today-label">Jueves, 4 de diciembre</span><button type="button" className="icon-button notification-button" aria-label="Notificaciones"><Bell size={18} /><i /></button><span className="topbar-avatar">MP</span></div>
        </header>
        <section className="page-heading">
          <div><p className="eyebrow">TU AULA, EN ORDEN</p><h1>Buenos días, María <span className="wave">✳</span></h1><p className="heading-subtitle">Aquí tienes el pulso de tus estudiantes esta semana.</p></div>
          <button type="button" className="primary-button" onClick={() => openForm()}><Plus size={17} strokeWidth={2.5} /> Añadir estudiante</button>
        </section>

        {error && <div className="error-banner" role="alert"><AlertCircle size={17} />{error}<button type="button" aria-label="Cerrar aviso" onClick={() => setError('')}><X size={15} /></button></div>}

        <section className="stats-grid" aria-label="Resumen del grupo">
          <article className="stat-card"><div className="stat-top"><span>Total estudiantes</span><span className="stat-icon coral-icon"><Users size={17} /></span></div><div className="stat-value">{students.length}<span className="stat-unit">estudiantes</span></div><div className="stat-foot">En seguimiento</div></article>
          <article className="stat-card"><div className="stat-top"><span>Asistencia media</span><span className="stat-icon green-icon"><Check size={17} /></span></div><div className="stat-value">{averageAttendance}<span className="stat-unit">%</span></div><div className="stat-foot">Promedio de todo el grupo</div><div className="mini-progress"><span style={{ width: `${averageAttendance}%` }} /></div></article>
          <article className="stat-card"><div className="stat-top"><span>Necesitan atención</span><span className="stat-icon yellow-icon"><AlertCircle size={17} /></span></div><div className="stat-value">{atRisk}<span className="stat-unit">estudiantes</span></div><div className="stat-foot">Marcados para seguimiento</div></article>
          <article className="stat-card"><div className="stat-top"><span>Promedio del grupo</span><span className="stat-icon blue-icon"><GraduationCap size={17} /></span></div><div className="stat-value">{averageGrade}<span className="stat-unit">/ 10</span></div><div className="stat-foot"><span className="grade-stars">★★★★★</span><span>Media de las calificaciones</span></div></article>
        </section>

        <section className="content-grid">
          <StudentRoster
            students={students}
            visibleStudents={visibleStudents}
            loading={loading}
            filter={filter}
            setFilter={setFilter}
            atRisk={atRisk}
            query={query}
            setQuery={setQuery}
            openForm={openForm}
            onDelete={removeStudent}
            removingStudentId={removingStudentId}
          />

          <aside className="insights-panel">
            <div className="section-heading insight-heading"><div><h2>En qué fijarte</h2><p>Pequeños pasos, gran impacto</p></div><span className="insight-spark"><Sparkles size={17} /></span></div>
            <div className="insight-highlight"><div className="highlight-top"><span className="highlight-icon"><AlertCircle size={16} /></span><span className="priority-label">PARA ESTA SEMANA</span><span className="highlight-dots">···</span></div><h3>{atRisk} estudiantes podrían necesitarte</h3><p>Una conversación a tiempo puede cambiar el rumbo de su semana.</p><button type="button" className="highlight-link" onClick={() => setFilter('En riesgo')}>Revisar estudiantes <ArrowUpRight size={14} /></button></div>
            <div className="attendance-summary"><div className="summary-title"><span>Asistencia por estudiante</span><span className="summary-period">Grupo actual</span></div><div className="summary-number">{averageAttendance}<span>% media</span></div><div className="bar-chart" aria-label="Porcentaje de asistencia por estudiante">{students.slice(0, 5).map((student) => <span key={student.id} title={`${student.name}: ${student.attendance}%`} style={{ height: `${student.attendance}%` }} />)}</div><div className="chart-labels">{students.slice(0, 5).map((student) => <span key={student.id}>{student.name.split(' ')[0].slice(0, 4)}</span>)}</div></div>
            <div className="teacher-note"><span className="note-mark">“</span><p>El progreso no siempre es lineal. Lo importante es seguir avanzando.</p><span className="note-source">UNA NOTA PARA HOY</span></div>
          </aside>
        </section>
        <footer className="page-footer"><span><span className="online-dot" /> Todo al día</span><span>Última actualización hace un momento</span></footer>
      </main>

      {showForm && <StudentForm editing={editing} form={form} setForm={setForm} onClose={() => setShowForm(false)} onSubmit={saveStudent} />}
    </div>
  );
}

export default App;
