import { forwardRef } from 'react';
import { FieldCanvas } from './FieldCanvas';
import type { ColormapName } from '../physics/multislice';

interface PotentialCanvasProps {
  field: Float64Array | null;
  size: number;
  colormap: ColormapName;
  normalize: boolean;
}

export const PotentialCanvas = forwardRef<HTMLCanvasElement, PotentialCanvasProps>(
  ({ field, size, colormap, normalize }, ref) => (
    <FieldCanvas
      ref={ref}
      title="Projected potential"
      field={field}
      size={size}
      colormap={colormap}
      normalize={normalize}
    />
  ),
);

PotentialCanvas.displayName = 'PotentialCanvas';
