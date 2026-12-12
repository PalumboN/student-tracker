/**
 * Punto de integración del agente que revisa los repositorios de GitHub.
 *
 * Hoy devuelve 501 (`AGENT_NOT_CONFIGURED`) para que la UI muestre un
 * reporte de ejemplo. Para conectarlo, implementar `getStudentReport` con
 * el contrato documentado en docs/agent-report-contract.md:
 *
 *   {
 *     source: 'agent',
 *     status: 'ready',
 *     generatedAt: '2026-01-01T00:00:00.000Z',
 *     summary: '...',
 *     repository: { url, defaultBranch, commits, lastCommitAt },
 *     axes: [{ key, label, score, confidence, evidence }]
 *   }
 */

export class AgentNotConfiguredError extends Error {
  constructor() {
    super('El agente de revisión de código todavía no está configurado.');
    this.name = 'AgentNotConfiguredError';
    this.status = 501;
    this.code = 'AGENT_NOT_CONFIGURED';
  }
}

export async function getStudentReport() {
  throw new AgentNotConfiguredError();
}
