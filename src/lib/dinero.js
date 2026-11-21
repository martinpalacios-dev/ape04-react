// Sumas de dinero en CENTAVOS ENTEROS: nunca se suman decimales flotantes (0.1 + 0.2 ≠ 0.3).
// precioAcordado llega como cadena ("18000.00") o null; el precio del vehículo, como número (12000.0).

/** Convierte "18000.5", "18000.50", 18000.5 o "18000" en centavos enteros (1800050). null si no es válido. */
export function aCentavos(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  const texto = typeof valor === 'number' ? valor.toFixed(2) : String(valor).trim();
  const m = /^(-?)(\d+)(?:\.(\d{1,2})\d*)?$/.exec(texto);
  if (!m) return null;
  const [, signo, enteros, dec = ''] = m;
  const c = Number(enteros) * 100 + Number(dec.padEnd(2, '0'));
  return signo ? -c : c;
}

/** Suma una lista de importes (cadenas o números) en centavos; ignora null. */
export function sumarCentavos(importes) {
  return importes.reduce((t, v) => {
    const c = aCentavos(v);
    return c === null ? t : t + c;
  }, 0);
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Da formato USD a un total en centavos (división solo para mostrar). */
export function centavosAUsd(centavos) {
  return usd.format(centavos / 100);
}
