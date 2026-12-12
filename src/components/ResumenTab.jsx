import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  formatAverage,
  initials,
  statusLabel,
  statusTone,
} from '../lib/students.js';

export default function ResumenTab({ metrics, onOpenStudent, onGoToSeguimiento }) {
  const topPriority = metrics.priority.slice(0, 5);

  return (
    <div className="page-stack">
      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>Rendimiento por evaluación</h2>
            <p>Se genera automáticamente a partir de las notas cargadas.</p>
          </div>
          <span className="meta-chip">{metrics.evaluations.length} evaluaciones</span>
        </div>
        <div className="evaluation-grid">
          {metrics.evaluations.length === 0 && (
            <p className="empty-state">Todavía no hay evaluaciones cargadas.</p>
          )}
          {metrics.evaluations.map((item) => (
            <article className="evaluation-card" key={item.label}>
              <div className="evaluation-top">
                <strong>{item.label}</strong>
                <span className={`pill tone-${Number(item.average) >= 6 ? 'success' : 'warning'}`}>
                  Prom. {formatAverage(item.average)}
                </span>
              </div>
              <div className="evaluation-meta">
                <span>{item.count} evaluados</span>
                <span>{item.missing} pendientes</span>
              </div>
              <div className="evaluation-bar">
                <span
                  className="ok"
                  style={{ width: `${metrics.total ? (item.passing / metrics.total) * 100 : 0}%` }}
                />
                <span
                  className="bad"
                  style={{ width: `${metrics.total ? (item.failing / metrics.total) * 100 : 0}%` }}
                />
              </div>
              <div className="evaluation-legend">
                <span><i className="dot ok" /> {item.passing} aprobados</span>
                <span><i className="dot bad" /> {item.failing} desaprobados</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>Prioridad de seguimiento</h2>
            <p>Estudiantes que conviene revisar primero.</p>
          </div>
          <button type="button" className="secondary-button small" onClick={onGoToSeguimiento}>
            <ClipboardList size={14} /> Ir a seguimiento
          </button>
        </div>
        <div className="priority-list">
          {topPriority.length === 0 && <p className="empty-state">No hay alertas por ahora.</p>}
          {topPriority.map(({ student, avg, reasons }) => (
            <button
              type="button"
              className="priority-item"
              key={student.id}
              onClick={() => onOpenStudent(student)}
            >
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
          <p>
            Priorizar estudiantes con asistencia menor a 75%, promedio menor a 6 o sin
            calificaciones cargadas.
          </p>
        </div>
      </section>

      <section className="panel">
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
                  <div className="bar-track">
                    <span
                      className={`bar-fill tone-${band.tone}`}
                      style={{ width: `${(band.count / metrics.maxBand) * 100}%` }}
                    />
                  </div>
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
                  <div className="bar-track">
                    <span
                      className={`bar-fill tone-${band.tone}`}
                      style={{ width: `${(band.count / metrics.maxBand) * 100}%` }}
                    />
                  </div>
                  <span className="bar-count">{band.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="raw-section" aria-label="Datos generales del grupo">
        <div className="section-title-inline">
          <div>
            <h2>Datos generales del grupo</h2>
            <p>Los números base del curso, sin interpretación.</p>
          </div>
        </div>
        <div className="stats-grid">
          <article className="stat-card">
            <div className="stat-top">
              <span>Total estudiantes</span>
              <span className="stat-icon burgundy"><Users size={17} /></span>
            </div>
            <div className="stat-value">{metrics.total}<span className="stat-unit">en seguimiento</span></div>
          </article>
          <article className="stat-card">
            <div className="stat-top">
              <span>Asistencia media</span>
              <span className="stat-icon green"><CheckCircle2 size={17} /></span>
            </div>
            <div className="stat-value">{metrics.attendanceAvg}<span className="stat-unit">%</span></div>
            <div className="mini-progress">
              <span style={{ width: `${Math.min(metrics.attendanceAvg, 100)}%` }} />
            </div>
          </article>
          <article className="stat-card">
            <div className="stat-top">
              <span>Promedio general</span>
              <span className="stat-icon blue"><GraduationCap size={17} /></span>
            </div>
            <div className="stat-value">{formatAverage(metrics.gradeAvg)}<span className="stat-unit">/ 10</span></div>
          </article>
          <article className="stat-card">
            <div className="stat-top">
              <span>Necesitan atención</span>
              <span className="stat-icon amber"><AlertCircle size={17} /></span>
            </div>
            <div className="stat-value">{metrics.atRisk}<span className="stat-unit">estudiantes</span></div>
          </article>
        </div>
        <div className="stats-grid stats-grid-secondary">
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
        </div>
        <p className="raw-hint">
          <TrendingUp size={13} /> Tasa de aprobación sobre estudiantes con nota:{' '}
          <strong>{metrics.approvalRate}%</strong> · Regularidad: <strong>{metrics.regularRate}%</strong>
        </p>
      </section>
    </div>
  );
}
