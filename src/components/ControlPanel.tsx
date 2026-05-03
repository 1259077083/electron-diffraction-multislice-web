import type { Dispatch, SetStateAction } from 'react';
import { DEFAULT_CUSTOM_ATOMS_JSON } from '../physics/constants';
import { getPresetAtoms, type StructurePreset, type ZoneAxis } from '../physics/crystal';
import type { ColormapName, RunMode, SimulationParameters } from '../physics/multislice';
import { ParameterSection } from './ParameterSection';

interface ControlPanelProps {
  params: SimulationParameters;
  setParams: Dispatch<SetStateAction<SimulationParameters>>;
  customAtomsError: string | null;
  running: boolean;
  paused: boolean;
  onRun: () => void;
  onPauseResume: () => void;
  onStep: () => void;
  onReset: () => void;
  onRandomize: () => void;
  onStop: () => void;
  onDownloadDiffraction: () => void;
  onDownloadPotential: () => void;
  onDownloadWave: () => void;
  onDownloadJson: () => void;
  onDownloadCsv: () => void;
  onTogglePrinciple: () => void;
  showPrinciple: boolean;
}

function NumberInput({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="control-row">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function ControlPanel({
  params,
  setParams,
  customAtomsError,
  running,
  paused,
  onRun,
  onPauseResume,
  onStep,
  onReset,
  onRandomize,
  onStop,
  onDownloadDiffraction,
  onDownloadPotential,
  onDownloadWave,
  onDownloadJson,
  onDownloadCsv,
  onTogglePrinciple,
  showPrinciple,
}: ControlPanelProps) {
  const atomsForDisplay =
    params.structurePreset === 'custom' ? [] : getPresetAtoms(params.structurePreset);

  return (
    <aside className="control-panel">
      <div className="app-title">
        <h1>Multislice Electron Diffraction</h1>
        <span>Teaching simulator</span>
      </div>

      <ParameterSection title="Crystal">
        <label className="control-row">
          <span>Structure preset</span>
          <select
            value={params.structurePreset}
            onChange={(event) =>
              setParams((prev) => ({
                ...prev,
                structurePreset: event.target.value as StructurePreset,
                customAtomsJson:
                  event.target.value === 'custom' ? prev.customAtomsJson : DEFAULT_CUSTOM_ATOMS_JSON,
              }))
            }
          >
            <option value="simple-cubic">simple cubic</option>
            <option value="bcc">bcc</option>
            <option value="fcc">fcc</option>
            <option value="spinel-like">spinel-like demo</option>
            <option value="custom">custom atoms</option>
          </select>
        </label>
        <NumberInput
          label="Lattice a (A)"
          value={params.latticeConstantAngstrom}
          min={1}
          step={0.05}
          onChange={(value) => setParams((prev) => ({ ...prev, latticeConstantAngstrom: value }))}
        />
        <div className="triple-row">
          <NumberInput
            label="nx"
            value={params.repeats.nx}
            min={1}
            step={1}
            onChange={(value) =>
              setParams((prev) => ({ ...prev, repeats: { ...prev.repeats, nx: Math.round(value) } }))
            }
          />
          <NumberInput
            label="ny"
            value={params.repeats.ny}
            min={1}
            step={1}
            onChange={(value) =>
              setParams((prev) => ({ ...prev, repeats: { ...prev.repeats, ny: Math.round(value) } }))
            }
          />
          <NumberInput
            label="nz"
            value={params.repeats.nz}
            min={1}
            step={1}
            onChange={(value) =>
              setParams((prev) => ({ ...prev, repeats: { ...prev.repeats, nz: Math.round(value) } }))
            }
          />
        </div>
        <label className="control-row">
          <span>Zone axis</span>
          <select
            value={params.zoneAxis}
            onChange={(event) =>
              setParams((prev) => ({ ...prev, zoneAxis: event.target.value as ZoneAxis }))
            }
          >
            <option value="001">[001]</option>
            <option value="011">[011] TODO</option>
            <option value="111">[111] TODO</option>
          </select>
        </label>
        {params.structurePreset === 'custom' ? (
          <label className="stacked-control">
            <span>Atom list JSON</span>
            <textarea
              value={params.customAtomsJson}
              onChange={(event) =>
                setParams((prev) => ({ ...prev, customAtomsJson: event.target.value }))
              }
            />
            {customAtomsError && <span className="error-text">{customAtomsError}</span>}
          </label>
        ) : (
          <div className="atom-list">
            {atomsForDisplay.map((atom, index) => (
              <span key={`${atom.element}-${index}`}>
                {atom.element} Z={atom.Z} ({atom.x}, {atom.y}, {atom.z})
              </span>
            ))}
          </div>
        )}
      </ParameterSection>

      <ParameterSection title="Electron Beam">
        <NumberInput
          label="Voltage (kV)"
          value={params.acceleratingVoltageKv}
          min={20}
          max={1000}
          step={10}
          onChange={(value) => setParams((prev) => ({ ...prev, acceleratingVoltageKv: value }))}
        />
        <NumberInput
          label="Tilt kx (1/A)"
          value={params.beamTiltKxCyclesPerAngstrom}
          step={0.001}
          onChange={(value) =>
            setParams((prev) => ({ ...prev, beamTiltKxCyclesPerAngstrom: value }))
          }
        />
        <NumberInput
          label="Tilt ky (1/A)"
          value={params.beamTiltKyCyclesPerAngstrom}
          step={0.001}
          onChange={(value) =>
            setParams((prev) => ({ ...prev, beamTiltKyCyclesPerAngstrom: value }))
          }
        />
        <NumberInput
          label="Convergence (mrad)"
          value={params.convergenceSemiAngleMrad}
          min={0}
          step={0.1}
          onChange={(value) => setParams((prev) => ({ ...prev, convergenceSemiAngleMrad: value }))}
        />
        <NumberInput
          label="Defocus (nm)"
          value={params.defocusNm}
          step={1}
          onChange={(value) => setParams((prev) => ({ ...prev, defocusNm: value }))}
        />
      </ParameterSection>

      <ParameterSection title="Multislice">
        <label className="control-row">
          <span>Grid N</span>
          <select
            value={params.gridSize}
            onChange={(event) =>
              setParams((prev) => ({ ...prev, gridSize: Number(event.target.value) }))
            }
          >
            <option value={128}>128</option>
            <option value={256}>256</option>
            <option value={512}>512</option>
          </select>
        </label>
        <NumberInput
          label="Pixel size (A/px)"
          value={params.pixelSizeAngstrom}
          min={0.02}
          step={0.02}
          onChange={(value) => setParams((prev) => ({ ...prev, pixelSizeAngstrom: value }))}
        />
        <NumberInput
          label="Thickness (nm)"
          value={params.sampleThicknessNm}
          min={0.1}
          step={0.5}
          onChange={(value) => setParams((prev) => ({ ...prev, sampleThicknessNm: value }))}
        />
        <NumberInput
          label="Slice dz (A)"
          value={params.sliceThicknessAngstrom}
          min={0.2}
          step={0.2}
          onChange={(value) => setParams((prev) => ({ ...prev, sliceThicknessAngstrom: value }))}
        />
        <NumberInput
          label="Potential scale"
          value={params.potentialStrengthScale}
          min={0}
          step={0.1}
          onChange={(value) => setParams((prev) => ({ ...prev, potentialStrengthScale: value }))}
        />
        <NumberInput
          label="Absorption"
          value={params.absorptionFactor}
          min={0}
          step={0.001}
          onChange={(value) => setParams((prev) => ({ ...prev, absorptionFactor: value }))}
        />
        <NumberInput
          label="Thermal std (A)"
          value={params.thermalVibrationStdAngstrom}
          min={0}
          step={0.01}
          onChange={(value) => setParams((prev) => ({ ...prev, thermalVibrationStdAngstrom: value }))}
        />
        <label className="control-row">
          <span>Run mode</span>
          <select
            value={params.runMode}
            onChange={(event) =>
              setParams((prev) => ({ ...prev, runMode: event.target.value as RunMode }))
            }
          >
            <option value="fast">Fast</option>
            <option value="animation">Step animation</option>
          </select>
        </label>
      </ParameterSection>

      <ParameterSection title="Display">
        <NumberInput
          label="Log alpha"
          value={params.diffractionLogAlpha}
          min={0}
          step={0.0001}
          onChange={(value) => setParams((prev) => ({ ...prev, diffractionLogAlpha: value }))}
        />
        <NumberInput
          label="Cutoff"
          value={params.intensityCutoff}
          min={0.05}
          max={1}
          step={0.05}
          onChange={(value) => setParams((prev) => ({ ...prev, intensityCutoff: value }))}
        />
        <label className="control-row checkbox-row">
          <span>Show central beam</span>
          <input
            type="checkbox"
            checked={params.showCentralBeam}
            onChange={(event) =>
              setParams((prev) => ({ ...prev, showCentralBeam: event.target.checked }))
            }
          />
        </label>
        <label className="control-row checkbox-row">
          <span>Normalize display</span>
          <input
            type="checkbox"
            checked={params.normalizeDisplay}
            onChange={(event) =>
              setParams((prev) => ({ ...prev, normalizeDisplay: event.target.checked }))
            }
          />
        </label>
        <label className="control-row checkbox-row">
          <span>Log diffraction</span>
          <input
            type="checkbox"
            checked={params.useLogDiffraction}
            onChange={(event) =>
              setParams((prev) => ({ ...prev, useLogDiffraction: event.target.checked }))
            }
          />
        </label>
        <label className="control-row">
          <span>Colormap</span>
          <select
            value={params.colormap}
            onChange={(event) =>
              setParams((prev) => ({ ...prev, colormap: event.target.value as ColormapName }))
            }
          >
            <option value="grayscale">grayscale</option>
            <option value="inferno">inferno-like</option>
            <option value="blue-white">blue-white</option>
          </select>
        </label>
      </ParameterSection>

      <div className="button-grid">
        <button onClick={onRun} disabled={running && !paused}>
          Run simulation
        </button>
        <button onClick={onPauseResume}>{paused ? 'Resume' : 'Pause'}</button>
        <button onClick={onStep}>Step one slice</button>
        <button onClick={onReset}>Reset wave</button>
        <button onClick={onRandomize}>Randomize atoms</button>
        <button onClick={onStop}>Stop</button>
      </div>
      <button className="wide-action" onClick={onTogglePrinciple}>
        {showPrinciple ? 'Hide principle text' : 'Show principle text'}
      </button>
      <div className="button-grid export-grid">
        <button onClick={onDownloadDiffraction}>Diffraction PNG</button>
        <button onClick={onDownloadPotential}>Potential PNG</button>
        <button onClick={onDownloadWave}>Exit wave PNG</button>
        <button onClick={onDownloadJson}>Data JSON</button>
        <button onClick={onDownloadCsv}>Radial CSV</button>
      </div>
    </aside>
  );
}
