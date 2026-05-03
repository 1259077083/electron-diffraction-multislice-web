import type { AtomPositionAngstrom } from './crystal';
import { modulo } from '../utils/math';

export interface AtomicGaussianParameters {
  amplitude: number;
  sigmaAngstrom: number;
}

export function gaussianPotentialParameters(Z: number): AtomicGaussianParameters {
  return {
    amplitude: 0.022 * Z ** 0.9,
    sigmaAngstrom: 0.16 + 0.012 * Math.sqrt(Z),
  };
}

export interface PotentialSliceInput {
  size: number;
  pixelSizeAngstrom: number;
  atoms: AtomPositionAngstrom[];
  zStartAngstrom: number;
  zEndAngstrom: number;
  potentialStrengthScale: number;
}

export function buildProjectedPotentialSlice(input: PotentialSliceInput): Float64Array {
  const {
    size,
    pixelSizeAngstrom,
    atoms,
    zStartAngstrom,
    zEndAngstrom,
    potentialStrengthScale,
  } = input;
  const field = new Float64Array(size * size);
  const boxLengthAngstrom = size * pixelSizeAngstrom;

  for (const atom of atoms) {
    if (atom.zAngstrom < zStartAngstrom || atom.zAngstrom >= zEndAngstrom) {
      continue;
    }
    const { amplitude, sigmaAngstrom } = gaussianPotentialParameters(atom.Z);
    const scaledAmplitude = amplitude * potentialStrengthScale;
    const radiusPixels = Math.max(2, Math.ceil((4 * sigmaAngstrom) / pixelSizeAngstrom));
    const cx = modulo(atom.xAngstrom, boxLengthAngstrom) / pixelSizeAngstrom;
    const cy = modulo(atom.yAngstrom, boxLengthAngstrom) / pixelSizeAngstrom;
    const ixCenter = Math.round(cx);
    const iyCenter = Math.round(cy);
    const twoSigma2 = 2 * sigmaAngstrom * sigmaAngstrom;

    for (let dy = -radiusPixels; dy <= radiusPixels; dy += 1) {
      const yIndex = modulo(iyCenter + dy, size);
      const yAngstrom = yIndex * pixelSizeAngstrom;
      const rawDyAngstrom = yAngstrom - atom.yAngstrom;
      const wrappedDyAngstrom =
        rawDyAngstrom - Math.round(rawDyAngstrom / boxLengthAngstrom) * boxLengthAngstrom;
      for (let dx = -radiusPixels; dx <= radiusPixels; dx += 1) {
        const xIndex = modulo(ixCenter + dx, size);
        const xAngstrom = xIndex * pixelSizeAngstrom;
        const rawDxAngstrom = xAngstrom - atom.xAngstrom;
        const wrappedDxAngstrom =
          rawDxAngstrom - Math.round(rawDxAngstrom / boxLengthAngstrom) * boxLengthAngstrom;
        const r2 = wrappedDxAngstrom * wrappedDxAngstrom + wrappedDyAngstrom * wrappedDyAngstrom;
        field[yIndex * size + xIndex] += scaledAmplitude * Math.exp(-r2 / twoSigma2);
      }
    }
  }

  return field;
}
