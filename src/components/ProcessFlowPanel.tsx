import type { SimulationSummary } from '../physics/multislice';

interface ProcessFlowPanelProps {
  summary: SimulationSummary | null;
  running: boolean;
  paused: boolean;
}

const flowSteps = [
  {
    key: 'incident',
    title: 'Incident wave',
    formula: 'psi0 = exp(2pi i k.r)',
  },
  {
    key: 'potential',
    title: 'Slice potential',
    formula: 'Vslice(x,y)',
  },
  {
    key: 'transmission',
    title: 'Transmission',
    formula: 'psi *= exp(i sigma V dz)',
  },
  {
    key: 'fft',
    title: 'FFT to k-space',
    formula: 'Psi = FFT(psi)',
  },
  {
    key: 'propagate',
    title: 'Fresnel propagate',
    formula: 'Psi *= exp(-i pi lambda dz k2)',
  },
  {
    key: 'ifft',
    title: 'IFFT to real space',
    formula: 'psi = IFFT(Psi)',
  },
  {
    key: 'diffraction',
    title: 'Diffraction',
    formula: 'I = |FFT(exit wave)|2',
  },
] as const;

function activeStepIndex(summary: SimulationSummary | null, running: boolean): number {
  if (!summary) return 0;
  if (summary.currentSlice >= summary.numberOfSlices) return flowSteps.length - 1;
  if (running) return 2 + (summary.currentSlice % 4);
  return Math.min(2, flowSteps.length - 1);
}

export function ProcessFlowPanel({ summary, running, paused }: ProcessFlowPanelProps) {
  const activeIndex = activeStepIndex(summary, running && !paused);
  const currentSlice = summary?.currentSlice ?? 0;
  const totalSlices = summary?.numberOfSlices ?? 0;
  const progress = totalSlices > 0 ? currentSlice / totalSlices : 0;
  const visibleSliceCount = Math.min(24, Math.max(8, totalSlices || 8));

  return (
    <section className="process-panel">
      <div className="process-heading">
        <h2>Simulation flow</h2>
        <span>{paused ? 'paused' : running ? 'running' : summary ? 'ready' : 'not run'}</span>
      </div>

      <div className="slice-visual" aria-label="Slice progress visualization">
        <div className="beam-line" />
        <div className="slice-stack">
          {Array.from({ length: visibleSliceCount }, (_, index) => {
            const threshold = totalSlices
              ? Math.ceil(((index + 1) / visibleSliceCount) * totalSlices)
              : Infinity;
            const filled = currentSlice >= threshold;
            const active =
              totalSlices > 0 &&
              currentSlice < totalSlices &&
              index === Math.floor(progress * visibleSliceCount);
            return (
              <span
                key={index}
                className={`slice-bar ${filled ? 'filled' : ''} ${active ? 'active' : ''}`}
              />
            );
          })}
        </div>
        <div className="exit-plane" />
      </div>

      <div className="progress-row">
        <span>
          slice {currentSlice} / {totalSlices || '--'}
        </span>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      </div>

      <div className="flow-steps">
        {flowSteps.map((step, index) => {
          const complete =
            summary && (index < activeIndex || summary.currentSlice >= summary.numberOfSlices);
          const active = index === activeIndex && running && !paused;
          return (
            <div
              key={step.key}
              className={`flow-step ${complete ? 'complete' : ''} ${active ? 'active' : ''}`}
            >
              <div className="step-index">{index + 1}</div>
              <div className="step-copy">
                <strong>{step.title}</strong>
                <code>{step.formula}</code>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
