import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { Document, Packer, Paragraph, TextRun, PageBreak } from 'docx'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

/**
 * Converte um arquivo PDF (File/Blob) em um Blob .docx.
 * Extrai o texto página por página com o pdfjs-dist e gera o
 * documento com a biblioteca docx. Cada página do PDF vira uma
 * página no Word (quebra de página entre elas).
 *
 * @param {File} file - arquivo .pdf
 * @param {(done: number, total: number) => void} [onProgress] - chamado a cada página extraída
 * @returns {Promise<{ blob: Blob, fileName: string, pageCount: number, totalChars: number }>}
 */
export async function convertPdfToDocx(file, onProgress) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const pageCount = pdf.numPages

  const children = []
  let totalChars = 0

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const textContent = await page.getTextContent()

    // Reconstrói as linhas: cada item com hasEOL termina uma linha.
    const lines = []
    let currentLine = ''
    for (const item of textContent.items) {
      if ('str' in item) {
        currentLine += item.str
        totalChars += item.str.length
        if (item.hasEOL) {
          lines.push(currentLine)
          currentLine = ''
        } else if (item.str && !item.str.endsWith(' ')) {
          currentLine += ' '
        }
      }
    }
    if (currentLine.trim() !== '') lines.push(currentLine)

    if (pageNum > 1) {
      children.push(new Paragraph({ children: [new PageBreak()] }))
    }

    if (lines.length === 0) {
      children.push(new Paragraph({ children: [new TextRun('')] }))
      continue
    }

    for (const line of lines) {
      children.push(
        new Paragraph({
          children: [new TextRun(line)],
        }),
      )
    }

    if (onProgress) onProgress(pageNum, pageCount)
  }

  const doc = new Document({
    sections: [{ children }],
  })

  const blob = await Packer.toBlob(doc)
  const fileName = file.name.replace(/\.pdf$/i, '') + '.docx'

  return { blob, fileName, pageCount, totalChars }
}

/** Conta as páginas de um PDF sem converter. */
export async function countPdfPages(file) {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  return pdf.numPages
}
