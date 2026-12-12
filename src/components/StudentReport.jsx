import { useEffect, useState } from 'react';
import { AlertTriangle, Bot, Github, Loader2 } from 'lucide-react';
import RadarChart from './RadarChart.jsx';
import { getStudentReport } from '../services/agentApi.js';
import { buildPlaceholderReport, normalizeReport, reportAverage } from '../lib/report.js';
import { formatAverage, formatDateTime, githubHandle, githubUrl } from '../lib/students.js';

function sourceBadge(report) {
  if (!report) return { tone: 'info', text: 'Consultando agente' };
  if (report.source === 'agent') return { tone: 'success', text: 'Reporte del agente' };
  return { tone: 'warning', text: 'Vista de ejemplo' };
}

export default function StudentReport({ student }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setReport(null);

    getStudentReport(student.id)
      .then((raw) => {
        if (active) setReport(normalizeReport(raw, student));
      })
      .catch(() => {
        if (active) setReport(buildPlaceholderReport(student));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [student]);

  const badge = sourceBadge(report);
  const average = reportAverage(report);
  const handle = githubHandle(student.github);
  const repositoryUrl = githubUrl(student.github);

  return (
    <div className="report-panel">
      <div className="report-head">
        <div>
          <p className="report-eyebrow">AGENTE DE CÓDIGO</p>
          <h3 className="report-title">
            <Bot size={17} /> Comprensión de POO
          </h3>
        </div>
        <span className={`pill tone-${badge.tone}`}>{badge.text}</span>
      </div>

      {repositoryUrl ? (
        <a
          className="report-repo"
          href={repositoryUrl}
          target="_blank"
          rel="noreferrer"
        >
          <Github size={14} />
          <span>github.com/{handle}</span>
        </a>
      ) : (
        <p className="report-repo muted">Sin cuenta de GitHub registrada.</p>
      )}

      {loading && (
        <div className="report-loading">
          <Loader2 size={16} className="spin" /> Generando vista del reporte…
        </div>
      )}

      {!loading && report && (
        <>
          <div className="report-score-row">
            <span className="report-score">{formatAverage(average)}</span>
            <span className="report-score-caption">comprensión general / 10</span>
          </div>

          <div className="report-chart-wrap">
            <RadarChart
              axes={report.axes}
              label={`Perfil de comprensión de ${student.name}`}
            />
          </div>

          <div className="report-axis-list">
            {report.axes.map((axis) => (
              <div
                className="report-axis-row"
                key={axis.key}
                title={axis.evidence?.length ? axis.evidence.join(' · ') : axis.hint}
              >
                <span className="report-axis-label">{axis.label}</span>
                <div className="report-axis-track">
                  <span style={{ width: `${(Number(axis.score) || 0) * 10}%` }} />
                </div>
                <span className="report-axis-value">{formatAverage(axis.score)}</span>
              </div>
            ))}
          </div>

          {report.summary && <p className="report-summary">{report.summary}</p>}

          {report.source !== 'agent' && (
            <div className="report-note">
              <AlertTriangle size={15} />
              <p>
                El agente que revisa los repositorios todavía no está conectado. Estos valores
                son un ejemplo generado con las notas y la asistencia; se reemplazarán
                automáticamente cuando el agente esté disponible.
              </p>
            </div>
          )}

          {report.generatedAt && (
            <p className="report-generated">
              Reporte generado: {formatDateTime(new Date(report.generatedAt))}
            </p>
          )}
        </>
      )}
    </div>
  );
}
