import { useCallback, useRef, useState } from 'react'
import { convertPdfToDocx, countPdfPages } from './pdfToDocx.js'

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function docxFileName(pdfName) {
  return pdfName.replace(/\.pdf$/i, '') + '.docx'
}

export default function App() {
  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(null)
  const [status, setStatus] = useState('idle') // idle | reading | converting | done | error
  const [progress, setProgress] = useState(0)
  const [progressLabel, setProgressLabel] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null) // { url, fileName, pageCount, totalChars }
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef(null)

  const resetResult = () => {
    if (result?.url) URL.revokeObjectURL(result.url)
    setResult(null)
    setProgress(0)
    setProgressLabel('')
    setError('')
  }

  const handleFile = useCallback(async (selectedFile) => {
    resetResult()
    setError('')
    setPageCount(null)

    if (!selectedFile) return
    if (!/\.pdf$/i.test(selectedFile.name) && selectedFile.type !== 'application/pdf') {
      setError('Selecione um arquivo .pdf.')
      setFile(null)
      return
    }

    setFile(selectedFile)
    setStatus('reading')
    setProgressLabel('Lendo o PDF…')
    try {
      const pages = await countPdfPages(selectedFile)
      setPageCount(pages)
      setStatus('idle')
      setProgressLabel('')
    } catch (err) {
      console.error(err)
      setError('Não foi possível ler este PDF. Verifique se o arquivo não está corrompido ou protegido por senha.')
      setStatus('error')
      setFile(null)
    }
  }, [result])

  const handleConvert = async () => {
    if (!file) return
    resetResult()
    setStatus('converting')
    setProgress(0)
    try {
      const converted = await convertPdfToDocx(file, (done, total) => {
        setProgress(Math.round((done / total) * 100))
        setProgressLabel(`Extraindo texto… página ${done} de ${total}`)
      })
      const url = URL.createObjectURL(converted.blob)
      setResult({ url, ...converted })
      setProgress(100)
      setProgressLabel('Conversão concluída.')
      setStatus('done')
    } catch (err) {
      console.error(err)
      setError('A conversão falhou. O PDF pode estar corrompido ou protegido por senha.')
      setStatus('error')
      setProgressLabel('')
    }
  }

  const handleClear = () => {
    resetResult()
    setFile(null)
    setPageCount(null)
    setStatus('idle')
    if (inputRef.current) inputRef.current.value = ''
  }

  const onDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    const dropped = event.dataTransfer.files?.[0]
    if (dropped) handleFile(dropped)
  }

  const converting = status === 'converting'
  const percent = progress

  return (
    <div className="page">
      <main className="card">
        <header>
          <h1>PDF para Word</h1>
          <p className="subtitle">
            Transforme um PDF em um arquivo Word (.docx) direto no navegador.
            Nada é enviado para nenhum servidor: o arquivo fica no seu computador.
          </p>
        </header>

        <div
          className={`dropzone ${isDragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
          onClick={() => !converting && inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); if (!converting) setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' && !converting) inputRef.current?.click() }}
        >
          <span className="drop-icon" aria-hidden="true">📄</span>
          {file ? (
            <p><strong>{file.name}</strong></p>
          ) : (
            <p>
              <strong>Arraste um PDF aqui</strong>
              <br />ou clique para escolher um arquivo
            </p>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            hidden
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>

        {file && (
          <section className="file-info" aria-live="polite">
            <div><span>Arquivo</span><strong>{file.name}</strong></div>
            <div><span>Tamanho</span><strong>{formatSize(file.size)}</strong></div>
            <div>
              <span>Páginas</span>
              <strong>{status === 'reading' ? 'Contando…' : pageCount ?? '—'}</strong>
            </div>
            {result && (
              <div><span>Arquivo gerado</span><strong>{result.fileName}</strong></div>
            )}
          </section>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        {(status === 'converting' || status === 'done') && (
          <div className="progress-wrap">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${percent}%` }} />
            </div>
            <p className="progress-label">{progressLabel} {status === 'converting' ? `${percent}%` : ''}</p>
          </div>
        )}

        <div className="actions">
          <button
            className="primary"
            onClick={handleConvert}
            disabled={!file || converting || status === 'reading'}
          >
            {converting ? 'Convertendo…' : 'Converter para Word'}
          </button>

          {status === 'done' && result && (
            <a className="primary download" href={result.url} download={result.fileName}>
              Baixar {result.fileName}
            </a>
          )}

          {(file || result) && (
            <button className="secondary" onClick={handleClear} disabled={converting}>
              Limpar
            </button>
          )}
        </div>

        {status === 'done' && result && (
          <p className="success" role="status">
            Pronto! {result.pageCount} {result.pageCount === 1 ? 'página convertida' : 'páginas convertidas'}
            {result.totalChars === 0
              ? ' — nenhum texto foi encontrado no PDF.'
              : `. ${result.totalChars.toLocaleString('pt-BR')} caracteres extraídos.`}
          </p>
        )}

        <section className="limits">
          <h2>Limites da conversão</h2>
          <ul>
            <li>PDFs com texto funcionam melhor: o texto é extraído e recriado no Word.</li>
            <li>Layout, imagens e tabelas não são preservados perfeitamente.</li>
            <li>PDFs digitalizados (escaneados) sem camada de texto geram um documento vazio — é preciso OCR antes.</li>
            <li>PDFs protegidos por senha não podem ser convertidos aqui.</li>
          </ul>
        </section>
      </main>

      <footer>
        Conversão 100% no seu navegador. Seu PDF não sai do seu computador.
      </footer>
    </div>
  )
}
