import { describe, it, expect } from 'vitest';
import { aCentavos, sumarCentavos, centavosAUsd } from '../src/lib/dinero.js';

describe('sumas en centavos enteros', () => {
  it('convierte cadenas y números de la API', () => {
    expect(aCentavos('18000.00')).toBe(1800000);
    expect(aCentavos('18000.5')).toBe(1800050);
    expect(aCentavos(12000.0)).toBe(1200000);
    expect(aCentavos('950')).toBe(95000);
  });
  it('ignora null y valores inválidos', () => {
    expect(aCentavos(null)).toBeNull();
    expect(aCentavos('abc')).toBeNull();
    expect(sumarCentavos(['100.00', null, 'x', '50.25'])).toBe(15025);
  });
  it('no arrastra el error de los flotantes (0.1 + 0.2)', () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(sumarCentavos(['0.10', '0.20'])).toBe(30);
  });
  it('suma muchas ventas de forma exacta', () => {
    const importes = Array.from({ length: 1000 }, () => '19999.99');
    expect(sumarCentavos(importes)).toBe(1999999000);
    expect(centavosAUsd(1999999000)).toBe('$19,999,990.00');
  });
});
