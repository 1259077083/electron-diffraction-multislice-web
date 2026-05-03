import { forwardRef, useMemo, useState } from 'react';
import { FieldCanvas } from './FieldCanvas';
import type { ColormapName } from '../physics/multislice';
import { formatNumber } from '../utils/math';

interface DiffractionCanvasProps {
  field: Float64Array | null;
  size: number;
  pixelSizeAngstrom: number;
  colormap: ColormapName;
  normalize: boolean;
  logAlpha: number;
  cutoff: number;
  showCentralBeam: boolean;
}

interface HoverState {
  x: number;
  y: number;
  intensity: number;
  kx: number;
  ky: number;
}

export const DiffractionCanvas = forwardRef<HTMLCanvasElement, DiffractionCanvasProps>(
  (
    {
      field,
      size,
      pixelSizeAngstrom,
      colormap,
      normalize,
      logAlpha,
      cutoff,
      showCentralBeam,
    },
    ref,
  ) => {
    const [hover, setHover] = useState<HoverState | null>(null);
    const dq = useMemo(() => 1 / (size * pixelSizeAngstrom), [size, pixelSizeAngstrom]);

    return (
      <div
        className="diffraction-wrap"
        onMouseMove={(event) => {
          if (!field) return;
          const target = event.currentTarget.querySelector('canvas');
          if (!target) return;
          const rect = target.getBoundingClientRect();
          const x = Math.floor(((event.clientX - rect.left) / rect.width) * size);
          const y = Math.floor(((event.clientY - rect.top) / rect.height) * size);
          if (x < 0 || y < 0 || x >= size || y >= size) {
            setHover(null);
            return;
          }
          setHover({
            x,
            y,
            intensity: field[y * size + x],
            kx: (x - size / 2) * dq,
            ky: (y - size / 2) * dq,
          });
        }}
        onMouseLeave={() => setHover(null)}
      >
        <FieldCanvas
          ref={ref}
          title="Diffraction pattern"
          field={field}
          size={size}
          colormap={colormap}
          normalize={normalize}
          logAlpha={logAlpha}
          cutoff={cutoff}
          hideCenter={!showCentralBeam}
          className="diffraction-panel"
        />
        {hover && (
          <div className="hover-readout">
            <span>
              px ({hover.x}, {hover.y})
            </span>
            <span>
              k ({formatNumber(hover.kx, 3)}, {formatNumber(hover.ky, 3)}) 1/A
            </span>
            <span>I {formatNumber(hover.intensity, 3)}</span>
          </div>
        )}
      </div>
    );
  },
);

DiffractionCanvas.displayName = 'DiffractionCanvas';
