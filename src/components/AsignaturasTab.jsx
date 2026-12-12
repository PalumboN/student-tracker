import { BookOpen } from 'lucide-react';
import { formatAverage } from '../lib/students.js';

export default function AsignaturasTab({ metrics }) {
  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <h2>Evaluaciones y asignaturas</h2>
          <p>
            Vista basada en las notas cargadas (TP, parcial, recuperatorio, etc.). Se adapta a
            cualquier cátedra.
          </p>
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
              <tr>
                <td colSpan="7" className="table-message">
                  No hay evaluaciones cargadas. Podés agregarlas desde la ficha de cada estudiante.
                </td>
              </tr>
            )}
            {metrics.evaluations.map((item) => (
              <tr key={item.label}>
                <td>
                  <div className="name-cell">
                    <span className="name-cell-icon"><BookOpen size={15} /></span>
                    <span className="name-cell-copy">
                      <strong>{item.label}</strong>
                      <small>Registro de calificaciones</small>
                    </span>
                  </div>
                </td>
                <td>{item.count}</td>
                <td>{item.missing}</td>
                <td><strong>{formatAverage(item.average)}</strong> <span className="muted">/ 10</span></td>
                <td>{item.passing}</td>
                <td>{item.failing}</td>
                <td>
                  <span
                    className={`pill tone-${item.rate >= 70 ? 'success' : item.rate >= 50 ? 'warning' : 'danger'}`}
                  >
                    {item.rate}% aprobación
                  </span>
                </td>
              </tr>
            ))}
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
              <div className="mini-progress">
                <span style={{ width: `${item.rate}%` }} />
              </div>
              <p className="subject-foot">Tasa de aprobación sobre evaluados: {item.rate}%</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
