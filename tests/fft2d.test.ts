import { describe, expect, it } from 'vitest';
import { fft2d } from '../src/physics/fft2d';

describe('fft2d', () => {
  it('recovers an arbitrary complex array after FFT and IFFT', () => {
    const size = 8;
    const real = new Float64Array(size * size);
    const imag = new Float64Array(size * size);
    const originalReal = new Float64Array(size * size);
    const originalImag = new Float64Array(size * size);

    for (let i = 0; i < real.length; i += 1) {
      real[i] = Math.sin(i * 0.17) + Math.cos(i * 0.07);
      imag[i] = Math.cos(i * 0.13) * 0.25;
      originalReal[i] = real[i];
      originalImag[i] = imag[i];
    }

    fft2d(real, imag, size, false);
    fft2d(real, imag, size, true);

    for (let i = 0; i < real.length; i += 1) {
      expect(real[i]).toBeCloseTo(originalReal[i], 10);
      expect(imag[i]).toBeCloseTo(originalImag[i], 10);
    }
  });
});
