async function request(path, options) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'No se pudo completar la solicitud.');
  }

  return response.status === 204 ? null : response.json();
}

export function getStudents() {
  return request('/api/students');
}

export function createStudent(student) {
  return request('/api/students', { method: 'POST', body: JSON.stringify(student) });
}

export function updateStudent(id, student) {
  return request(`/api/students/${id}`, { method: 'PATCH', body: JSON.stringify(student) });
}

export function deleteStudent(id) {
  return request(`/api/students/${id}`, { method: 'DELETE' });
}
