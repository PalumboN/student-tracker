import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, ArrowUpRight, Bell, BookOpen, Check,
  ChevronDown, ClipboardList, GraduationCap, LayoutDashboard, MoreHorizontal,
  Plus, Search, SlidersHorizontal, Sparkles, Users, X,
} from 'lucide-react';

const avatarColors = ['mint', 'peach', 'lilac', 'butter', 'blue', 'pink'];
const filters = ['Todos', 'Activos', 'En riesgo'];

function initials(name) {
  return name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

async function request(path, options) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'No se pudo completar la solicitud.');
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', attendance: '100', grades: [] });

  useEffect(() => {
    // Promise -> Programación asyncrónica
    request('/api/students')
      .then(setStudents)
      .catch((cause) => setError(cause.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleStudents = useMemo(() => students.filter((student) => {
    const matchesFilter = filter === 'Todos' || student.status === (filter === 'Activos' ? 'Activo' : 'En riesgo');
    const searchText = `${student.name} ${student.email}`.toLowerCase();
    return matchesFilter && searchText.includes(query.toLowerCase());
  }), [students, filter, query]);

  const averageAttendance = students.length
    ? Math.round(students.reduce((sum, student) => sum + student.attendance, 0) / students.length)
    : 0;
  const atRisk = students.filter((student) => student.status === 'En riesgo').length;
  const allGrades = students.flatMap((student) => student.grades || []);
  const averageGrade = allGrades.length
    ? (allGrades.reduce((sum, item) => sum + Number(item.grade), 0) / allGrades.length).toFixed(1)
    : '0.0';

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
        const updated = await request(`/api/students/${editing.id}`, {
          method: 'PATCH', body: JSON.stringify(form),
        });
        setStudents((current) => current.map((student) => student.id === updated.id ? updated : student));
      } else {
        const created = await request('/api/students', { method: 'POST', body: JSON.stringify(form) });
        setStudents((current) => [created, ...current]);
      }
      setShowForm(false);
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function removeStudent(student) {
    if (!window.confirm(`¿Eliminar a ${student.name} del seguimiento?`)) return;
    try {
      await request(`/api/students/${student.id}`, { method: 'DELETE' });
      setStudents((current) => current.filter((entry) => entry.id !== student.id));
    } catch (cause) {
      setError(cause.message);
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
          <div className="roster-panel" id="estudiantes">
            <div className="section-heading"><div><h2>Tu grupo</h2><p>Un vistazo a cada estudiante</p></div><button type="button" className="text-button" onClick={() => setFilter('Todos')}>Ver todos <ArrowUpRight size={15} /></button></div>
            <div className="roster-toolbar">
              <div className="filter-tabs" role="tablist" aria-label="Filtrar estudiantes">
                {filters.map((item) => <button key={item} type="button" role="tab" aria-selected={filter === item} className={filter === item ? 'filter-tab selected' : 'filter-tab'} onClick={() => setFilter(item)}>{item}{item === 'En riesgo' && <span className="filter-count">{atRisk}</span>}</button>)}
              </div>
              <div className="roster-tools"><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar estudiante" aria-label="Buscar estudiante" /></label><button type="button" className="icon-button filter-button" aria-label="Opciones de filtro"><SlidersHorizontal size={17} /></button></div>
            </div>
            <div className="table-wrap"><table>
              <thead><tr><th>Estudiante / Legajo</th><th className="center-cell">Presentismo</th><th>Notas</th><th>Condición</th><th className="detail-cell">Detalle</th></tr></thead>
              <tbody>
                {loading && <tr><td className="table-message" colSpan="5">Cargando estudiantes…</td></tr>}
                {!loading && visibleStudents.map((student, index) => <tr
                  key={student.id}
                  className="student-row"
                  role="button"
                  tabIndex={0}
                  aria-label={`Editar datos de ${student.name}`}
                  onClick={() => openForm(student)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      openForm(student);
                    }
                  }}
                >
                  <td><div className="student-cell"><span className={`student-avatar ${avatarColors[index % avatarColors.length]}`}>{initials(student.name)}</span><span className="student-info"><strong>{student.name}</strong><small>Leg. {String(student.id).replace(/^s-/, '')}</small></span></div></td>
                  <td className="center-cell"><span className={`attendance-badge ${student.attendance >= 80 ? 'attendance-good' : student.attendance >= 75 ? 'attendance-watch' : 'attendance-low'}`}>{student.attendance}%</span></td>
                  <td><div className="grade-list">{(student.grades || []).length
                    ? (student.grades || []).map((item, gradeIndex) => <span className={`assessment-badge ${Number(item.grade) >= 6 ? 'assessment-approved' : 'assessment-recovery'}`} key={`${item.label}-${gradeIndex}`}><strong>{item.label}</strong>{Number(item.grade).toFixed(item.grade % 1 ? 1 : 0)}</span>)
                    : <span className="assessment-badge assessment-empty">Sin notas</span>}</div></td>
                  <td><span className={`condition-pill ${student.status === 'Activo' ? 'condition-active' : 'condition-risk'} ${student.attendance < 75 ? 'condition-free' : ''}`}><i />{student.attendance < 75 ? 'Libre / Desaprobado' : student.status === 'Activo' ? 'Al día' : 'En riesgo'}</span></td>
                  <td className="detail-cell"><button type="button" className="manage-button" onClick={(event) => { event.stopPropagation(); openForm(student); }}>Gestionar <ArrowUpRight size={13} /></button></td>
                </tr>)}
                {!loading && visibleStudents.length === 0 && <tr><td className="table-message" colSpan="5">No hay estudiantes que coincidan con la búsqueda.</td></tr>}
              </tbody>
            </table></div>
            <div className="table-footer"><span>Mostrando <strong>{visibleStudents.length}</strong> de <strong>{students.length}</strong> estudiantes</span><span className="page-indicator">1</span></div>
          </div>

          <aside className="insights-panel">
            <div className="section-heading insight-heading"><div><h2>En qué fijarte</h2><p>Pequeños pasos, gran impacto</p></div><span className="insight-spark"><Sparkles size={17} /></span></div>
            <div className="insight-highlight"><div className="highlight-top"><span className="highlight-icon"><AlertCircle size={16} /></span><span className="priority-label">PARA ESTA SEMANA</span><span className="highlight-dots">···</span></div><h3>{atRisk} estudiantes podrían necesitarte</h3><p>Una conversación a tiempo puede cambiar el rumbo de su semana.</p><button type="button" className="highlight-link" onClick={() => setFilter('En riesgo')}>Revisar estudiantes <ArrowUpRight size={14} /></button></div>
            <div className="attendance-summary"><div className="summary-title"><span>Asistencia por estudiante</span><span className="summary-period">Grupo actual</span></div><div className="summary-number">{averageAttendance}<span>% media</span></div><div className="bar-chart" aria-label="Porcentaje de asistencia por estudiante">{students.slice(0, 5).map((student) => <span key={student.id} title={`${student.name}: ${student.attendance}%`} style={{ height: `${student.attendance}%` }} />)}</div><div className="chart-labels">{students.slice(0, 5).map((student) => <span key={student.id}>{student.name.split(' ')[0].slice(0, 4)}</span>)}</div></div>
            <div className="teacher-note"><span className="note-mark">“</span><p>El progreso no siempre es lineal. Lo importante es seguir avanzando.</p><span className="note-source">UNA NOTA PARA HOY</span></div>
          </aside>
        </section>
        <footer className="page-footer"><span><span className="online-dot" /> Todo al día</span><span>Última actualización hace un momento</span></footer>
      </main>

      {showForm && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setShowForm(false)}><section className="student-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><p className="eyebrow">FICHA DE ESTUDIANTE</p><h2 id="modal-title">{editing ? 'Editar estudiante' : 'Nuevo estudiante'}</h2></div><button type="button" className="icon-button" aria-label="Cerrar" onClick={() => setShowForm(false)}><X size={18} /></button></div><form onSubmit={saveStudent}>
        <label>Nombre completo<input required autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Ana García" /></label>
        <label>Correo electrónico<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="ana@alumnos.edu" /></label>
        <label>Presentismo (%)<input required type="number" min="0" max="100" value={form.attendance} onChange={(event) => setForm({ ...form, attendance: event.target.value })} /></label>
        <div className="grades-editor">
          <div className="grades-editor-heading"><span>Notas</span><button type="button" onClick={() => setForm((current) => ({ ...current, grades: [...current.grades, { label: '', grade: '' }] }))}><Plus size={14} /> Agregar nota</button></div>
          {form.grades.map((item, index) => <div className="grade-editor-row" key={index}>
            <input required aria-label={`Etiqueta de nota ${index + 1}`} value={item.label} onChange={(event) => setForm((current) => ({ ...current, grades: current.grades.map((entry, entryIndex) => entryIndex === index ? { ...entry, label: event.target.value } : entry) }))} placeholder="Ej. TP3 o Recu" />
            <input required aria-label={`Valor de nota ${index + 1}`} type="number" min="0" max="10" step="0.1" value={item.grade} onChange={(event) => setForm((current) => ({ ...current, grades: current.grades.map((entry, entryIndex) => entryIndex === index ? { ...entry, grade: event.target.value } : entry) }))} placeholder="Nota" />
            <button type="button" className="remove-grade" aria-label={`Eliminar nota ${index + 1}`} onClick={() => setForm((current) => ({ ...current, grades: current.grades.filter((_, entryIndex) => entryIndex !== index) }))}><X size={15} /></button>
          </div>)}
          {form.grades.length === 0 && <p className="grades-empty">Sin notas cargadas.</p>}
        </div>
        <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Cancelar</button><button type="submit" className="primary-button">{editing ? 'Guardar cambios' : 'Añadir estudiante'}</button></div>
      </form></section></div>}
    </div>
  );
}

export default App;