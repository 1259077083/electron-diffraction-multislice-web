import { useEffect, useMemo, useRef } from 'react';
import type { AtomSite } from '../physics/crystal';

interface UnitCellCanvasProps {
  atoms: AtomSite[] | null;
  latticeConstantAngstrom: number;
  zoneAxis: string;
}

const palette = [
  '#60a5fa',
  '#facc15',
  '#34d399',
  '#f472b6',
  '#fb923c',
  '#a78bfa',
  '#f87171',
  '#22d3ee',
];

function elementColor(element: string): string {
  let hash = 0;
  for (let i = 0; i < element.length; i += 1) {
    hash = (hash * 31 + element.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}

function projectPoint(x: number, y: number, z: number, scale: number, ox: number, oy: number) {
  return {
    x: ox + (x - y) * scale * 0.72,
    y: oy + (x + y) * scale * 0.34 - z * scale * 0.78,
  };
}

export function UnitCellCanvas({ atoms, latticeConstantAngstrom, zoneAxis }: UnitCellCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const uniqueElements = useMemo(() => {
    const seen = new Set<string>();
    return (atoms ?? []).filter((atom) => {
      if (seen.has(atom.element)) return false;
      seen.add(atom.element);
      return true;
    });
  }, [atoms]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const size = 280;
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = size * pixelRatio;
    canvas.height = size * pixelRatio;
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, size, size);

    context.fillStyle = '#0b1220';
    context.fillRect(0, 0, size, size);

    if (!atoms || atoms.length === 0) {
      context.fillStyle = '#93a4bc';
      context.font = '13px sans-serif';
      context.fillText('No valid atom list', 18, 32);
      return;
    }

    const scale = 110;
    const ox = 140;
    const oy = 190;
    const corners = [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ] as const;
    const projected = corners.map(([x, y, z]) => projectPoint(x, y, z, scale, ox, oy));
    const edges = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ] as const;

    context.strokeStyle = '#475569';
    context.lineWidth = 1.2;
    for (const [start, end] of edges) {
      context.beginPath();
      context.moveTo(projected[start].x, projected[start].y);
      context.lineTo(projected[end].x, projected[end].y);
      context.stroke();
    }

    const axisOrigin = projectPoint(0, 0, 0, scale, ox, oy);
    const axes = [
      { label: 'x', point: projectPoint(1.14, 0, 0, scale, ox, oy), color: '#60a5fa' },
      { label: 'y', point: projectPoint(0, 1.14, 0, scale, ox, oy), color: '#34d399' },
      { label: 'z', point: projectPoint(0, 0, 1.14, scale, ox, oy), color: '#facc15' },
    ];
    for (const axis of axes) {
      context.strokeStyle = axis.color;
      context.fillStyle = axis.color;
      context.beginPath();
      context.moveTo(axisOrigin.x, axisOrigin.y);
      context.lineTo(axis.point.x, axis.point.y);
      context.stroke();
      context.fillText(axis.label, axis.point.x + 4, axis.point.y + 4);
    }

    const sortedAtoms = [...atoms].sort((a, b) => a.z - b.z);
    for (const atom of sortedAtoms) {
      const point = projectPoint(atom.x, atom.y, atom.z, scale, ox, oy);
      const radius = Math.max(5, Math.min(12, 4 + Math.sqrt(atom.Z) * 0.9));
      context.beginPath();
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
      context.fillStyle = elementColor(atom.element);
      context.globalAlpha = 0.72 + atom.z * 0.25;
      context.fill();
      context.globalAlpha = 1;
      context.strokeStyle = '#e5e7eb';
      context.lineWidth = 1;
      context.stroke();
      context.fillStyle = '#f8fafc';
      context.font = '10px sans-serif';
      context.textAlign = 'center';
      context.fillText(atom.element, point.x, point.y + 3);
    }

    context.textAlign = 'left';
    context.fillStyle = '#cbd5e1';
    context.font = '12px sans-serif';
    context.fillText(`a = ${latticeConstantAngstrom.toPrecision(4)} A`, 12, 20);
    context.fillText(`zone axis [${zoneAxis}]`, 12, 38);
    context.fillText('fractional coordinates', 12, 56);
  }, [atoms, latticeConstantAngstrom, zoneAxis]);

  return (
    <section className="unit-cell-panel">
      <h2>Unit cell</h2>
      <canvas ref={canvasRef} className="unit-cell-canvas" />
      <div className="unit-cell-legend">
        {uniqueElements.map((atom) => (
          <span key={atom.element}>
            <i style={{ background: elementColor(atom.element) }} />
            {atom.element} Z={atom.Z}
          </span>
        ))}
      </div>
    </section>
  );
}
