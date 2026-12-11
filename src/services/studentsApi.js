export async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });

  if (!response.ok) {
    let message = 'No se pudo completar la solicitud.';
    try {
      const result = await response.json();
      if (result?.error) message = result.error;
    } catch {
      // ignore JSON parse errors and keep default message
    }
    throw new Error(message);
  }

  return response.status === 204 ? null : response.json();
}

export function listStudents() {
  return request('/api/students');
}

export function createStudent(payload) {
  return request('/api/students', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateStudent(id, payload) {
  return request(`/api/students/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteStudent(id) {
  return request(`/api/students/${id}`, { method: 'DELETE' });
}
