# Estadística Breve

App web (PWA, funciona sin conexión) para calcular medidas de tendencia central y dispersión y generar gráficos a partir de datos manuales, imágenes (OCR) o Excel/CSV. Todo se procesa en el navegador.

**App publicada:** https://jeyvermyers.github.io/Estadistica-breve/

## Publicación
Cada `git push` a `main` ejecuta el flujo `.github/workflows/deploy.yml`: instala, corre las pruebas, compila con `BASE_PATH=/<repositorio>/` y publica `dist` en la rama `gh-pages` (GitHub Pages). Si una prueba falla, no se publica.

## Requisitos
- Node.js 20 o superior

## Instalación y uso
```bash
npm install
npm run dev       # desarrollo en http://localhost:5173
npm test          # pruebas unitarias (Vitest)
npm run build     # compilación de producción en dist/
npm run preview   # sirve dist/ (aquí funciona el modo offline)
```

## Estructura
```
src/
  components/   Layout (navegación lateral/inferior), iconos
  screens/      Pantallas de cada paso
  state/        Ajustes (tema, separador decimal) en localStorage
  lib/          Funciones puras (formato; motor estadístico en Fase 2)
public/         Íconos de la PWA
```

## Importar Excel o CSV
En **Datos → Excel / CSV** arrastra o elige un archivo `.xlsx`, `.xls` o `.csv` (máx. 20 MB). Eliges la hoja, la columna a analizar y, si quieres, una columna de frecuencias o de pesos. Las celdas vacías se omiten y se avisa cuántas. Los CSV con punto y coma y coma decimal (como los guarda Excel en Colombia) se leen bien.

Archivo de ejemplo: [`public/ejemplo-estadistica.xlsx`](public/ejemplo-estadistica.xlsx) (hojas: Notas con créditos, Hijos por familia, Transporte, Satisfacción). Se regenera con `node scripts/make-sample.mjs`.

SheetJS se instala desde su CDN oficial (`cdn.sheetjs.com`): la versión del registro de npm está desactualizada y tiene vulnerabilidades conocidas.

## Leer datos de una foto (OCR)
En **Datos → Foto** toma una foto con la cámara o elige una imagen. La app la pasa a escala de grises, sube el contraste y la lee con Tesseract.js en español. Antes de calcular verás una tabla editable: los valores con baja confianza o corregidos automáticamente aparecen en ámbar con ⚠. Si la imagen no se puede leer, se muestran consejos (luz, enderezar, recortar).

La imagen nunca sale del dispositivo. El motor y el idioma (~6 MB) se sirven desde el propio sitio: `npm run dev` y `npm run build` los copian de `node_modules` a `public/ocr` (`scripts/copy-ocr.mjs`; la carpeta no se versiona). El service worker los guarda la primera vez que se usan, así el OCR funciona luego sin conexión.

## Procedimiento, exportación e historial
- **Ver procedimiento**: cada medida en Resultados tiene un botón que muestra la fórmula, los valores sustituidos y el resultado paso a paso (con muchos datos, las sumas se abrevian con «…»).
- **Exportar**: reporte en PDF (resumen, medidas, tabla de frecuencias, gráficos y datos), resultados en Excel (hojas Resumen, Frecuencias y Datos, con números reales) y cada gráfico en PNG.
- **Historial**: cada análisis con datos válidos se guarda solo en este dispositivo (máximo 30). Se puede abrir, renombrar y eliminar. Importar un archivo o una foto crea un análisis nuevo; editar los datos actualiza el mismo.

## Estado
Las 8 fases están completas:

1. Estructura, diseño base y PWA instalable con modo sin conexión.
2. Motor estadístico (funciones puras, coincide con Excel en PROMEDIO, MEDIANA, MODA, DESVEST.M/.P, CUARTIL.INC, PERCENTIL.INC, COEFICIENTE.ASIMETRIA, CURTOSIS, DESVPROM, MEDIA.GEOM y MEDIA.ARMO).
3. Ingreso manual (tabla, lista, frecuencias, intervalos) y resultados con resumen en lenguaje natural.
4. Gráficos cuantitativos y cualitativos con descarga en PNG.
5. Importación de Excel/CSV.
6. OCR de fotos con tabla de corrección.
7. Procedimiento paso a paso, exportación PDF/Excel/PNG e historial.
8. Pulido: auditoría de contraste WCAG AA (0 fallas en las 7 pantallas, modo claro y oscuro), nombres accesibles en todos los controles, foco visible, pantalla de error amigable y recuperación de datos guardados dañados.

**Calidad:** 183 pruebas automáticas (`npm test`), incluidos casos límite (1 dato, todos iguales, vacíos, negativos, 100 000 datos) y archivos reales de Excel y CSV.
