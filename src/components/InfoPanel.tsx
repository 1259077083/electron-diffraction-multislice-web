import type { SimulationSummary } from '../physics/multislice';
import { formatNumber } from '../utils/math';

interface InfoPanelProps {
  summary: SimulationSummary | null;
}

export function InfoPanel({ summary }: InfoPanelProps) {
  return (
    <section className="info-panel">
      <h2>Simulation summary</h2>
      <dl>
        <dt>Electron wavelength</dt>
        <dd>{summary ? `${formatNumber(summary.electronWavelengthAngstrom, 5)} A` : 'n/a'}</dd>
        <dt>Slice</dt>
        <dd>{summary ? `${summary.currentSlice} / ${summary.numberOfSlices}` : 'n/a'}</dd>
        <dt>Total thickness</dt>
        <dd>{summary ? `${formatNumber(summary.totalThicknessNm, 4)} nm` : 'n/a'}</dd>
        <dt>Grid</dt>
        <dd>{summary ? `${summary.gridSize} x ${summary.gridSize}` : 'n/a'}</dd>
        <dt>Pixel size</dt>
        <dd>{summary ? `${formatNumber(summary.pixelSizeAngstrom, 4)} A/px` : 'n/a'}</dd>
        <dt>Max diffraction I</dt>
        <dd>{summary ? formatNumber(summary.maxDiffractionIntensity, 4) : 'n/a'}</dd>
        <dt>Total diffraction I</dt>
        <dd>{summary ? formatNumber(summary.totalDiffractionIntensity, 4) : 'n/a'}</dd>
        <dt>Computation time</dt>
        <dd>{summary ? `${formatNumber(summary.runtimeMs, 4)} ms` : 'n/a'}</dd>
      </dl>
    </section>
  );
}
