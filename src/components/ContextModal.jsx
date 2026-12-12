import { useState } from 'react';
import { X } from 'lucide-react';

export default function ContextModal({ context, onClose, onSave }) {
  const [draft, setDraft] = useState(context);

  const setField = (field) => (event) => {
    const { value } = event.target;
    setDraft((current) => ({ ...current, [field]: value }));
  };

  function handleSubmit(event) {
    event.preventDefault();
    onSave(draft);
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="student-modal context-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="context-modal-title"
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">CONFIGURACIÓN</p>
            <h2 id="context-modal-title">Contexto académico</h2>
            <p className="modal-subtitle">
              Adaptá el espacio a tu facultad, carrera, materia o comisión.
            </p>
          </div>
          <button type="button" className="icon-button" aria-label="Cerrar" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="context-preview" aria-hidden="true">
            <span className="context-preview-mark">{draft.facultyLetter || '?'}</span>
            <span className="context-preview-copy">
              <strong>{draft.facultyAcronym || 'Siglas'}</strong>
              <small>{draft.faculty || 'Facultad / departamento'}</small>
            </span>
            <span className="context-preview-subject">{draft.subject || 'Materia'}</span>
          </div>

          <label>
            Institución
            <input
              value={draft.institution}
              onChange={setField('institution')}
              placeholder="Universidad Nacional de Quilmes"
            />
          </label>

          <div className="form-grid">
            <label>
              Siglas de la facultad
              <input
                value={draft.facultyAcronym}
                onChange={setField('facultyAcronym')}
                placeholder="Ej. DCyT"
                maxLength={10}
              />
              <span className="field-hint">Aparecen en la barra lateral y el encabezado.</span>
            </label>
            <label>
              Letra identificatoria
              <input
                value={draft.facultyLetter}
                onChange={setField('facultyLetter')}
                placeholder="Ej. C"
                maxLength={2}
              />
              <span className="field-hint">Es la letra del sello institucional.</span>
            </label>
          </div>

          <label>
            Facultad / Escuela / Departamento
            <input
              value={draft.faculty}
              onChange={setField('faculty')}
              placeholder="Ej. Departamento de Ciencia y Tecnología"
            />
          </label>
          <label>
            Carrera / Comisión
            <input
              value={draft.program}
              onChange={setField('program')}
              placeholder="Ej. Licenciatura en Informática - Comisión 1"
            />
          </label>
          <label>
            Materia / cátedra
            <input
              value={draft.subject}
              onChange={setField('subject')}
              placeholder="Ej. Programación Orientada a Objetos"
            />
          </label>
          <label>
            Nombre docente
            <input
              value={draft.teacher}
              onChange={setField('teacher')}
              placeholder="Ej. María Pérez"
            />
          </label>

          <div className="modal-actions">
            <div />
            <div className="modal-actions-right">
              <button type="button" className="secondary-button" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="primary-button">Guardar contexto</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
