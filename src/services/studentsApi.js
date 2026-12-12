export async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });

  if (!response.ok) {
    let message = 'No se pudo completar la solicitud.';
    let code;
    try {
      const result = await response.json();
      if (result?.error) message = result.error;
      code = result?.code;
    } catch {
      // La respuesta no era JSON: se mantiene el mensaje por defecto.
    }

    const error = new Error(message);
    error.status = response.status;
    error.code = code;
    throw error;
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
  return request(`/api/students/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteStudent(id) {
  return request(`/api/students/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
