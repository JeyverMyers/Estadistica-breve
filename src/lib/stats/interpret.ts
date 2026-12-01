/** Interpretaciones en lenguaje sencillo. Umbral de ±0,5: convención habitual en cursos introductorios. */
const THRESHOLD = 0.5

export function interpretSkewness(g: number | null): string {
  if (g === null) return 'No se puede calcular: se necesitan al menos 3 datos y que no sean todos iguales.'
  if (Math.abs(g) < THRESHOLD) return 'La distribución es aproximadamente simétrica.'
  return g > 0
    ? 'Sesgada a la derecha: hay unos pocos valores altos que alargan la cola derecha.'
    : 'Sesgada a la izquierda: hay unos pocos valores bajos que alargan la cola izquierda.'
}

export function interpretKurtosis(k: number | null): string {
  if (k === null) return 'No se puede calcular: se necesitan al menos 4 datos y que no sean todos iguales.'
  if (Math.abs(k) < THRESHOLD) return 'Mesocúrtica: la forma es parecida a la de una distribución normal.'
  return k > 0
    ? 'Leptocúrtica: los datos se concentran en el centro y hay más valores extremos que en una normal.'
    : 'Platicúrtica: los datos están más repartidos y con menos valores extremos que en una normal.'
}

export function interpretCV(cv: number | null): string {
  if (cv === null) return 'No se puede calcular (la media es 0 o hay un solo dato).'
  if (cv < 0.15) return 'Variación baja: los datos son bastante homogéneos.'
  if (cv < 0.3) return 'Variación moderada.'
  return 'Variación alta: los datos son heterogéneos y la media representa poco al conjunto.'
}

/** Recomendación de la medida de centro más representativa. */
export function centerRecommendation(skew: number | null, outlierCount: number): string {
  if (outlierCount > 0 || (skew !== null && Math.abs(skew) >= THRESHOLD))
    return 'Como hay sesgo o valores atípicos, la mediana es más representativa que la media.'
  return 'Los datos son bastante simétricos, así que la media es una buena medida de centro.'
}
