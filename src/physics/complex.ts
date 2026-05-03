export interface Complex {
  re: number;
  im: number;
}

export function add(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function multiply(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

export function scale(a: Complex, value: number): Complex {
  return { re: a.re * value, im: a.im * value };
}

export function expI(theta: number): Complex {
  return { re: Math.cos(theta), im: Math.sin(theta) };
}

export function abs2(re: number, im: number): number {
  return re * re + im * im;
}

export function phase(re: number, im: number): number {
  return Math.atan2(im, re);
}

export interface ComplexField {
  real: Float64Array;
  imag: Float64Array;
}

export function cloneComplexField(field: ComplexField): ComplexField {
  return {
    real: new Float64Array(field.real),
    imag: new Float64Array(field.imag),
  };
}
