import { describe, expect, it } from 'vitest';
import { DEFAULT_CUSTOM_ATOMS_JSON } from '../src/physics/constants';
import { runMultisliceSync, type SimulationParameters } from '../src/physics/multislice';

function baseParams(): SimulationParameters {
  return {
    structurePreset: 'simple-cubic',
    customAtomsJson: DEFAULT_CUSTOM_ATOMS_JSON,
    latticeConstantAngstrom: 3,
    repeats: { nx: 2, ny: 2, nz: 2 },
    zoneAxis: '001',
    acceleratingVoltageKv: 200,
    beamTiltKxCyclesPerAngstrom: 0,
    beamTiltKyCyclesPerAngstrom: 0,
    convergenceSemiAngleMrad: 0,
    defocusNm: 0,
    gridSize: 32,
    pixelSizeAngstrom: 0.2,
    sampleThicknessNm: 1,
    sliceThicknessAngstrom: 1,
    potentialStrengthScale: 0,
    absorptionFactor: 0,
    thermalVibrationStdAngstrom: 0,
    randomDisplacementStdAngstrom: 0,
    randomSeed: 1,
    diffractionLogAlpha: 0.001,
    intensityCutoff: 1,
    showCentralBeam: true,
    colormap: 'grayscale',
    normalizeDisplay: true,
    useLogDiffraction: true,
    runMode: 'fast',
  };
}

function maxIndex(values: Float64Array): number {
  let index = 0;
  let max = -Infinity;
  for (let i = 0; i < values.length; i += 1) {
    if (values[i] > max) {
      max = values[i];
      index = i;
    }
  }
  return index;
}

describe('multislice', () => {
  it('keeps a plane wave concentrated in the central beam when potential is zero', () => {
    const params = baseParams();
    const result = runMultisliceSync(params);
    const center = (params.gridSize / 2) * params.gridSize + params.gridSize / 2;
    expect(maxIndex(result.diffractionIntensity)).toBe(center);
    expect(result.diffractionIntensity[center]).toBeGreaterThan(1e5);
  });

  it('moves the central beam when a grid-aligned beam tilt is applied', () => {
    const params = baseParams();
    const dq = 1 / (params.gridSize * params.pixelSizeAngstrom);
    params.beamTiltKxCyclesPerAngstrom = dq;
    const result = runMultisliceSync(params);
    const peak = maxIndex(result.diffractionIntensity);
    const peakX = peak % params.gridSize;
    const peakY = Math.floor(peak / params.gridSize);
    expect(peakX).toBe(params.gridSize / 2 + 1);
    expect(peakY).toBe(params.gridSize / 2);
  });

  it('changes the diffraction distribution when thickness increases with nonzero potential', () => {
    const thin = baseParams();
    thin.potentialStrengthScale = 1;
    thin.sampleThicknessNm = 0.5;
    const thick = { ...thin, sampleThicknessNm: 3 };
    const thinResult = runMultisliceSync(thin);
    const thickResult = runMultisliceSync(thick);
    const center = (thin.gridSize / 2) * thin.gridSize + thin.gridSize / 2;
    expect(thickResult.diffractionIntensity[center]).not.toBeCloseTo(
      thinResult.diffractionIntensity[center],
      2,
    );
  });
});
