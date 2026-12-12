const GITHUB_REGEX = /(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#\s]+)/i;

export function initials(name = '') {
  return String(name)
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function average(values = []) {
  const valid = values.map(Number).filter(Number.isFinite);
  if (!valid.length) return 0;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

export function studentAverage(student) {
  const values = (student?.grades || [])
    .map((item) => Number(item.grade))
    .filter(Number.isFinite);

  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function formatAverage(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toFixed(1);
}

export function formatGrade(value) {
  const grade = Number(value);
  if (!Number.isFinite(grade)) return '—';
  return grade % 1 ? grade.toFixed(1) : String(grade);
}

export function isLibre(student) {
  return Number(student?.attendance) < 75;
}

export function statusLabel(student) {
  if (isLibre(student)) return 'Libre';
  if (student?.status === 'En riesgo') return 'En riesgo';
  return 'Al día';
}

export function statusTone(student) {
  if (isLibre(student)) return 'danger';
  if (student?.status === 'En riesgo') return 'warning';
  return 'success';
}

export function attendanceTone(value) {
  const attendance = Number(value);
  if (attendance < 75) return 'danger';
  if (attendance < 85) return 'warning';
  return 'success';
}

export function githubHandle(value = '') {
  const trimmed = String(value).trim();
  if (!trimmed) return '';
  const match = trimmed.match(GITHUB_REGEX);
  return (match ? match[1] : trimmed).replace(/^@/, '').replace(/\/+$/, '');
}

export function githubUrl(handle) {
  const normalized = githubHandle(handle);
  return normalized ? `https://github.com/${normalized}` : '';
}

export function todayLabel() {
  return new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' }).format(value);
}

export function percent(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

export function csvEscape(value) {
  const text = String(value ?? '');
  if (/["\n,;]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function downloadCsv(filename, rows) {
  const content = rows.map((row) => row.map(csvEscape).join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
