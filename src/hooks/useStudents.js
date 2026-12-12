import { useCallback, useEffect, useState } from 'react';
import {
  createStudent,
  deleteStudent,
  listStudents,
  updateStudent,
} from '../services/studentsApi.js';

function messageFrom(error, fallback) {
  return error?.message || fallback;
}

export function useStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const data = await listStudents();
      setStudents(Array.isArray(data) ? data : []);
      setLastUpdated(new Date());
    } catch (cause) {
      setError(messageFrom(cause, 'No se pudieron cargar los estudiantes.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addStudent = useCallback(async (payload) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const created = await createStudent(payload);
      setStudents((current) => [created, ...current]);
      setNotice(`${created.name} fue agregado al seguimiento.`);
      setLastUpdated(new Date());
      return created;
    } catch (cause) {
      setError(messageFrom(cause, 'No se pudo guardar el estudiante.'));
      throw cause;
    } finally {
      setSaving(false);
    }
  }, []);

  const editStudent = useCallback(async (id, payload) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const updated = await updateStudent(id, payload);
      setStudents((current) =>
        current.map((student) => (student.id === updated.id ? updated : student)),
      );
      setNotice(`Cambios guardados para ${updated.name}.`);
      setLastUpdated(new Date());
      return updated;
    } catch (cause) {
      setError(messageFrom(cause, 'No se pudieron guardar los cambios.'));
      throw cause;
    } finally {
      setSaving(false);
    }
  }, []);

  const removeStudent = useCallback(async (student) => {
    if (!student) return false;
    setDeletingId(student.id);
    setError('');
    setNotice('');
    try {
      await deleteStudent(student.id);
      setStudents((current) => current.filter((entry) => entry.id !== student.id));
      setNotice(`${student.name} fue eliminado del seguimiento.`);
      setLastUpdated(new Date());
      return true;
    } catch (cause) {
      setError(messageFrom(cause, 'No se pudo eliminar el estudiante.'));
      return false;
    } finally {
      setDeletingId('');
    }
  }, []);

  const clearMessages = useCallback(() => {
    setError('');
    setNotice('');
  }, []);

  return {
    students,
    loading,
    refreshing,
    saving,
    deletingId,
    error,
    notice,
    lastUpdated,
    load,
    addStudent,
    editStudent,
    removeStudent,
    clearMessages,
    setError,
    setNotice,
  };
}
