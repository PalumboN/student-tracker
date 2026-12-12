import { useState } from 'react';
import { Github, Plus, Trash2, X } from 'lucide-react';
import StudentReport from './StudentReport.jsx';
import { githubHandle } from '../lib/students.js';

function toForm(student) {
  if (!student) {
    return { name: '', email: '', github: '', attendance: '100', grades: [] };
  }
  return {
    name: student.name,
    email: student.email,
    github: student.github ? `@${githubHandle(student.github)}` : '',
    attendance: String(student.attendance),
    grades: (student.grades || []).map((item) => ({
      label: item.label,
      grade: String(item.grade),
    })),
  };
}

export default function StudentModal({ student, saving, onClose, onSave, onDelete }) {
  const [form, setForm] = useState(() => toForm(student));
  const [fieldError, setFieldError] = useState('');

  const setField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const updateGrade = (index, patch) =>
    setForm((current) => ({
      ...current,
      grades: current.grades.map((entry, entryIndex) =>
        entryIndex === index ? { ...entry, ...patch } : entry,
      ),
    }));

  function handleSubmit(event) {
    event.preventDefault();
    const github = githubHandle(form.github);
    if (!github) {
      setFieldError('Ingresá la cuenta de GitHub del estudiante.');
      return;
    }

    setFieldError('');
    onSave({
      name: form.name.trim(),
      email: form.email.trim(),
      github,
      attendance: form.attendance,
      grades: form.grades.map((item) => ({
        label: item.label.trim(),
        grade: item.grade,
      })),
    });
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className={`student-modal${student ? ' student-modal-wide' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-modal-title"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">FICHA DE ESTUDIANTE</p>
            <h2 id="student-modal-title">
              {student ? 'Ficha y reporte del estudiante' : 'Nuevo estudiante'}
            </h2>
            <p className="modal-subtitle">
              {student
                ? 'Datos de contacto, asistencia, notas y reporte del agente de código.'
                : 'Nombre completo, correo, cuenta de GitHub, asistencia y calificaciones.'}
            </p>
          </div>
          <button type="button" className="icon-button" aria-label="Cerrar" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className={`student-modal-body${student ? ' split' : ''}`}>
          <form onSubmit={handleSubmit} className="modal-form" noValidate>
            <div className="form-grid">
              <label className="form-field-wide">
                Nombre completo
                <input
                  required
                  autoFocus
                  value={form.name}
                  onChange={(event) => setField('name', event.target.value)}
                  placeholder="Ej. Ana García"
                />
              </label>
              <label>
                Correo electrónico
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(event) => setField('email', event.target.value)}
                  placeholder="ana@estudiantes.unq.edu.ar"
                />
              </label>
              <label>
                Cuenta de GitHub
                <input
                  required
                  value={form.github}
                  onChange={(event) => setField('github', event.target.value)}
                  placeholder="@usuario o URL de GitHub"
                />
                <span className="field-hint">
                  El agente la usa para revisar los proyectos del estudiante.
                </span>
              </label>
              <label>
                Asistencia (%)
                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  value={form.attendance}
                  onChange={(event) => setField('attendance', event.target.value)}
                />
              </label>
            </div>

            {fieldError && (
              <p className="form-error" role="alert">
                {fieldError}
              </p>
            )}

            <div className="grades-editor">
              <div className="grades-editor-heading">
                <span>Notas / evaluaciones</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((current) => ({
                      ...current,
                      grades: [...current.grades, { label: '', grade: '' }],
                    }))
                  }
                >
                  <Plus size={14} /> Agregar nota
                </button>
              </div>
              {form.grades.map((item, index) => (
                <div className="grade-editor-row" key={index}>
                  <input
                    required
                    aria-label={`Etiqueta de nota ${index + 1}`}
                    value={item.label}
                    onChange={(event) => updateGrade(index, { label: event.target.value })}
                    placeholder="Ej. TP1, Parcial, Recuperatorio"
                  />
                  <input
                    required
                    aria-label={`Valor de nota ${index + 1}`}
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    value={item.grade}
                    onChange={(event) => updateGrade(index, { grade: event.target.value })}
                    placeholder="Nota"
                  />
                  <button
                    type="button"
                    className="remove-grade"
                    aria-label={`Eliminar nota ${index + 1}`}
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        grades: current.grades.filter((_, entryIndex) => entryIndex !== index),
                      }))
                    }
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
              {form.grades.length === 0 && (
                <p className="grades-empty">
                  Sin notas cargadas. Podés agregar TPs, parciales o recuperatorios.
                </p>
              )}
            </div>

            <div className="modal-actions">
              {student && (
                <button
                  type="button"
                  className="danger-button"
                  onClick={() => onDelete(student)}
                  disabled={saving}
                >
                  <Trash2 size={15} /> Eliminar
                </button>
              )}
              <div className="modal-actions-right">
                <button type="button" className="secondary-button" onClick={onClose}>
                  Cancelar
                </button>
                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? 'Guardando…' : student ? 'Guardar cambios' : 'Añadir estudiante'}
                </button>
              </div>
            </div>
          </form>

          {student && (
            <aside className="report-column">
              <StudentReport student={student} />
              <p className="report-connection">
                <Github size={12} /> El reporte se actualizará cuando el agente de revisión
                esté conectado.
              </p>
            </aside>
          )}
        </div>
      </section>
    </div>
  );
}
