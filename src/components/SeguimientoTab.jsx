import { Pencil } from 'lucide-react';
import { formatAverage, initials, statusLabel, statusTone } from '../lib/students.js';

export default function SeguimientoTab({ metrics, context, onOpenStudent }) {
  return (
    <section className="content-grid">
      <div className="panel">
        <div className="section-heading">
          <div>
            <h2>Cola de seguimiento</h2>
            <p>Casos que requieren intervención o carga de información.</p>
          </div>
          <span className="meta-chip">{metrics.priorityCount} casos</span>
        </div>
        <div className="followup-list">
          {metrics.priority.length === 0 && (
            <p className="empty-state">No hay casos pendientes de seguimiento.</p>
          )}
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
                <button
                  type="button"
                  className="secondary-button small"
                  onClick={() => onOpenStudent(student)}
                >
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
          <div className="action-row">
            <span className="action-dot danger" /> <span>En riesgo / libres</span>
            <strong>{metrics.atRisk}</strong>
          </div>
          <div className="action-row">
            <span className="action-dot warning" /> <span>Asistencia entre 75% y 84%</span>
            <strong>{metrics.attendanceBands[1].count}</strong>
          </div>
          <div className="action-row">
            <span className="action-dot info" /> <span>Sin calificaciones cargadas</span>
            <strong>{metrics.noGrades}</strong>
          </div>
          <div className="action-row">
            <span className="action-dot success" /> <span>Al día (sin alertas)</span>
            <strong>{Math.max(0, metrics.total - metrics.priorityCount)}</strong>
          </div>
        </div>
        <div className="panel-note">
          <p className="panel-note-title">Sugerencias rápidas</p>
          <ul className="note-list">
            <li>Contactar primero a estudiantes con asistencia &lt; 75% (condición libre).</li>
            <li>Revisar recuperatorios en evaluaciones con baja aprobación.</li>
            <li>Completar notas faltantes para mejorar el diagnóstico del curso.</li>
            <li>Verificar que la cuenta de GitHub esté cargada para el reporte del agente.</li>
          </ul>
        </div>
        <div className="panel-note soft">
          <p className="panel-note-title">Contexto actual</p>
          <p><strong>{context.faculty}</strong></p>
          <p className="muted">{context.program}</p>
          <p className="muted">{context.subject}</p>
          <p className="muted">{context.teacher}</p>
        </div>
      </aside>
    </section>
  );
}
