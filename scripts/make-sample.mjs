// Genera public/ejemplo-estadistica.xlsx con datos fijos para probar la importación.
// Uso: node scripts/make-sample.mjs
import { writeFileSync } from 'node:fs'
import * as XLSX from 'xlsx'

const notas = [3.2, 4.5, 3.8, 2.9, 4.1, 3.5, 4.8, 3.9, 2.5, 4.2, 3.6, 3.1, 4.0, 4.4, 2.8, 3.7, null, 4.6, 3.3, 3.9, 1.2, 4.1, 3.4, 3.8, 4.9, 3.0, 3.6, 4.3, 2.7, 3.5]
const creditos = [3, 4, 2, 3, 4, 3, 2, 3, 4, 3, 2, 4, 3, 3, 2, 4, 3, 2, 3, 4, 3, 3, 2, 4, 3, 3, 2, 4, 3, 3]
const sheetNotas = [['Estudiante', 'Nota final', 'Créditos'], ...notas.map((n, i) => [`Estudiante ${i + 1}`, n, creditos[i]])]

const sheetHijos = [['Número de hijos', 'Familias'], [0, 8], [1, 14], [2, 17], [3, 9], [4, 4], [5, 2]]

const medios = ['Bus', 'Bicicleta', 'Bus', 'Carro', 'A pie', 'Bus', 'TransMilenio', 'Carro', 'Bus', 'Moto', 'Bicicleta', 'TransMilenio', 'Bus', 'A pie', 'Carro', 'Bus', 'TransMilenio', 'Moto', 'Bus', 'Bicicleta', 'Carro', 'Bus', 'TransMilenio', 'A pie', 'Bus', 'Carro', 'Moto', 'Bus', 'TransMilenio', 'Bus']
const sheetTransporte = [['Medio de transporte'], ...medios.map((m) => [m])]

const niveles = ['Medio', 'Alto', 'Medio', 'Bajo', 'Muy alto', 'Alto', 'Medio', 'Alto', 'Bajo', 'Medio', 'Alto', 'Muy alto', 'Medio', 'Alto', 'Medio', 'Bajo', 'Alto', 'Medio', 'Alto', 'Muy alto']
const sheetSatisfaccion = [['Satisfacción con el servicio'], ...niveles.map((n) => [n])]

const wb = XLSX.utils.book_new()
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheetNotas), 'Notas')
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheetHijos), 'Hijos por familia')
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheetTransporte), 'Transporte')
XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(sheetSatisfaccion), 'Satisfacción')
writeFileSync('public/ejemplo-estadistica.xlsx', XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }))
console.log('public/ejemplo-estadistica.xlsx generado')
