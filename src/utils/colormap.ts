import { clamp } from './math';
import type { ColormapName } from '../physics/multislice';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function interpolateStops(stops: Rgb[], t: number): Rgb {
  const scaled = clamp(t, 0, 1) * (stops.length - 1);
  const index = Math.min(stops.length - 2, Math.floor(scaled));
  const localT = scaled - index;
  return {
    r: Math.round(lerp(stops[index].r, stops[index + 1].r, localT)),
    g: Math.round(lerp(stops[index].g, stops[index + 1].g, localT)),
    b: Math.round(lerp(stops[index].b, stops[index + 1].b, localT)),
  };
}

export function colorForValue(t: number, colormap: ColormapName): Rgb {
  const value = clamp(t, 0, 1);
  if (colormap === 'blue-white') {
    return interpolateStops(
      [
        { r: 4, g: 23, b: 74 },
        { r: 27, g: 117, b: 187 },
        { r: 205, g: 230, b: 255 },
        { r: 255, g: 255, b: 255 },
      ],
      value,
    );
  }
  if (colormap === 'inferno') {
    return interpolateStops(
      [
        { r: 0, g: 0, b: 4 },
        { r: 40, g: 11, b: 84 },
        { r: 101, g: 21, b: 110 },
        { r: 159, g: 42, b: 99 },
        { r: 212, g: 72, b: 66 },
        { r: 245, g: 125, b: 21 },
        { r: 252, g: 194, b: 53 },
        { r: 252, g: 255, b: 164 },
      ],
      value,
    );
  }
  const gray = Math.round(value * 255);
  return { r: gray, g: gray, b: gray };
}

export function fieldToImageData(input: {
  field: Float64Array;
  size: number;
  colormap: ColormapName;
  normalize: boolean;
  logAlpha?: number;
  cutoff?: number;
  symmetric?: boolean;
  hideCenter?: boolean;
}): ImageData {
  const { field, size, colormap, normalize, logAlpha = 0, cutoff = 1, symmetric = false } = input;
  const data = new Uint8ClampedArray(size * size * 4);
  let min = Infinity;
  let max = -Infinity;
  const transformed = new Float64Array(field.length);
  const center = Math.floor(size / 2);

  for (let i = 0; i < field.length; i += 1) {
    let value = field[i];
    if (logAlpha > 0) {
      value = Math.log1p(logAlpha * Math.max(0, value));
    }
    transformed[i] = value;
    if (Number.isFinite(value)) {
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }

  if (symmetric) {
    const limit = Math.max(Math.abs(min), Math.abs(max)) || 1;
    min = -limit;
    max = limit;
  }

  if (!normalize) {
    min = symmetric ? -Math.PI : 0;
    max = symmetric ? Math.PI : Math.max(1, max);
  }

  const span = max - min || 1;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const sourceIndex = y * size + x;
      let value = transformed[sourceIndex];
      if (input.hideCenter && Math.abs(x - center) <= 1 && Math.abs(y - center) <= 1) {
        value = min;
      }
      let t = (value - min) / span;
      t = clamp(t, 0, cutoff);
      t = cutoff > 0 ? t / cutoff : t;
      const color = colorForValue(t, colormap);
      const targetIndex = sourceIndex * 4;
      data[targetIndex] = color.r;
      data[targetIndex + 1] = color.g;
      data[targetIndex + 2] = color.b;
      data[targetIndex + 3] = 255;
    }
  }
  return new ImageData(data, size, size);
}
