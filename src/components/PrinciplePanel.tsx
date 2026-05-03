interface PrinciplePanelProps {
  onClose: () => void;
}

export function PrinciplePanel({ onClose }: PrinciplePanelProps) {
  return (
    <section className="principle-panel">
      <div className="principle-heading">
        <h2>Simulation principle</h2>
        <button type="button" onClick={onClose}>
          Hide
        </button>
      </div>
      <div className="principle-copy">
        <p>
          Multislice treats the crystal as a stack of thin projected-potential slices along the
          electron beam direction. The incident electron wave enters the first slice as a plane wave
          or a slightly tilted plane wave.
        </p>
        <p>
          For each slice, atoms inside that thickness interval are projected onto the x-y plane. In
          this teaching model, each atom contributes a simplified Gaussian potential. The wave first
          passes through the slice transmission function:
        </p>
        <code>psi' = psi * exp(i sigma Vslice dz)</code>
        <p>
          Between slices, the wave propagates through free space. This is calculated in reciprocal
          space by applying a Fresnel propagator:
        </p>
        <code>FFT(psi') * exp(-i pi lambda dz (kx^2 + ky^2))</code>
        <p>
          After all slices are processed, the final exit wave contains amplitude and phase changes
          caused by the sample. The diffraction pattern is the squared magnitude of the Fourier
          transform of that exit wave:
        </p>
        <code>I(kx, ky) = |FFT(psi_exit)|^2</code>
        <p>
          The displayed diffraction image uses logarithmic scaling so weak diffraction spots can be
          seen together with the strong central transmitted beam.
        </p>
      </div>
    </section>
  );
}
