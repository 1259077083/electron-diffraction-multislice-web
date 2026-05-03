import type { SimulationParameters, SimulationSummary } from '../physics/multislice';

export function downloadCanvasPng(canvas: HTMLCanvasElement | null, filename: string): void {
  if (!canvas) return;
  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
}

export function downloadJson(
  filename: string,
  parameters: SimulationParameters,
  summary: SimulationSummary | null,
): void {
  const payload = {
    parameters,
    electronWavelengthAngstrom: summary?.electronWavelengthAngstrom ?? null,
    numberOfSlices: summary?.numberOfSlices ?? null,
    maxIntensity: summary?.maxDiffractionIntensity ?? null,
    totalIntensity: summary?.totalDiffractionIntensity ?? null,
    runtimeMs: summary?.runtimeMs ?? null,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadRadialCsv(
  filename: string,
  diffraction: Float64Array | null,
  size: number,
  pixelSizeAngstrom: number,
): void {
  if (!diffraction) return;
  const bins = Math.floor(size / 2);
  const sum = new Float64Array(bins);
  const count = new Float64Array(bins);
  const center = size / 2;
  const dq = 1 / (size * pixelSizeAngstrom);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const radius = Math.hypot(x - center, y - center);
      const bin = Math.floor(radius);
      if (bin >= 0 && bin < bins) {
        sum[bin] += diffraction[y * size + x];
        count[bin] += 1;
      }
    }
  }
  const rows = ['q_cycles_per_angstrom,intensity'];
  for (let i = 0; i < bins; i += 1) {
    rows.push(`${(i * dq).toPrecision(8)},${(sum[i] / Math.max(1, count[i])).toPrecision(8)}`);
  }
  const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
