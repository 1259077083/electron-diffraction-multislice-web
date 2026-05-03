import { useEffect, useMemo, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import { DiffractionCanvas } from './components/DiffractionCanvas';
import { InfoPanel } from './components/InfoPanel';
import { PotentialCanvas } from './components/PotentialCanvas';
import { PrinciplePanel } from './components/PrinciplePanel';
import { ProcessFlowPanel } from './components/ProcessFlowPanel';
import { UnitCellCanvas } from './components/UnitCellCanvas';
import { WaveCanvas } from './components/WaveCanvas';
import { DEFAULT_CUSTOM_ATOMS_JSON } from './physics/constants';
import { getPresetAtoms, parseCustomAtoms, type AtomSite } from './physics/crystal';
import {
  createSimulationState,
  finalizeSimulationState,
  stepSimulationState,
  type SimulationParameters,
  type SimulationResult,
  type SimulationState,
} from './physics/multislice';
import { downloadCanvasPng, downloadJson, downloadRadialCsv } from './utils/export';
import './styles.css';

const defaultParams: SimulationParameters = {
  structurePreset: 'fcc',
  customAtomsJson: DEFAULT_CUSTOM_ATOMS_JSON,
  latticeConstantAngstrom: 3.52,
  repeats: { nx: 6, ny: 6, nz: 8 },
  zoneAxis: '001',
  acceleratingVoltageKv: 200,
  beamTiltKxCyclesPerAngstrom: 0,
  beamTiltKyCyclesPerAngstrom: 0,
  convergenceSemiAngleMrad: 0,
  defocusNm: 0,
  gridSize: 256,
  pixelSizeAngstrom: 0.08,
  sampleThicknessNm: 6,
  sliceThicknessAngstrom: 1,
  potentialStrengthScale: 1,
  absorptionFactor: 0,
  thermalVibrationStdAngstrom: 0,
  randomDisplacementStdAngstrom: 0,
  randomSeed: 1,
  diffractionLogAlpha: 0.00015,
  intensityCutoff: 1,
  showCentralBeam: true,
  colormap: 'inferno',
  normalizeDisplay: true,
  useLogDiffraction: true,
  runMode: 'fast',
};

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

export default function App() {
  const [params, setParams] = useState<SimulationParameters>(defaultParams);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showPotential, setShowPotential] = useState(true);
  const [showWave, setShowWave] = useState(true);
  const [showPrinciple, setShowPrinciple] = useState(false);

  const simStateRef = useRef<SimulationState | null>(null);
  const runningRef = useRef(false);
  const pausedRef = useRef(false);
  const abortRef = useRef(false);
  const diffractionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const potentialCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const customAtomsError = useMemo(() => {
    if (params.structurePreset !== 'custom') return null;
    try {
      parseCustomAtoms(params.customAtomsJson);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : 'Invalid custom atoms JSON.';
    }
  }, [params.structurePreset, params.customAtomsJson]);

  const selectedUnitCellAtoms = useMemo<AtomSite[] | null>(() => {
    try {
      return params.structurePreset === 'custom'
        ? parseCustomAtoms(params.customAtomsJson)
        : getPresetAtoms(params.structurePreset);
    } catch {
      return null;
    }
  }, [params.structurePreset, params.customAtomsJson]);

  function publishState(state: SimulationState): void {
    setResult(finalizeSimulationState(state));
  }

  function buildFreshState(): SimulationState {
    const state = createSimulationState(params);
    simStateRef.current = state;
    publishState(state);
    return state;
  }

  async function runSimulation(): Promise<void> {
    if (customAtomsError) return;
    abortRef.current = false;
    pausedRef.current = false;
    runningRef.current = true;
    setPaused(false);
    setRunning(true);

    const state = buildFreshState();
    const updateEvery = params.runMode === 'animation' ? 1 : 4;
    try {
      while (!abortRef.current && state.sliceIndex < state.numberOfSlices) {
        if (pausedRef.current) {
          await nextFrame();
          continue;
        }
        stepSimulationState(state);
        if (state.sliceIndex % updateEvery === 0 || state.sliceIndex === state.numberOfSlices) {
          publishState(state);
          await nextFrame();
        }
      }
      publishState(state);
    } finally {
      runningRef.current = false;
      setRunning(false);
      setPaused(false);
    }
  }

  function pauseResume(): void {
    if (!runningRef.current) {
      void runSimulation();
      return;
    }
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }

  function stepOneSlice(): void {
    if (customAtomsError) return;
    const state =
      simStateRef.current && simStateRef.current.params === params
        ? simStateRef.current
        : buildFreshState();
    stepSimulationState(state);
    publishState(state);
  }

  function resetWave(): void {
    abortRef.current = true;
    runningRef.current = false;
    setRunning(false);
    setPaused(false);
    simStateRef.current = null;
    if (!customAtomsError) {
      buildFreshState();
    } else {
      setResult(null);
    }
  }

  function stopSimulation(): void {
    abortRef.current = true;
    pausedRef.current = false;
    setPaused(false);
  }

  function randomizeAtoms(): void {
    setParams((prev) => ({
      ...prev,
      randomDisplacementStdAngstrom: prev.randomDisplacementStdAngstrom > 0 ? 0 : 0.04,
      randomSeed: Math.floor(Math.random() * 1_000_000),
    }));
    simStateRef.current = null;
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        pauseResume();
      } else if (event.key.toLowerCase() === 'r') {
        void runSimulation();
      } else if (event.key.toLowerCase() === 's') {
        downloadCanvasPng(diffractionCanvasRef.current, 'diffraction.png');
      } else if (event.key.toLowerCase() === 'p') {
        setShowPotential((value) => !value);
      } else if (event.key.toLowerCase() === 'w') {
        setShowWave((value) => !value);
      } else if (event.key.toLowerCase() === 'l') {
        setParams((prev) => ({ ...prev, useLogDiffraction: !prev.useLogDiffraction }));
      } else if (event.key === 'Escape') {
        stopSimulation();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const diffractionLogAlpha = params.useLogDiffraction ? params.diffractionLogAlpha : 0;

  return (
    <div className="app-shell">
      <ControlPanel
        params={params}
        setParams={setParams}
        customAtomsError={customAtomsError}
        running={running}
        paused={paused}
        onRun={() => void runSimulation()}
        onPauseResume={pauseResume}
        onStep={stepOneSlice}
        onReset={resetWave}
        onRandomize={randomizeAtoms}
        onStop={stopSimulation}
        onDownloadDiffraction={() =>
          downloadCanvasPng(diffractionCanvasRef.current, 'diffraction.png')
        }
        onDownloadPotential={() =>
          downloadCanvasPng(potentialCanvasRef.current, 'projected-potential.png')
        }
        onDownloadWave={() => downloadCanvasPng(waveCanvasRef.current, 'exit-wave-intensity.png')}
        onDownloadJson={() => downloadJson('simulation-data.json', params, result?.summary ?? null)}
        onDownloadCsv={() =>
          downloadRadialCsv(
            'radial-diffraction.csv',
            result?.diffractionIntensity ?? null,
            params.gridSize,
            params.pixelSizeAngstrom,
          )
        }
        onTogglePrinciple={() => setShowPrinciple((value) => !value)}
        showPrinciple={showPrinciple}
      />

      <main className="main-display">
        <DiffractionCanvas
          ref={diffractionCanvasRef}
          field={result?.diffractionIntensity ?? null}
          size={params.gridSize}
          pixelSizeAngstrom={params.pixelSizeAngstrom}
          colormap={params.colormap}
          normalize={params.normalizeDisplay}
          logAlpha={diffractionLogAlpha}
          cutoff={params.intensityCutoff}
          showCentralBeam={params.showCentralBeam}
        />
      </main>

      <aside className="side-display">
        {showPrinciple && <PrinciplePanel onClose={() => setShowPrinciple(false)} />}
        <UnitCellCanvas
          atoms={selectedUnitCellAtoms}
          latticeConstantAngstrom={params.latticeConstantAngstrom}
          zoneAxis={params.zoneAxis}
        />
        <ProcessFlowPanel
          summary={result?.summary ?? null}
          running={running}
          paused={paused}
        />
        {showPotential && (
          <PotentialCanvas
            ref={potentialCanvasRef}
            field={result?.projectedPotential ?? null}
            size={params.gridSize}
            colormap={params.colormap}
            normalize={params.normalizeDisplay}
          />
        )}
        {showWave && (
          <WaveCanvas
            ref={waveCanvasRef}
            intensity={result?.exitIntensity ?? null}
            phase={result?.exitPhase ?? null}
            size={params.gridSize}
            colormap={params.colormap}
            normalize={params.normalizeDisplay}
          />
        )}
        <InfoPanel summary={result?.summary ?? null} />
      </aside>
    </div>
  );
}
