import { request } from './studentsApi.js';

/**
 * Cliente del agente de revisión de código.
 *
 * Contrato (ver docs/agent-report-contract.md):
 *   GET /api/students/:id/report
 *   200 {
 *     source: 'agent',
 *     status: 'ready',
 *     generatedAt: ISO 8601,
 *     summary: string,
 *     repository: { url, defaultBranch, commits, lastCommitAt },
 *     axes: [{ key, label, score: 0..10, confidence: 0..1, evidence: string[] }]
 *   }
 *
 * Mientras el agente no esté conectado, el backend responde 501 y la UI
 * muestra un reporte de ejemplo generado localmente.
 */
export function getStudentReport(studentId) {
  return request(`/api/students/${encodeURIComponent(studentId)}/report`);
}
