import { Github, Pencil, RefreshCw, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { FILTERS } from '../constants.js';
import {
  attendanceTone,
  formatAverage,
  formatGrade,
  githubHandle,
  githubUrl,
  initials,
  statusLabel,
  statusTone,
  studentAverage,
} from '../lib/students.js';

export default function EstudiantesTab({
  students,
  visibleStudents,
  loading,
  filter,
  query,
  metrics,
  deletingId,
  saving,
  onFilter,
  onQuery,
  onClearFilters,
  onOpenStudent,
  onDelete,
}) {
  const filtersActive = filter !== 'Todos' || query.trim() !== '';

  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <h2>Estudiantes</h2>
          <p>Gestión del listado completo. Hacé click en una fila para abrir la ficha.</p>
        </div>
        <button
          type="button"
          className="secondary-button small"
          onClick={onClearFilters}
          disabled={!filtersActive}
        >
          <X size={14} /> Limpiar filtros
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
              onClick={() => onFilter(item)}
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
              onChange={(event) => onQuery(event.target.value)}
              placeholder="Buscar por nombre, correo o GitHub"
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
            {loading && (
              <tr><td className="table-message" colSpan="6">Cargando estudiantes…</td></tr>
            )}
            {!loading && visibleStudents.map((student) => {
              const avg = studentAverage(student);
              const handle = githubHandle(student.github);
              return (
                <tr
                  key={student.id}
                  className="clickable-row"
                  onClick={() => onOpenStudent(student)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onOpenStudent(student);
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
                        {handle ? (
                          <a
                            className="student-github"
                            href={githubUrl(handle)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <Github size={11} /> @{handle}
                          </a>
                        ) : (
                          <span className="student-github muted">
                            <Github size={11} /> Sin cuenta
                          </span>
                        )}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="attendance-cell">
                      <span className={`pill tone-${attendanceTone(student.attendance)}`}>
                        {student.attendance}%
                      </span>
                      <div className="mini-progress mini-progress-inline">
                        <span style={{ width: `${student.attendance}%` }} />
                      </div>
                    </div>
                  </td>
                  <td><strong>{formatAverage(avg)}</strong> <span className="muted">/ 10</span></td>
                  <td>
                    <div className="grade-list">
                      {(student.grades || []).length ? (
                        (student.grades || []).map((item, index) => (
                          <span
                            className={`grade-chip ${Number(item.grade) >= 6 ? 'ok' : 'bad'}`}
                            key={`${student.id}-${item.label}-${index}`}
                          >
                            <b>{item.label}</b> {formatGrade(item.grade)}
                          </span>
                        ))
                      ) : (
                        <span className="grade-chip empty">Sin notas</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className={`pill tone-${statusTone(student)}`}>{statusLabel(student)}</span>
                  </td>
                  <td className="actions-col">
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-action"
                        aria-label={`Editar ${student.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          onOpenStudent(student);
                        }}
                        disabled={deletingId === student.id || saving}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action danger"
                        aria-label={`Eliminar ${student.name}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          onDelete(student);
                        }}
                        disabled={deletingId === student.id || saving}
                        title="Eliminar estudiante"
                      >
                        {deletingId === student.id
                          ? <RefreshCw size={15} className="spin" />
                          : <Trash2 size={15} />}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!loading && visibleStudents.length === 0 && (
              <tr>
                <td className="table-message" colSpan="6">
                  No hay estudiantes que coincidan con la búsqueda o el filtro.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <span>
          Mostrando <strong>{visibleStudents.length}</strong> de <strong>{students.length}</strong>{' '}
          estudiantes
        </span>
        <span className="muted">Criterio de riesgo base: asistencia &lt; 85% o promedio &lt; 6</span>
      </div>
    </section>
  );
}
