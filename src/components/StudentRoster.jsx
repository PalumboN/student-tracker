import { ArrowUpRight, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { getTopicRating } from '../utils/studentStats.js';

const avatarColors = ['mint', 'peach', 'lilac', 'butter', 'blue', 'pink'];
const filters = ['Todos', 'Activos', 'En riesgo'];

function initials(name) {
  return name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

export default function StudentRoster({ students, visibleStudents, topics, loading, filter, setFilter, atRisk, query, setQuery, openForm, onDelete, removingStudentId, onAddTopic, onRemoveTopic, onOpenTopic }) {
  return (
    <div className="roster-panel" id="estudiantes">
      <div className="section-heading">
        <div><h2>Tu grupo</h2><p>Un vistazo a cada estudiante</p></div>
        <button type="button" className="add-topic-button" onClick={onAddTopic}><Plus size={14} /> Agregar tema</button>
        <button type="button" className="text-button" onClick={() => setFilter('Todos')}>Ver todos <ArrowUpRight size={15} /></button>
      </div>
      <div className="roster-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filtrar estudiantes">
          {filters.map((item) => (
            <button key={item} type="button" role="tab" aria-selected={filter === item} className={filter === item ? 'filter-tab selected' : 'filter-tab'} onClick={() => setFilter(item)}>
              {item}{item === 'En riesgo' && <span className="filter-count">{atRisk}</span>}
            </button>
          ))}
        </div>
        <div className="roster-tools">
          <label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar estudiante" aria-label="Buscar estudiante" /></label>
          <button type="button" className="icon-button filter-button" aria-label="Opciones de filtro"><SlidersHorizontal size={17} /></button>
        </div>
      </div>
      <div className="table-wrap"><table>
        <thead><tr>
          <th>Estudiante / Legajo</th><th className="center-cell">Presentismo</th>
          {topics.map((topic) => <th className="topic-column-heading" key={topic.id}><span>{topic.name}</span><button type="button" aria-label={`Quitar tema ${topic.name}`} title={`Quitar tema ${topic.name}`} onClick={() => onRemoveTopic(topic)}><X size={13} /></button></th>)}
          <th>Condición</th><th className="detail-cell">Acciones</th>
        </tr></thead>
        <tbody>
          {loading && <tr><td className="table-message" colSpan={4 + topics.length}>Cargando estudiantes…</td></tr>}
          {!loading && visibleStudents.map((student, index) => (
            <tr key={student.id} className="student-row">
              <td><div className="student-cell"><span className={`student-avatar ${avatarColors[index % avatarColors.length]}`}>{initials(student.name)}</span><span className="student-info"><strong>{student.name}</strong><small>Leg. {String(student.id).replace(/^s-/, '')}</small></span></div></td>
              <td className="center-cell"><span className={`attendance-badge ${student.attendance >= 80 ? 'attendance-good' : student.attendance >= 75 ? 'attendance-watch' : 'attendance-low'}`}>{student.attendance}%</span></td>
              {topics.map((topic) => {
                const rating = getTopicRating(student.topicWork?.[topic.id]);
                return <td className="topic-rating-cell" key={topic.id}><button type="button" className={`topic-rating ${rating.toLowerCase().replaceAll(' ', '-')}`} onClick={() => onOpenTopic(student, topic)}>{rating}</button></td>;
              })}
              <td><span className={`condition-pill ${student.status === 'Activo' ? 'condition-active' : 'condition-risk'} ${student.attendance < 75 ? 'condition-free' : ''}`}><i />{student.attendance < 75 ? 'Libre / Desaprobado' : student.status === 'Activo' ? 'Al día' : 'En riesgo'}</span></td>
              <td className="detail-cell">
                <button type="button" className="manage-button" onClick={() => openForm(student)}>Gestionar <ArrowUpRight size={13} /></button>
                <button type="button" className="delete-student-button" aria-label={`Eliminar a ${student.name}`} title="Eliminar estudiante" disabled={removingStudentId === student.id} onClick={(event) => { event.stopPropagation(); onDelete(student); }}>
                  <Trash2 size={14} />
                </button>
              </td>
            </tr>
          ))}
          {!loading && visibleStudents.length === 0 && <tr><td className="table-message" colSpan={4 + topics.length}>No hay estudiantes que coincidan con la búsqueda.</td></tr>}
        </tbody>
      </table></div>
      <div className="table-footer"><span>Mostrando <strong>{visibleStudents.length}</strong> de <strong>{students.length}</strong> estudiantes</span><span className="page-indicator">1</span></div>
    </div>
  );
}
