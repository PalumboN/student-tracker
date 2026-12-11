export function calculateStudentStats(students) {
  const averageAttendance = students.length
    ? Math.round(students.reduce((sum, student) => sum + Number(student.attendance), 0) / students.length)
    : 0;
  const atRisk = students.filter((student) => student.status === 'En riesgo').length;
  const allGrades = students.flatMap((student) => student.grades || []);
  const averageGrade = allGrades.length
    ? (allGrades.reduce((sum, item) => sum + Number(item.grade), 0) / allGrades.length).toFixed(1)
    : '0.0';

  return { averageAttendance, atRisk, averageGrade };
}

export function filterStudents(students, filter, query) {
  const normalizedQuery = query.toLowerCase();
  return students.filter((student) => {
    const matchesFilter = filter === 'Todos'
      || student.status === (filter === 'Activos' ? 'Activo' : 'En riesgo');
    const searchText = `${student.name} ${student.email}`.toLowerCase();
    return matchesFilter && searchText.includes(normalizedQuery);
  });
}

export function getTopicRating(entry) {
  const assessments = entry?.assessments || [];
  if (assessments.length === 0) return 'Sin evaluar';

  const average = assessments.reduce((sum, item) => sum + Number(item.grade), 0) / assessments.length;
  if (average >= 7) return 'Bien';
  if (average >= 4) return 'Regular';
  return 'Mal';
}
