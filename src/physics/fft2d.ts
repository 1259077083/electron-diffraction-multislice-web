export function assertPowerOfTwo(size: number): void {
  if (size < 2 || (size & (size - 1)) !== 0) {
    throw new Error(`FFT grid size must be a power of two, received ${size}.`);
  }
}

function bitReverse(real: Float64Array, imag: Float64Array): void {
  const n = real.length;
  let j = 0;
  for (let i = 1; i < n; i += 1) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j ^= bit;
    if (i < j) {
      const tr = real[i];
      const ti = imag[i];
      real[i] = real[j];
      imag[i] = imag[j];
      real[j] = tr;
      imag[j] = ti;
    }
  }
}

export function fft1d(
  real: Float64Array,
  imag: Float64Array,
  inverse = false,
): void {
  const n = real.length;
  assertPowerOfTwo(n);
  bitReverse(real, imag);

  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const sign = inverse ? 1 : -1;
    const theta = (sign * 2 * Math.PI) / size;
    const wStepRe = Math.cos(theta);
    const wStepIm = Math.sin(theta);

    for (let start = 0; start < n; start += size) {
      let wRe = 1;
      let wIm = 0;
      for (let k = 0; k < half; k += 1) {
        const even = start + k;
        const odd = even + half;
        const oddRe = real[odd] * wRe - imag[odd] * wIm;
        const oddIm = real[odd] * wIm + imag[odd] * wRe;
        real[odd] = real[even] - oddRe;
        imag[odd] = imag[even] - oddIm;
        real[even] += oddRe;
        imag[even] += oddIm;

        const nextRe = wRe * wStepRe - wIm * wStepIm;
        wIm = wRe * wStepIm + wIm * wStepRe;
        wRe = nextRe;
      }
    }
  }

  if (inverse) {
    for (let i = 0; i < n; i += 1) {
      real[i] /= n;
      imag[i] /= n;
    }
  }
}

export function fft2d(
  real: Float64Array,
  imag: Float64Array,
  size: number,
  inverse = false,
): void {
  assertPowerOfTwo(size);
  if (real.length !== size * size || imag.length !== size * size) {
    throw new Error('FFT arrays must have N x N elements.');
  }

  const rowRe = new Float64Array(size);
  const rowIm = new Float64Array(size);
  const colRe = new Float64Array(size);
  const colIm = new Float64Array(size);

  // 2D FFT is implemented as standard row-column decomposition:
  // first transform every row, then every column.
  for (let y = 0; y < size; y += 1) {
    const offset = y * size;
    for (let x = 0; x < size; x += 1) {
      rowRe[x] = real[offset + x];
      rowIm[x] = imag[offset + x];
    }
    fft1d(rowRe, rowIm, inverse);
    for (let x = 0; x < size; x += 1) {
      real[offset + x] = rowRe[x];
      imag[offset + x] = rowIm[x];
    }
  }

  for (let x = 0; x < size; x += 1) {
    for (let y = 0; y < size; y += 1) {
      const index = y * size + x;
      colRe[y] = real[index];
      colIm[y] = imag[index];
    }
    fft1d(colRe, colIm, inverse);
    for (let y = 0; y < size; y += 1) {
      const index = y * size + x;
      real[index] = colRe[y];
      imag[index] = colIm[y];
    }
  }
}

export function fftshiftScalar(values: Float64Array, size: number): Float64Array {
  const shifted = new Float64Array(values.length);
  const half = size >> 1;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const sx = (x + half) % size;
      const sy = (y + half) % size;
      shifted[y * size + x] = values[sy * size + sx];
    }
  }
  return shifted;
}

export function frequencyCoordinateCyclesPerAngstrom(
  index: number,
  size: number,
  pixelSizeAngstrom: number,
): number {
  const shiftedIndex = index < size / 2 ? index : index - size;
  return shiftedIndex / (size * pixelSizeAngstrom);
}
