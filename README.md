# PDF para Word

Web app em React para transformar um PDF em um arquivo Word (.docx).

A conversão acontece **100% no navegador**: o PDF não é enviado para nenhum servidor. O texto é extraído página por página com o `pdfjs-dist` e o arquivo `.docx` é gerado com a biblioteca `docx`. Cada página do PDF vira uma página no Word (com quebra de página entre elas), e o nome do arquivo gerado mantém o nome original, trocando `.pdf` por `.docx`.

## Como rodar

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (geralmente http://localhost:5173).

## Como gerar a versão de produção

```bash
npm run build
```

Os arquivos gerados ficam na pasta `dist/`. Para testar a versão de produção:

```bash
npm run preview
```

## Como usar

1. Arraste um PDF para a área indicada ou clique para escolher o arquivo.
2. Clique em **Converter para Word**.
3. Depois da conversão, clique em **Baixar** para salvar o arquivo `.docx`.

## Limites da conversão

- PDFs com texto funcionam melhor: o texto é extraído e recriado no Word.
- Layout, imagens e tabelas não são preservados perfeitamente.
- PDFs digitalizados (escaneados) sem camada de texto geram um documento vazio — é preciso OCR antes.
- PDFs protegidos por senha não podem ser convertidos aqui.

## Tecnologias

- Vite + React (JavaScript)
- `pdfjs-dist` — extração de texto do PDF
- `docx` — geração do arquivo `.docx`
