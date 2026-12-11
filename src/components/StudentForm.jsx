import { Plus, X } from 'lucide-react';

export default function StudentForm({ editing, form, setForm, onClose, onSubmit }) {
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="student-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div>
            <p className="eyebrow">FICHA DE ESTUDIANTE</p>
            <h2 id="modal-title">{editing ? 'Editar estudiante' : 'Nuevo estudiante'}</h2>
          </div>
          <button type="button" className="icon-button" aria-label="Cerrar" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={onSubmit}>
          <label>Nombre completo<input required autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Ana García" /></label>
          <label>Correo electrónico<input required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="ana@alumnos.edu" /></label>
          <label>Presentismo (%)<input required type="number" min="0" max="100" value={form.attendance} onChange={(event) => setForm({ ...form, attendance: event.target.value })} /></label>
          <div className="grades-editor">
            <div className="grades-editor-heading">
              <span>Notas</span>
              <button type="button" onClick={() => setForm((current) => ({ ...current, grades: [...current.grades, { label: '', grade: '' }] }))}><Plus size={14} /> Agregar nota</button>
            </div>
            {form.grades.map((item, index) => (
              <div className="grade-editor-row" key={index}>
                <input required aria-label={`Etiqueta de nota ${index + 1}`} value={item.label} onChange={(event) => setForm((current) => ({ ...current, grades: current.grades.map((entry, entryIndex) => entryIndex === index ? { ...entry, label: event.target.value } : entry) }))} placeholder="Ej. TP3 o Recu" />
                <input required aria-label={`Valor de nota ${index + 1}`} type="number" min="0" max="10" step="0.1" value={item.grade} onChange={(event) => setForm((current) => ({ ...current, grades: current.grades.map((entry, entryIndex) => entryIndex === index ? { ...entry, grade: event.target.value } : entry) }))} placeholder="Nota" />
                <button type="button" className="remove-grade" aria-label={`Eliminar nota ${index + 1}`} onClick={() => setForm((current) => ({ ...current, grades: current.grades.filter((_, entryIndex) => entryIndex !== index) }))}><X size={15} /></button>
              </div>
            ))}
            {form.grades.length === 0 && <p className="grades-empty">Sin notas cargadas.</p>}
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancelar</button>
            <button type="submit" className="primary-button">{editing ? 'Guardar cambios' : 'Añadir estudiante'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
