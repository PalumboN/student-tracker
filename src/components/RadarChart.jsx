import { useId } from 'react';

const SIZE = 340;
const CENTER = SIZE / 2;
const RADIUS = 116;
const LABEL_RADIUS = RADIUS + 24;
const RINGS = [2.5, 5, 7.5, 10];

export default function RadarChart({ axes = [], label = 'Perfil de comprensión' }) {
  const gradientId = `radar-${useId().replace(/:/g, '')}`;
  const count = axes.length;

  if (!count) {
    return <p className="empty-state">Todavía no hay ejes para graficar.</p>;
  }

  const angle = (index) => -Math.PI / 2 + (index * Math.PI * 2) / count;

  const coords = (index, value) => {
    const ratio = Math.max(0, Math.min(10, Number(value) || 0)) / 10;
    return {
      x: CENTER + Math.cos(angle(index)) * RADIUS * ratio,
      y: CENTER + Math.sin(angle(index)) * RADIUS * ratio,
    };
  };

  const polygon = (values) =>
    values
      .map((value, index) => {
        const point = coords(index, value);
        return `${point.x.toFixed(2)},${point.y.toFixed(2)}`;
      })
      .join(' ');

  const scores = axes.map((axis) => Number(axis.score) || 0);

  return (
    <svg
      className="radar-chart"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={label}
    >
      <defs>
        <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8a1538" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#8a1538" stopOpacity="0.08" />
        </radialGradient>
      </defs>

      {RINGS.map((ring) => (
        <polygon
          key={`ring-${ring}`}
          className="radar-ring"
          points={polygon(Array(count).fill(ring))}
        />
      ))}

      {axes.map((axis, index) => {
        const point = coords(index, 10);
        return (
          <line
            key={`spoke-${axis.key}`}
            className="radar-spoke"
            x1={CENTER}
            y1={CENTER}
            x2={point.x}
            y2={point.y}
          />
        );
      })}

      <polygon
        className="radar-area"
        points={polygon(scores)}
        fill={`url(#${gradientId})`}
      />

      {axes.map((axis, index) => {
        const point = coords(index, axis.score);
        return (
          <circle
            key={`point-${axis.key}`}
            className="radar-point"
            cx={point.x}
            cy={point.y}
            r="3"
          />
        );
      })}

      {axes.map((axis, index) => {
        const point = coords(index, 10);
        const ratio = LABEL_RADIUS / RADIUS;
        const x = CENTER + (point.x - CENTER) * ratio;
        const y = CENTER + (point.y - CENTER) * ratio;
        const anchor = Math.abs(x - CENTER) < 14 ? 'middle' : x > CENTER ? 'start' : 'end';
        const dy = y < CENTER - 16 ? -2 : y > CENTER + 16 ? 9 : 3;

        return (
          <text
            key={`label-${axis.key}`}
            className="radar-label"
            x={x}
            y={y}
            dy={dy}
            textAnchor={anchor}
          >
            {axis.short || axis.label}
          </text>
        );
      })}
    </svg>
  );
}
