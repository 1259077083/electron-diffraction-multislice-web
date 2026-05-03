import { modulo } from '../utils/math';

export type StructurePreset = 'simple-cubic' | 'bcc' | 'fcc' | 'spinel-like' | 'custom';
export type ZoneAxis = '001' | '011' | '111';

export interface AtomSite {
  element: string;
  Z: number;
  x: number;
  y: number;
  z: number;
}

export interface AtomPositionAngstrom {
  element: string;
  Z: number;
  xAngstrom: number;
  yAngstrom: number;
  zAngstrom: number;
}

export interface UnitCellRepeats {
  nx: number;
  ny: number;
  nz: number;
}

export function getPresetAtoms(preset: StructurePreset): AtomSite[] {
  if (preset === 'bcc') {
    return [
      { element: 'Fe', Z: 26, x: 0, y: 0, z: 0 },
      { element: 'Fe', Z: 26, x: 0.5, y: 0.5, z: 0.5 },
    ];
  }

  if (preset === 'fcc') {
    return [
      { element: 'Ni', Z: 28, x: 0, y: 0, z: 0 },
      { element: 'Ni', Z: 28, x: 0, y: 0.5, z: 0.5 },
      { element: 'Ni', Z: 28, x: 0.5, y: 0, z: 0.5 },
      { element: 'Ni', Z: 28, x: 0.5, y: 0.5, z: 0 },
    ];
  }

  if (preset === 'spinel-like') {
    return [
      { element: 'A', Z: 12, x: 0.125, y: 0.125, z: 0.125 },
      { element: 'A', Z: 12, x: 0.625, y: 0.625, z: 0.625 },
      { element: 'B', Z: 13, x: 0.5, y: 0.5, z: 0.5 },
      { element: 'B', Z: 13, x: 0.5, y: 0, z: 0 },
      { element: 'B', Z: 13, x: 0, y: 0.5, z: 0 },
      { element: 'B', Z: 13, x: 0, y: 0, z: 0.5 },
      { element: 'O', Z: 8, x: 0.255, y: 0.255, z: 0.255 },
      { element: 'O', Z: 8, x: 0.745, y: 0.745, z: 0.745 },
      { element: 'O', Z: 8, x: 0.255, y: 0.745, z: 0.745 },
      { element: 'O', Z: 8, x: 0.745, y: 0.255, z: 0.255 },
      { element: 'O', Z: 8, x: 0.745, y: 0.255, z: 0.745 },
      { element: 'O', Z: 8, x: 0.255, y: 0.745, z: 0.255 },
      { element: 'O', Z: 8, x: 0.745, y: 0.745, z: 0.255 },
      { element: 'O', Z: 8, x: 0.255, y: 0.255, z: 0.745 },
    ];
  }

  return [{ element: 'Si', Z: 14, x: 0, y: 0, z: 0 }];
}

export function parseCustomAtoms(jsonText: string): AtomSite[] {
  const parsed = JSON.parse(jsonText) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error('Custom atoms JSON must be an array.');
  }
  return parsed.map((item, index) => {
    const atom = item as Partial<AtomSite>;
    if (
      typeof atom.element !== 'string' ||
      typeof atom.Z !== 'number' ||
      typeof atom.x !== 'number' ||
      typeof atom.y !== 'number' ||
      typeof atom.z !== 'number'
    ) {
      throw new Error(`Atom ${index + 1} must include element, Z, x, y, and z.`);
    }
    return {
      element: atom.element,
      Z: Math.max(1, atom.Z),
      x: modulo(atom.x, 1),
      y: modulo(atom.y, 1),
      z: modulo(atom.z, 1),
    };
  });
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function gaussianRandom(rand: () => number): number {
  const u1 = Math.max(rand(), Number.EPSILON);
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function expandAtomsToSample(params: {
  atoms: AtomSite[];
  latticeConstantAngstrom: number;
  repeats: UnitCellRepeats;
  sampleThicknessAngstrom: number;
  randomDisplacementStdAngstrom: number;
  randomSeed: number;
}): AtomPositionAngstrom[] {
  const {
    atoms,
    latticeConstantAngstrom,
    repeats,
    sampleThicknessAngstrom,
    randomDisplacementStdAngstrom,
    randomSeed,
  } = params;
  const rand = seededRandom(randomSeed);
  const effectiveNz = Math.max(
    repeats.nz,
    Math.ceil(sampleThicknessAngstrom / latticeConstantAngstrom),
  );
  const expanded: AtomPositionAngstrom[] = [];

  for (let iz = 0; iz < effectiveNz; iz += 1) {
    for (let iy = 0; iy < repeats.ny; iy += 1) {
      for (let ix = 0; ix < repeats.nx; ix += 1) {
        for (const atom of atoms) {
          let xAngstrom = (ix + atom.x) * latticeConstantAngstrom;
          let yAngstrom = (iy + atom.y) * latticeConstantAngstrom;
          let zAngstrom = (iz + atom.z) * latticeConstantAngstrom;
          if (randomDisplacementStdAngstrom > 0) {
            xAngstrom += gaussianRandom(rand) * randomDisplacementStdAngstrom;
            yAngstrom += gaussianRandom(rand) * randomDisplacementStdAngstrom;
            zAngstrom += gaussianRandom(rand) * randomDisplacementStdAngstrom;
          }
          if (zAngstrom >= 0 && zAngstrom < sampleThicknessAngstrom) {
            expanded.push({ element: atom.element, Z: atom.Z, xAngstrom, yAngstrom, zAngstrom });
          }
        }
      }
    }
  }

  return expanded;
}
