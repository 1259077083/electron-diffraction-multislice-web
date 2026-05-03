import { forwardRef, useEffect, useRef } from 'react';
import { fieldToImageData } from '../utils/colormap';
import type { ColormapName } from '../physics/multislice';

interface FieldCanvasProps {
  title: string;
  field: Float64Array | null;
  size: number;
  colormap: ColormapName;
  normalize: boolean;
  logAlpha?: number;
  cutoff?: number;
  symmetric?: boolean;
  hideCenter?: boolean;
  className?: string;
}

export const FieldCanvas = forwardRef<HTMLCanvasElement, FieldCanvasProps>(
  (
    {
      title,
      field,
      size,
      colormap,
      normalize,
      logAlpha = 0,
      cutoff = 1,
      symmetric = false,
      hideCenter = false,
      className = '',
    },
    forwardedRef,
  ) => {
    const internalRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
      const canvas = internalRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) return;
      canvas.width = size;
      canvas.height = size;
      context.clearRect(0, 0, size, size);
      if (!field) {
        context.fillStyle = '#111827';
        context.fillRect(0, 0, size, size);
        return;
      }
      const imageData = fieldToImageData({
        field,
        size,
        colormap,
        normalize,
        logAlpha,
        cutoff,
        symmetric,
        hideCenter,
      });
      context.putImageData(imageData, 0, 0);
    }, [field, size, colormap, normalize, logAlpha, cutoff, symmetric, hideCenter]);

    return (
      <div className={`canvas-panel ${className}`}>
        <div className="canvas-title">{title}</div>
        <canvas
          ref={(node) => {
            internalRef.current = node;
            if (typeof forwardedRef === 'function') forwardedRef(node);
            else if (forwardedRef) forwardedRef.current = node;
          }}
          className="field-canvas"
        />
      </div>
    );
  },
);

FieldCanvas.displayName = 'FieldCanvas';
