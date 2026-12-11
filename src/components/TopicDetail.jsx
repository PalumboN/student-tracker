import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';

export default function TopicDetail({ student, topic, entry, saving, onClose, onSave }) {
  const [assessments, setAssessments] = useState((entry?.assessments || []).map((item) => ({ ...item, grade: String(item.grade) })));
  const [comment, setComment] = useState(entry?.comment || '');

  function updateAssessment(index, field, value) {
    setAssessments((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item));
  }

  function save(event) {
    event.preventDefault();
    onSave({
      assessments: assessments.map((item) => ({ ...item, grade: Number(item.grade) })),
      comment,
    });
  }

  return (
    <div className="modal-backdrop topic-detail-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section className="student-modal topic-detail" role="dialog" aria-modal="true" aria-labelledby="topic-detail-title">
        <div className="modal-heading">
          <div><p className="eyebrow">{topic.name}</p><h2 id="topic-detail-title">Seguimiento de {student.name}</h2></div>
          <button type="button" className="icon-button" aria-label="Cerrar" disabled={saving} onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={save}>
          <div className="topic-tps-heading"><strong>Trabajos prácticos</strong><button type="button" onClick={() => setAssessments((current) => [...current, { id: crypto.randomUUID(), label: `TP ${current.length + 1}`, grade: '' }])}><Plus size={14} /> Agregar TP</button></div>
          {assessments.map((item, index) => (
            <div className="topic-tp-row" key={item.id || index}>
              <label>TP<input required value={item.label} onChange={(event) => updateAssessment(index, 'label', event.target.value)} placeholder="Ej. TP 1" /></label>
              <label>Nota (0 a 10)<input required type="number" min="0" max="10" step="0.1" value={item.grade} onChange={(event) => updateAssessment(index, 'grade', event.target.value)} /></label>
              <button type="button" className="topic-remove-button" aria-label={`Quitar ${item.label || `TP ${index + 1}`}`} onClick={() => setAssessments((current) => current.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={15} /></button>
            </div>
          ))}
          {assessments.length === 0 && <p className="grades-empty">Todavía no hay TPs para este tema.</p>}
          <label className="topic-comment-label">Comentario<textarea rows="4" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Escribí un comentario sobre el progreso en este tema…" /></label>
          <div className="modal-actions"><button type="button" className="secondary-button" disabled={saving} onClick={onClose}>Cancelar</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Guardando…' : 'Guardar seguimiento'}</button></div>
        </form>
      </section>
    </div>
  );
}
