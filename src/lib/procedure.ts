/**
 * Procedimiento paso a paso de cada medida (fórmula, valores sustituidos y resultado),
 * pensado para estudiar. Con muchos datos, las sumas se abrevian con "…".
 */
import { quantileSorted, type Summary, type VarianceKind } from './stats/descriptive'
import type { ClassInterval, GroupedSummary } from './stats/grouped'

export interface Procedure { title: string; formula: string; steps: string[]; result: string }
export type Fmt = (n: number) => string

/** Más términos que esto se abrevian: los 4 primeros, "…" y el último. */
const MAX_TERMS = 6

export function listTerms<T>(items: readonly T[], show: (x: T) => string, sep = ' + '): string {
  if (items.length <= MAX_TERMS) return items.map(show).join(sep)
  return [...items.slice(0, 4).map(show), '…', show(items[items.length - 1])].join(sep)
}

/** Números negativos entre paréntesis para que la sustitución se lea bien. */
const par = (fmt: Fmt) => (x: number) => (x < 0 ? `(${fmt(x)})` : fmt(x))

const sortAsc = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)

// ---------- Datos sin agrupar ----------

function positionSteps(sorted: number[], p: number, fmt: Fmt, name: string): string[] {
  const n = sorted.length
  const h = (n - 1) * p
  const lo = Math.floor(h)
  const frac = h - lo
  const a = sorted[lo]
  const b = sorted[Math.min(lo + 1, n - 1)]
  return [
    `Ordena los ${fmt(n)} datos de menor a mayor: ${listTerms(sorted, fmt, '; ')}.`,
    `Posición = (n − 1) · p + 1 = (${fmt(n)} − 1) · ${fmt(p)} + 1 = ${fmt(h + 1)}.`,
    frac === 0
      ? `La posición es exacta: ${name} es el dato número ${fmt(lo + 1)}.`
      : `Está entre el dato ${fmt(lo + 1)} (${fmt(a)}) y el ${fmt(lo + 2)} (${fmt(b)}): ${name} = ${fmt(a)} + ${fmt(frac)} · (${fmt(b)} − ${fmt(a)}).`,
  ]
}

export function quantileProcedure(xs: readonly number[], p: number, title: string, symbol: string, fmt: Fmt): Procedure {
  const sorted = sortAsc(xs)
  return {
    title,
    formula: 'Posición = (n − 1) · p + 1; si cae entre dos datos, se interpola (método CUARTIL.INC / PERCENTIL.INC de Excel).',
    steps: positionSteps(sorted, p, fmt, symbol),
    result: `${symbol} = ${fmt(quantileSorted(sorted, p))}`,
  }
}

export interface RawExtras { p: number; weights: number[] | null; weightedMean: number | null }

/** Procedimientos de todas las medidas para datos sin agrupar, por clave de medida. */
export function rawProcedures(xs: readonly number[], s: Summary, kind: VarianceKind, fmt: Fmt, extra: RawExtras): Record<string, Procedure> {
  const n = s.n
  const sorted = sortAsc(xs)
  const m = s.mean
  const f = par(fmt)
  const denom = kind === 'sample' ? 'n − 1' : 'n'
  const denomN = kind === 'sample' ? n - 1 : n
  const sym = kind === 'sample' ? { v: 's²', d: 's' } : { v: 'σ²', d: 'σ' }
  const ss = xs.reduce((acc, x) => acc + (x - m) ** 2, 0)
  const sd = n > 1 ? Math.sqrt(ss / (n - 1)) : 0
  const out: Record<string, Procedure> = {}

  out.mean = {
    title: 'Media aritmética',
    formula: 'x̄ = Σx / n',
    steps: [`Suma todos los datos: Σx = ${listTerms(xs, f)} = ${fmt(s.sum)}.`, `Divide entre la cantidad de datos (n = ${fmt(n)}): ${fmt(s.sum)} / ${fmt(n)}.`],
    result: `x̄ = ${fmt(m)}`,
  }

  const mid = Math.floor((n - 1) / 2)
  out.median = {
    title: 'Mediana',
    formula: n % 2 ? 'Me = dato del centro (posición (n + 1) / 2)' : 'Me = promedio de los dos datos del centro',
    steps: [
      `Ordena los datos: ${listTerms(sorted, fmt, '; ')}.`,
      n % 2
        ? `n = ${fmt(n)} es impar: el dato del centro está en la posición (${fmt(n)} + 1) / 2 = ${fmt(mid + 1)}.`
        : `n = ${fmt(n)} es par: los datos del centro están en las posiciones ${fmt(n / 2)} y ${fmt(n / 2 + 1)}: (${fmt(sorted[mid])} + ${fmt(sorted[mid + 1])}) / 2.`,
    ],
    result: `Me = ${fmt(s.median)}`,
  }

  const counts = new Map<number, number>()
  for (const x of xs) counts.set(x, (counts.get(x) ?? 0) + 1)
  const top = [...counts.values()].reduce((a, b) => Math.max(a, b), 0)
  out.mode = {
    title: 'Moda',
    formula: 'Mo = valor que más se repite',
    steps: s.modes.length
      ? ['Cuenta cuántas veces aparece cada valor.', `${s.modes.map(fmt).join(' y ')} ${s.modes.length > 1 ? 'aparecen' : 'aparece'} ${fmt(top)} veces, más que cualquier otro valor.`]
      : ['Cuenta cuántas veces aparece cada valor.', `Todos los valores aparecen ${fmt(top)} ${top === 1 ? 'vez' : 'veces'}: ninguno se repite más que otro.`],
    result: s.modes.length ? `Mo = ${s.modes.map(fmt).join(' ; ')}` : 'Sin moda',
  }

  if (extra.weights && extra.weightedMean !== null) {
    const w = extra.weights
    const sw = w.reduce((a, b) => a + b, 0)
    const sxw = xs.reduce((a, x, i) => a + x * w[i], 0)
    out.weightedMean = {
      title: 'Media ponderada',
      formula: 'x̄w = Σ(x · w) / Σw',
      steps: [
        `Multiplica cada dato por su peso y suma: Σ(x · w) = ${listTerms(xs.map((x, i) => [x, w[i]] as const), ([x, wi]) => `${f(x)} · ${f(wi)}`)} = ${fmt(sxw)}.`,
        `Suma los pesos: Σw = ${listTerms(w, f)} = ${fmt(sw)}.`,
        `Divide: ${fmt(sxw)} / ${fmt(sw)}.`,
      ],
      result: `x̄w = ${fmt(extra.weightedMean)}`,
    }
  }

  if (s.geometricMean !== null) {
    const sumLn = xs.reduce((a, x) => a + Math.log(x), 0)
    out.geometricMean = {
      title: 'Media geométrica',
      formula: 'G = ⁿ√(x₁ · x₂ · … · xₙ) = e^(Σ ln x / n)',
      steps: [`Suma los logaritmos naturales: Σ ln x = ${listTerms(xs, (x) => `ln ${fmt(x)}`)} = ${fmt(sumLn)}.`, `Divide entre n y aplica la exponencial: e^(${fmt(sumLn)} / ${fmt(n)}) = e^${fmt(sumLn / n)}.`],
      result: `G = ${fmt(s.geometricMean)}`,
    }
  }
  if (s.harmonicMean !== null) {
    const sumInv = xs.reduce((a, x) => a + 1 / x, 0)
    out.harmonicMean = {
      title: 'Media armónica',
      formula: 'H = n / Σ(1/x)',
      steps: [`Suma los inversos: Σ(1/x) = ${listTerms(xs, (x) => `1/${fmt(x)}`)} = ${fmt(sumInv)}.`, `Divide n entre esa suma: ${fmt(n)} / ${fmt(sumInv)}.`],
      result: `H = ${fmt(s.harmonicMean)}`,
    }
  }

  out.q1 = quantileProcedure(xs, 0.25, 'Cuartil 1', 'Q1', fmt)
  out.q2 = quantileProcedure(xs, 0.5, 'Cuartil 2', 'Q2', fmt)
  out.q3 = quantileProcedure(xs, 0.75, 'Cuartil 3', 'Q3', fmt)
  out.percentile = quantileProcedure(xs, extra.p / 100, `Percentil ${extra.p}`, `P${extra.p}`, fmt)

  out.range = { title: 'Rango', formula: 'R = máximo − mínimo', steps: [`Máximo = ${fmt(s.max)} y mínimo = ${fmt(s.min)}.`, `${fmt(s.max)} − ${f(s.min)}.`], result: `R = ${fmt(s.range)}` }

  if (s.variance !== null && s.stdDev !== null) {
    out.variance = {
      title: kind === 'sample' ? 'Varianza muestral' : 'Varianza poblacional',
      formula: `${sym.v} = Σ(x − x̄)² / (${denom})`,
      steps: [
        `Media: x̄ = ${fmt(m)}.`,
        `Resta la media a cada dato, eleva al cuadrado y suma: Σ(x − x̄)² = ${listTerms(xs, (x) => `(${fmt(x)} − ${fmt(m)})²`)} = ${fmt(ss)}.`,
        `Divide entre ${denom} = ${fmt(denomN)}: ${fmt(ss)} / ${fmt(denomN)}.`,
      ],
      result: `${sym.v} = ${fmt(s.variance)}`,
    }
    out.stdDev = {
      title: kind === 'sample' ? 'Desviación estándar muestral' : 'Desviación estándar poblacional',
      formula: `${sym.d} = √${sym.v}`,
      steps: [`Varianza: ${sym.v} = ${fmt(s.variance)} (ver su procedimiento).`, `Saca la raíz cuadrada: √${fmt(s.variance)}.`],
      result: `${sym.d} = ${fmt(s.stdDev)}`,
    }
    if (s.coefficientOfVariation !== null) {
      out.cv = {
        title: 'Coeficiente de variación',
        formula: `CV = ${sym.d} / |x̄| × 100 %`,
        steps: [`${sym.d} = ${fmt(s.stdDev)} y x̄ = ${fmt(m)}.`, `${fmt(s.stdDev)} / ${fmt(Math.abs(m))} × 100.`],
        result: `CV = ${fmt(s.coefficientOfVariation * 100)} %`,
      }
    }
  }
  out.iqr = { title: 'Rango intercuartílico', formula: 'RIC = Q3 − Q1', steps: [`Q3 = ${fmt(s.quartiles[2])} y Q1 = ${fmt(s.quartiles[0])} (ver sus procedimientos).`, `${fmt(s.quartiles[2])} − ${f(s.quartiles[0])}.`], result: `RIC = ${fmt(s.iqr)}` }
  out.mad = {
    title: 'Desviación media',
    formula: 'DM = Σ|x − x̄| / n',
    steps: [`Media: x̄ = ${fmt(m)}.`, `Suma las distancias a la media: Σ|x − x̄| = ${listTerms(xs, (x) => `|${fmt(x)} − ${fmt(m)}|`)} = ${fmt(s.meanAbsoluteDeviation * n)}.`, `Divide entre n = ${fmt(n)}.`],
    result: `DM = ${fmt(s.meanAbsoluteDeviation)}`,
  }
  if (s.standardError !== null) {
    out.se = { title: 'Error estándar de la media', formula: 'EE = s / √n (con s muestral)', steps: [`s = ${fmt(sd)} y n = ${fmt(n)}.`, `${fmt(sd)} / √${fmt(n)} = ${fmt(sd)} / ${fmt(Math.sqrt(n))}.`], result: `EE = ${fmt(s.standardError)}` }
  }
  if (s.skewness !== null) {
    const z3 = xs.reduce((a, x) => a + ((x - m) / sd) ** 3, 0)
    out.skewness = {
      title: 'Asimetría',
      formula: 'g₁ = n / ((n − 1)(n − 2)) · Σ((x − x̄) / s)³  (COEFICIENTE.ASIMETRIA de Excel)',
      steps: [`x̄ = ${fmt(m)}, s = ${fmt(sd)}, n = ${fmt(n)}.`, `Σ((x − x̄) / s)³ = ${listTerms(xs, (x) => `((${fmt(x)} − ${fmt(m)}) / ${fmt(sd)})³`)} = ${fmt(z3)}.`, `${fmt(n)} / (${fmt(n - 1)} · ${fmt(n - 2)}) · ${fmt(z3)}.`],
      result: `g₁ = ${fmt(s.skewness)}`,
    }
  }
  if (s.kurtosis !== null) {
    const z4 = xs.reduce((a, x) => a + ((x - m) / sd) ** 4, 0)
    out.kurtosis = {
      title: 'Curtosis (exceso)',
      formula: 'g₂ = n(n + 1) / ((n − 1)(n − 2)(n − 3)) · Σ((x − x̄) / s)⁴ − 3(n − 1)² / ((n − 2)(n − 3))  (CURTOSIS de Excel)',
      steps: [`x̄ = ${fmt(m)}, s = ${fmt(sd)}, n = ${fmt(n)}.`, `Σ((x − x̄) / s)⁴ = ${fmt(z4)}.`, `${fmt(n * (n + 1))} / ${fmt((n - 1) * (n - 2) * (n - 3))} · ${fmt(z4)} − ${fmt(3 * (n - 1) ** 2)} / ${fmt((n - 2) * (n - 3))}.`],
      result: `g₂ = ${fmt(s.kurtosis)}`,
    }
  }
  const o = s.outliers
  out.outliers = {
    title: 'Valores atípicos',
    formula: 'Atípico si x < Q1 − 1,5 · RIC o x > Q3 + 1,5 · RIC',
    steps: [
      `Q1 = ${fmt(s.quartiles[0])}, Q3 = ${fmt(s.quartiles[2])}, RIC = ${fmt(s.iqr)}.`,
      `Límite inferior: ${fmt(s.quartiles[0])} − 1,5 · ${fmt(s.iqr)} = ${fmt(o.lowerFence)}.`,
      `Límite superior: ${fmt(s.quartiles[2])} + 1,5 · ${fmt(s.iqr)} = ${fmt(o.upperFence)}.`,
    ],
    result: o.values.length ? `Atípicos: ${listTerms(o.values, fmt, '; ')}` : 'No hay valores atípicos',
  }
  return out
}

// ---------- Datos agrupados ----------

const markOf = (c: ClassInterval) => (c.lower + c.upper) / 2

function groupedQuantileProcedure(cs: readonly ClassInterval[], p: number, title: string, symbol: string, value: number, fmt: Fmt): Procedure {
  const n = cs.reduce((a, c) => a + c.freq, 0)
  const target = p * n
  let cum = 0
  let k = 0
  for (; k < cs.length - 1; k++) {
    if (cs[k].freq > 0 && cum + cs[k].freq >= target) break
    cum += cs[k].freq
  }
  const c = cs[k]
  return {
    title,
    formula: `${symbol} = L + ((p · n − F) / f) · A`,
    steps: [
      `p · n = ${fmt(p)} · ${fmt(n)} = ${fmt(target)}: la clase que lo contiene es [${fmt(c.lower)} ; ${fmt(c.upper)}).`,
      `L = ${fmt(c.lower)} (límite inferior), F = ${fmt(cum)} (frecuencia acumulada anterior), f = ${fmt(c.freq)}, A = ${fmt(c.upper - c.lower)} (amplitud).`,
      `${fmt(c.lower)} + ((${fmt(target)} − ${fmt(cum)}) / ${fmt(c.freq)}) · ${fmt(c.upper - c.lower)}.`,
    ],
    result: `${symbol} = ${fmt(value)}`,
  }
}

export function groupedProcedures(cs: readonly ClassInterval[], s: GroupedSummary, kind: VarianceKind, fmt: Fmt, p: number, percentile: number): Record<string, Procedure> {
  const n = s.n
  const sumFm = cs.reduce((a, c) => a + c.freq * markOf(c), 0)
  const ss = cs.reduce((a, c) => a + c.freq * (markOf(c) - s.mean) ** 2, 0)
  const denom = kind === 'sample' ? 'n − 1' : 'n'
  const denomN = kind === 'sample' ? n - 1 : n
  const out: Record<string, Procedure> = {
    mean: {
      title: 'Media (datos agrupados)',
      formula: 'x̄ = Σ(f · m) / n, donde m es la marca de clase',
      steps: [`Σ(f · m) = ${listTerms(cs, (c) => `${fmt(c.freq)} · ${fmt(markOf(c))}`)} = ${fmt(sumFm)}.`, `Divide entre n = ${fmt(n)}.`],
      result: `x̄ = ${fmt(s.mean)}`,
    },
    median: groupedQuantileProcedure(cs, 0.5, 'Mediana (datos agrupados)', 'Me', s.median, fmt),
    q1: groupedQuantileProcedure(cs, 0.25, 'Cuartil 1 (datos agrupados)', 'Q1', s.quartiles[0], fmt),
    q3: groupedQuantileProcedure(cs, 0.75, 'Cuartil 3 (datos agrupados)', 'Q3', s.quartiles[2], fmt),
    percentile: groupedQuantileProcedure(cs, p / 100, `Percentil ${p} (datos agrupados)`, `P${p}`, percentile, fmt),
  }
  if (s.modes.length === 1) {
    const max = cs.reduce((a, c) => Math.max(a, c.freq), 0)
    const i = cs.findIndex((c) => c.freq === max)
    const c = cs[i]
    const prev = cs[i - 1]?.freq ?? 0
    const next = cs[i + 1]?.freq ?? 0
    out.mode = {
      title: 'Moda (datos agrupados)',
      formula: 'Mo = L + d₁ / (d₁ + d₂) · A',
      steps: [
        `Clase modal (la de mayor frecuencia): [${fmt(c.lower)} ; ${fmt(c.upper)}), con f = ${fmt(c.freq)}.`,
        `d₁ = ${fmt(c.freq)} − ${fmt(prev)} = ${fmt(c.freq - prev)} (con la clase anterior); d₂ = ${fmt(c.freq)} − ${fmt(next)} = ${fmt(c.freq - next)} (con la siguiente).`,
        `${fmt(c.lower)} + ${fmt(c.freq - prev)} / (${fmt(c.freq - prev)} + ${fmt(c.freq - next)}) · ${fmt(c.upper - c.lower)}.`,
      ],
      result: `Mo = ${fmt(s.modes[0])}`,
    }
  }
  if (s.variance !== null && s.stdDev !== null) {
    out.variance = {
      title: 'Varianza (datos agrupados)',
      formula: `Var = Σ f · (m − x̄)² / (${denom})`,
      steps: [`x̄ = ${fmt(s.mean)}.`, `Σ f · (m − x̄)² = ${listTerms(cs, (c) => `${fmt(c.freq)} · (${fmt(markOf(c))} − ${fmt(s.mean)})²`)} = ${fmt(ss)}.`, `Divide entre ${denom} = ${fmt(denomN)}.`],
      result: `Var = ${fmt(s.variance)}`,
    }
    out.stdDev = { title: 'Desviación estándar (datos agrupados)', formula: 'DE = √Var', steps: [`√${fmt(s.variance)}.`], result: `DE = ${fmt(s.stdDev)}` }
  }
  return out
}

// ---------- Cualitativos ----------

export function modeShareProcedure(category: string, abs: number, n: number, fmt: Fmt): Procedure {
  return {
    title: 'Moda y frecuencia relativa',
    formula: 'fr = f / n;  % = fr × 100',
    steps: [`La categoría que más se repite es «${category}», con f = ${fmt(abs)}.`, `fr = ${fmt(abs)} / ${fmt(n)} = ${fmt(abs / n)}.`],
    result: `${fmt((abs / n) * 100)} % de los datos`,
  }
}
