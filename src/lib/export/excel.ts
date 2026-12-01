/** Resultados en Excel (SheetJS, carga diferida): hojas Resumen, Frecuencias y Datos con números reales. */
import type { Report } from './report'

/** Anchos de columna en caracteres para que el archivo se lea sin ajustar a mano. */
const SHEET_COLS = { resumen: [{ wch: 22 }, { wch: 36 }, { wch: 18 }], frecuencias: [{ wch: 24 }] }

export async function downloadExcel(report: Report, generatedAt: string, filename: string): Promise<void> {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()

  const resumen = XLSX.utils.aoa_to_sheet([
    ['Reporte', report.title],
    ['Descripción', report.subtitle],
    ['Generado', generatedAt],
    [],
    ['Sección', 'Medida', 'Valor'],
    ...report.rows.map((r) => [r.section, r.label, r.value ?? 'No aplica']),
    [],
    ['Resumen'],
    ...report.summary.map((s) => [s]),
  ])
  resumen['!cols'] = SHEET_COLS.resumen
  XLSX.utils.book_append_sheet(wb, resumen, 'Resumen')

  const frecuencias = XLSX.utils.aoa_to_sheet([report.table.headers, ...report.table.rows])
  frecuencias['!cols'] = SHEET_COLS.frecuencias
  XLSX.utils.book_append_sheet(wb, frecuencias, 'Frecuencias')

  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Dato'], ...report.data.map((d) => [d])]), 'Datos')
  XLSX.writeFile(wb, filename)
}
