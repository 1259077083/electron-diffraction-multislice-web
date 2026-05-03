import type { ReactNode } from 'react';

interface ParameterSectionProps {
  title: string;
  children: ReactNode;
}

export function ParameterSection({ title, children }: ParameterSectionProps) {
  return (
    <section className="parameter-section">
      <h2>{title}</h2>
      <div className="section-body">{children}</div>
    </section>
  );
}
