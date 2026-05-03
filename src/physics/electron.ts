import {
  ANGSTROM_PER_METER,
  ELECTRON_MASS_KG,
  ELEMENTARY_CHARGE_C,
  PLANCK_CONSTANT_J_S,
  SPEED_OF_LIGHT_M_PER_S,
} from './constants';

export function electronWavelengthAngstrom(acceleratingVoltageKv: number): number {
  const voltageVolts = acceleratingVoltageKv * 1000;
  const restEnergyJ = ELECTRON_MASS_KG * SPEED_OF_LIGHT_M_PER_S ** 2;
  const kineticEnergyJ = ELEMENTARY_CHARGE_C * voltageVolts;
  const momentum = Math.sqrt(
    kineticEnergyJ * (kineticEnergyJ + 2 * restEnergyJ),
  ) / SPEED_OF_LIGHT_M_PER_S;
  return (PLANCK_CONSTANT_J_S / momentum) * ANGSTROM_PER_METER;
}

export function interactionConstantApproxRadPerPotentialAngstrom(
  acceleratingVoltageKv: number,
): number {
  const lambdaAngstrom = electronWavelengthAngstrom(acceleratingVoltageKv);
  // Educational approximation: the Gaussian potential in this app is arbitrary
  // rather than electrostatic volts, so this scale is tuned for visible phase
  // contrast while preserving the multislice transmission structure.
  return 0.045 * (lambdaAngstrom / electronWavelengthAngstrom(200));
}
