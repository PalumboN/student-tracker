import { X } from 'lucide-react';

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
          <p className="form-help">Los TPs y comentarios se cargan desde cada tema en la tabla.</p>
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose}>Cancelar</button>
            <button type="submit" className="primary-button">{editing ? 'Guardar cambios' : 'Añadir estudiante'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
