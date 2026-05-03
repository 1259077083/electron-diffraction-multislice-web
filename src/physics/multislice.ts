import { abs2, phase, type ComplexField } from './complex';
import { expandAtomsToSample, getPresetAtoms, parseCustomAtoms, type AtomSite, type StructurePreset, type UnitCellRepeats, type ZoneAxis } from './crystal';
import { electronWavelengthAngstrom, interactionConstantApproxRadPerPotentialAngstrom } from './electron';
import { fft2d, fftshiftScalar, frequencyCoordinateCyclesPerAngstrom } from './fft2d';
import { buildProjectedPotentialSlice } from './potential';

export type ColormapName = 'grayscale' | 'inferno' | 'blue-white';
export type RunMode = 'fast' | 'animation';

export interface SimulationParameters {
  structurePreset: StructurePreset;
  customAtomsJson: string;
  latticeConstantAngstrom: number;
  repeats: UnitCellRepeats;
  zoneAxis: ZoneAxis;
  acceleratingVoltageKv: number;
  beamTiltKxCyclesPerAngstrom: number;
  beamTiltKyCyclesPerAngstrom: number;
  convergenceSemiAngleMrad: number;
  defocusNm: number;
  gridSize: number;
  pixelSizeAngstrom: number;
  sampleThicknessNm: number;
  sliceThicknessAngstrom: number;
  potentialStrengthScale: number;
  absorptionFactor: number;
  thermalVibrationStdAngstrom: number;
  randomDisplacementStdAngstrom: number;
  randomSeed: number;
  diffractionLogAlpha: number;
  intensityCutoff: number;
  showCentralBeam: boolean;
  colormap: ColormapName;
  normalizeDisplay: boolean;
  useLogDiffraction: boolean;
  runMode: RunMode;
}

export interface SimulationSummary {
  electronWavelengthAngstrom: number;
  numberOfSlices: number;
  totalThicknessAngstrom: number;
  totalThicknessNm: number;
  gridSize: number;
  pixelSizeAngstrom: number;
  maxDiffractionIntensity: number;
  totalDiffractionIntensity: number;
  runtimeMs: number;
  currentSlice: number;
}

export interface SimulationState {
  params: SimulationParameters;
  atoms: ReturnType<typeof expandAtomsToSample>;
  wave: ComplexField;
  projectedPotential: Float64Array;
  sliceIndex: number;
  numberOfSlices: number;
  dzAngstrom: number;
  lambdaAngstrom: number;
  startedAtMs: number;
}

export interface SimulationResult {
  diffractionIntensity: Float64Array;
  exitIntensity: Float64Array;
  exitPhase: Float64Array;
  projectedPotential: Float64Array;
  summary: SimulationSummary;
}

export function resolveAtomSites(params: SimulationParameters): AtomSite[] {
  if (params.structurePreset === 'custom') {
    return parseCustomAtoms(params.customAtomsJson);
  }
  return getPresetAtoms(params.structurePreset);
}

export function numberOfSlices(params: SimulationParameters): number {
  const totalThicknessAngstrom = params.sampleThicknessNm * 10;
  return Math.max(1, Math.ceil(totalThicknessAngstrom / params.sliceThicknessAngstrom));
}

export function createInitialWave(params: SimulationParameters): ComplexField {
  const size = params.gridSize;
  const real = new Float64Array(size * size);
  const imag = new Float64Array(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const xAngstrom = x * params.pixelSizeAngstrom;
      const yAngstrom = y * params.pixelSizeAngstrom;
      const theta =
        2 *
        Math.PI *
        (params.beamTiltKxCyclesPerAngstrom * xAngstrom +
          params.beamTiltKyCyclesPerAngstrom * yAngstrom);
      const index = y * size + x;
      real[index] = Math.cos(theta);
      imag[index] = Math.sin(theta);
    }
  }
  return { real, imag };
}

export function createSimulationState(params: SimulationParameters): SimulationState {
  const sampleThicknessAngstrom = params.sampleThicknessNm * 10;
  const atoms = expandAtomsToSample({
    atoms: resolveAtomSites(params),
    latticeConstantAngstrom: params.latticeConstantAngstrom,
    repeats: params.repeats,
    sampleThicknessAngstrom,
    randomDisplacementStdAngstrom:
      params.randomDisplacementStdAngstrom + params.thermalVibrationStdAngstrom,
    randomSeed: params.randomSeed,
  });
  return {
    params,
    atoms,
    wave: createInitialWave(params),
    projectedPotential: new Float64Array(params.gridSize * params.gridSize),
    sliceIndex: 0,
    numberOfSlices: numberOfSlices(params),
    dzAngstrom: params.sliceThicknessAngstrom,
    lambdaAngstrom: electronWavelengthAngstrom(params.acceleratingVoltageKv),
    startedAtMs: performance.now(),
  };
}

function applyTransmission(
  wave: ComplexField,
  potential: Float64Array,
  params: SimulationParameters,
  dzAngstrom: number,
): void {
  const sigmaInteraction = interactionConstantApproxRadPerPotentialAngstrom(
    params.acceleratingVoltageKv,
  );
  for (let i = 0; i < potential.length; i += 1) {
    // Transmission function: psi' = psi * exp(i sigma V_slice dz).
    // V_slice is a simplified Gaussian projected potential in arbitrary
    // teaching units, so sigma is an educational interaction scale.
    const theta = sigmaInteraction * potential[i] * dzAngstrom;
    const attenuation = Math.exp(-params.absorptionFactor * potential[i] * dzAngstrom);
    const c = Math.cos(theta) * attenuation;
    const s = Math.sin(theta) * attenuation;
    const re = wave.real[i];
    const im = wave.imag[i];
    wave.real[i] = re * c - im * s;
    wave.imag[i] = re * s + im * c;
  }
}

function applyFresnelPropagation(
  wave: ComplexField,
  size: number,
  pixelSizeAngstrom: number,
  lambdaAngstrom: number,
  dzAngstrom: number,
): void {
  fft2d(wave.real, wave.imag, size, false);
  for (let y = 0; y < size; y += 1) {
    const ky = frequencyCoordinateCyclesPerAngstrom(y, size, pixelSizeAngstrom);
    for (let x = 0; x < size; x += 1) {
      const kx = frequencyCoordinateCyclesPerAngstrom(x, size, pixelSizeAngstrom);
      // Fresnel propagator in reciprocal space:
      // P(kx, ky) = exp(-i pi lambda dz (kx^2 + ky^2)).
      const theta = -Math.PI * lambdaAngstrom * dzAngstrom * (kx * kx + ky * ky);
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const index = y * size + x;
      const re = wave.real[index];
      const im = wave.imag[index];
      wave.real[index] = re * c - im * s;
      wave.imag[index] = re * s + im * c;
    }
  }
  fft2d(wave.real, wave.imag, size, true);
}

export function stepSimulationState(state: SimulationState): Float64Array | null {
  if (state.sliceIndex >= state.numberOfSlices) {
    return null;
  }
  const { params } = state;
  const zStartAngstrom = state.sliceIndex * state.dzAngstrom;
  const zEndAngstrom = zStartAngstrom + state.dzAngstrom;
  const potential = buildProjectedPotentialSlice({
    size: params.gridSize,
    pixelSizeAngstrom: params.pixelSizeAngstrom,
    atoms: state.atoms,
    zStartAngstrom,
    zEndAngstrom,
    potentialStrengthScale: params.potentialStrengthScale,
  });

  for (let i = 0; i < potential.length; i += 1) {
    state.projectedPotential[i] += potential[i];
  }
  applyTransmission(state.wave, potential, params, state.dzAngstrom);
  applyFresnelPropagation(
    state.wave,
    params.gridSize,
    params.pixelSizeAngstrom,
    state.lambdaAngstrom,
    state.dzAngstrom,
  );
  state.sliceIndex += 1;
  return potential;
}

export function diffractionFromWave(wave: ComplexField, size: number): Float64Array {
  const real = new Float64Array(wave.real);
  const imag = new Float64Array(wave.imag);
  fft2d(real, imag, size, false);
  const intensity = new Float64Array(size * size);
  for (let i = 0; i < intensity.length; i += 1) {
    intensity[i] = abs2(real[i], imag[i]);
  }
  return fftshiftScalar(intensity, size);
}

export function finalizeSimulationState(state: SimulationState): SimulationResult {
  const size = state.params.gridSize;
  const exitIntensity = new Float64Array(size * size);
  const exitPhase = new Float64Array(size * size);
  for (let i = 0; i < exitIntensity.length; i += 1) {
    exitIntensity[i] = abs2(state.wave.real[i], state.wave.imag[i]);
    exitPhase[i] = phase(state.wave.real[i], state.wave.imag[i]);
  }
  const diffractionIntensity = diffractionFromWave(state.wave, size);
  let maxDiffractionIntensity = 0;
  let totalDiffractionIntensity = 0;
  for (const value of diffractionIntensity) {
    maxDiffractionIntensity = Math.max(maxDiffractionIntensity, value);
    totalDiffractionIntensity += value;
  }

  return {
    diffractionIntensity,
    exitIntensity,
    exitPhase,
    projectedPotential: new Float64Array(state.projectedPotential),
    summary: {
      electronWavelengthAngstrom: state.lambdaAngstrom,
      numberOfSlices: state.numberOfSlices,
      totalThicknessAngstrom: state.params.sampleThicknessNm * 10,
      totalThicknessNm: state.params.sampleThicknessNm,
      gridSize: size,
      pixelSizeAngstrom: state.params.pixelSizeAngstrom,
      maxDiffractionIntensity,
      totalDiffractionIntensity,
      runtimeMs: performance.now() - state.startedAtMs,
      currentSlice: state.sliceIndex,
    },
  };
}

export function runMultisliceSync(params: SimulationParameters): SimulationResult {
  const state = createSimulationState(params);
  while (state.sliceIndex < state.numberOfSlices) {
    stepSimulationState(state);
  }
  return finalizeSimulationState(state);
}
