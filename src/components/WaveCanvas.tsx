import { forwardRef } from 'react';
import { FieldCanvas } from './FieldCanvas';
import type { ColormapName } from '../physics/multislice';

interface WaveCanvasProps {
  intensity: Float64Array | null;
  phase: Float64Array | null;
  size: number;
  colormap: ColormapName;
  normalize: boolean;
}

export const WaveCanvas = forwardRef<HTMLCanvasElement, WaveCanvasProps>(
  ({ intensity, phase, size, colormap, normalize }, ref) => (
    <div className="wave-stack">
      <FieldCanvas
        ref={ref}
        title="Exit wave intensity"
        field={intensity}
        size={size}
        colormap={colormap}
        normalize={normalize}
      />
      <FieldCanvas
        title="Exit wave phase"
        field={phase}
        size={size}
        colormap="blue-white"
        normalize={normalize}
        symmetric
      />
    </div>
  ),
);

WaveCanvas.displayName = 'WaveCanvas';
