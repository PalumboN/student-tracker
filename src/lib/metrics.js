import { average, percent, isLibre, studentAverage } from './students.js';

function gradeBand(value) {
  if (value < 4) return 0;
  if (value < 6) return 1;
  if (value < 8) return 2;
  return 3;
}

export function buildMetrics(students = []) {
  const total = students.length;
  const averages = students.map(studentAverage).filter((value) => value !== null);
  const attendanceAvg = total
    ? Math.round(average(students.map((student) => Number(student.attendance) || 0)))
    : 0;
  const gradeAvg = averages.length ? average(averages) : 0;
  const atRisk = students.filter((student) => student.status === 'En riesgo').length;
  const libres = students.filter(isLibre).length;
  const approved = students.filter((student) => {
    const avg = studentAverage(student);
    return avg !== null && avg >= 6;
  }).length;
  const regular = students.filter((student) => Number(student.attendance) >= 75).length;
  const noGrades = students.filter((student) => (student.grades || []).length === 0).length;
  const withGrades = total - noGrades;
  const approvalRate = percent(approved, withGrades);
  const regularRate = percent(regular, total);

  const gradeBands = [
    { label: '0 - 3.9', count: 0, tone: 'danger' },
    { label: '4 - 5.9', count: 0, tone: 'warning' },
    { label: '6 - 7.9', count: 0, tone: 'info' },
    { label: '8 - 10', count: 0, tone: 'success' },
  ];
  averages.forEach((value) => {
    gradeBands[gradeBand(value)].count += 1;
  });

  const attendanceBands = [
    {
      label: 'Menos de 75%',
      count: students.filter((student) => Number(student.attendance) < 75).length,
      tone: 'danger',
    },
    {
      label: '75% a 84%',
      count: students.filter((student) => {
        const value = Number(student.attendance);
        return value >= 75 && value < 85;
      }).length,
      tone: 'warning',
    },
    {
      label: '85% a 100%',
      count: students.filter((student) => Number(student.attendance) >= 85).length,
      tone: 'success',
    },
  ];

  const gradeMap = new Map();
  students.forEach((student) => {
    (student.grades || []).forEach((item) => {
      const key = String(item.label || '').trim();
      if (!key) return;
      const entry = gradeMap.get(key) || { label: key, values: [], passing: 0 };
      const value = Number(item.grade);
      if (Number.isFinite(value)) {
        entry.values.push(value);
        if (value >= 6) entry.passing += 1;
      }
      gradeMap.set(key, entry);
    });
  });

  const evaluations = Array.from(gradeMap.values())
    .map((entry) => {
      const count = entry.values.length;
      const passing = entry.passing;
      const failing = Math.max(0, count - passing);
      const missing = Math.max(0, total - count);
      return {
        label: entry.label,
        count,
        average: count ? average(entry.values) : null,
        passing,
        failing,
        missing,
        rate: percent(passing, count),
      };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'));

  const priority = students
    .map((student) => {
      const avg = studentAverage(student);
      const reasons = [];
      if (isLibre(student)) reasons.push('Asistencia bajo 75%');
      else if (Number(student.attendance) < 85) reasons.push('Asistencia baja');
      if (avg !== null && avg < 6) reasons.push('Promedio debajo de 6');
      if ((student.grades || []).length === 0) reasons.push('Sin notas cargadas');
      if (student.status === 'En riesgo' && reasons.length === 0) reasons.push('Marcado en riesgo');

      const score =
        (isLibre(student) ? 100 : 0) +
        (Number(student.attendance) < 85 ? 20 : 0) +
        (avg !== null && avg < 6 ? 30 : 0) +
        ((student.grades || []).length === 0 ? 10 : 0);

      return { student, avg, reasons, score };
    })
    .filter((item) => item.reasons.length > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.avg ?? 99) - (b.avg ?? 99) ||
        a.student.name.localeCompare(b.student.name, 'es'),
    );

  const maxBand = Math.max(
    1,
    ...gradeBands.map((band) => band.count),
    ...attendanceBands.map((band) => band.count),
  );

  return {
    total,
    attendanceAvg,
    gradeAvg,
    atRisk,
    libres,
    approved,
    regular,
    noGrades,
    withGrades,
    approvalRate,
    regularRate,
    gradeBands,
    attendanceBands,
    evaluations,
    priority,
    priorityCount: priority.length,
    maxBand,
  };
}
