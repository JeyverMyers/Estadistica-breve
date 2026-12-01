/** Reporte en PDF con jsPDF (carga diferida): resumen, medidas, tabla de frecuencias, gráficos y datos. */
import type { Report } from './report'
import { pdfText as t } from './pdfText'

export interface ChartImage { title: string; dataUrl: string }

const MARGIN = 15
const PAGE_W = 210
const PAGE_H = 297
const CONTENT_W = PAGE_W - 2 * MARGIN
const FOOTER_SPACE = 10
/** Datos listados al final del PDF; con más, se indica que el resto está en el Excel. */
const MAX_DATA_IN_PDF = 1000
const INK: [number, number, number] = [15, 23, 42]
const MUTED: [number, number, number] = [71, 85, 105]
const BRAND: [number, number, number] = [15, 118, 110]
const RULE: [number, number, number] = [226, 232, 240]

export async function downloadPdf(report: Report, images: ChartImage[], fmt: (n: number) => string, generatedAt: string, filename: string): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  let y = MARGIN
  const ensure = (h: number) => {
    if (y + h > PAGE_H - MARGIN - FOOTER_SPACE) { doc.addPage(); y = MARGIN }
  }
  const font = (style: 'normal' | 'bold', size: number, color = INK) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color) }
  const heading = (text: string) => { ensure(14); y += 3; font('bold', 13, BRAND); doc.text(t(text), MARGIN, y); y += 7 }
  const paragraph = (text: string) => {
    font('normal', 10)
    for (const line of doc.splitTextToSize(t(text), CONTENT_W) as string[]) { ensure(5); doc.text(line, MARGIN, y); y += 5 }
  }
  const cell = (v: string | number) => (typeof v === 'number' ? fmt(v) : v)

  font('bold', 18)
  doc.text(doc.splitTextToSize(t(report.title), CONTENT_W) as string[], MARGIN, y + 2)
  y += 10
  font('normal', 10, MUTED)
  doc.text(t(`${report.subtitle} · Generado el ${generatedAt} con Estadística Breve`), MARGIN, y)
  y += 6

  heading('Resumen')
  report.summary.forEach((s) => paragraph(`• ${s}`))

  heading('Medidas')
  let section = ''
  for (const r of report.rows) {
    if (r.section !== section) {
      section = r.section
      ensure(10); y += 2; font('bold', 10); doc.text(t(section), MARGIN, y); y += 5
    }
    font('normal', 9.5)
    const valueLines = doc.splitTextToSize(t(r.display), CONTENT_W * 0.55) as string[]
    const labelLines = doc.splitTextToSize(t(r.label), CONTENT_W * 0.42) as string[]
    const h = Math.max(valueLines.length, labelLines.length) * 4.5
    ensure(h + 1)
    doc.text(labelLines, MARGIN + 3, y)
    doc.text(valueLines, PAGE_W - MARGIN, y, { align: 'right' })
    y += h
    doc.setDrawColor(...RULE); doc.line(MARGIN + 3, y - 3, PAGE_W - MARGIN, y - 3)
  }

  heading('Tabla de frecuencias')
  const cols = report.table.headers.length
  const firstW = cols > 6 ? 40 : 50
  const restW = (CONTENT_W - firstW) / (cols - 1)
  const xAt = (i: number) => (i === 0 ? MARGIN : MARGIN + firstW + restW * (i - 1))
  const drawRow = (cells: (string | number)[], bold: boolean) => {
    font(bold ? 'bold' : 'normal', 8.5)
    const first = doc.splitTextToSize(t(String(cell(cells[0]))), firstW - 2) as string[]
    const h = first.length * 4.2 + 1.5
    ensure(h)
    if (bold) { doc.setFillColor(241, 245, 249); doc.rect(MARGIN, y - 3.5, CONTENT_W, h, 'F') }
    doc.text(first, xAt(0) + 1, y)
    cells.slice(1).forEach((c, i) => doc.text(t(String(cell(c))), xAt(i + 2) - 1, y, { align: 'right' }))
    y += h
  }
  drawRow(report.table.headers, true)
  report.table.rows.forEach((r) => drawRow(r, false))

  if (images.length) {
    heading('Gráficos')
    const h = CONTENT_W / 2
    for (const img of images) { ensure(h + 4); doc.addImage(img.dataUrl, 'JPEG', MARGIN, y, CONTENT_W, h); y += h + 6 }
  }

  heading(`Datos analizados (${fmt(report.data.length)})`)
  const shown = report.data.slice(0, MAX_DATA_IN_PDF).map(cell).join('; ')
  paragraph(report.data.length > MAX_DATA_IN_PDF ? `${shown}; … (los ${fmt(report.data.length)} datos completos están en el Excel)` : shown)

  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    font('normal', 8, MUTED)
    doc.text(t(`${report.title} · Página ${i} de ${pages}`), PAGE_W / 2, PAGE_H - 8, { align: 'center' })
  }
  const url = URL.createObjectURL(doc.output('blob'))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  // Se libera después: algunos navegadores leen el blob de forma asíncrona tras el clic.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
