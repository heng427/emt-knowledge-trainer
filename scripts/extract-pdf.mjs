#!/usr/bin/env node
/**
 * 零依賴 PDF 文字抽取工具（使用 macOS 原生 PDFKit via JXA）。
 *
 * 用法：
 *   node scripts/extract-pdf.mjs
 *     → 將 doc/ 下所有 .pdf 抽成純文字檔至 doc/extracted/<basename>.txt
 *
 *   node scripts/extract-pdf.mjs --file <pdfPath> --from 1 --to 10
 *     → 印出指定頁碼範圍（1-based）
 *
 *   node scripts/extract-pdf.mjs --file <pdfPath> --search <keyword>
 *     → 搜尋包含關鍵字的頁碼與前後文摘要
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const DOC_DIR = path.resolve(process.cwd(), 'doc');
const OUT_DIR = path.join(DOC_DIR, 'extracted');

function parseArgs(argv) {
  const args = { file: null, from: 1, to: null, search: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--file' && argv[i + 1]) args.file = argv[++i];
    else if (k === '--from' && argv[i + 1]) args.from = Number(argv[++i]);
    else if (k === '--to' && argv[i + 1]) args.to = Number(argv[++i]);
    else if (k === '--search' && argv[i + 1]) args.search = argv[++i];
  }
  return args;
}

function extractPdfViaPdfKit(pdfPath) {
  const absPath = path.resolve(pdfPath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`找不到 PDF 檔案：${absPath}`);
  }

  const jxaScript = `
    ObjC.import("PDFKit");
    ObjC.import("Foundation");
    function run(argv) {
      const pdfPath = argv[0];
      const outPath = argv[1];
      const url = $.NSURL.fileURLWithPath(pdfPath);
      const doc = $.PDFDocument.alloc.initWithURL(url);
      if (!doc || doc.isNil()) {
        throw new Error("無法開啟 PDF: " + pdfPath);
      }
      const count = doc.pageCount;
      let parts = [];
      for (let i = 0; i < count; i++) {
        const pageStr = ObjC.unwrap(doc.pageAtIndex(i).string) || "";
        parts.push("=== PAGE " + (i + 1) + " ===\\n" + pageStr);
      }
      const fullText = parts.join("\\n\\n");
      const nsStr = $.NSString.stringWithString(fullText);
      const ok = nsStr.writeToFileAtomicallyEncodingError(outPath, true, $.NSUTF8StringEncoding, null);
      if (!ok) {
        throw new Error("寫入輸出檔失敗: " + outPath);
      }
      return String(count);
    }
  `;

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const baseName = path.basename(absPath, path.extname(absPath));
  const outPath = path.join(OUT_DIR, `${baseName}.txt`);

  const pageCountStr = execFileSync(
    'osascript',
    ['-l', 'JavaScript', '-e', jxaScript, absPath, outPath],
    { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 }
  ).trim();

  return {
    pdfPath: absPath,
    outPath,
    pageCount: Number(pageCountStr),
  };
}

function splitPages(fullText) {
  const chunks = fullText.split(/^=== PAGE (\d+) ===\n/m);
  const pages = [];
  for (let i = 1; i < chunks.length; i += 2) {
    pages.push({ page: Number(chunks[i]), text: chunks[i + 1] ?? '' });
  }
  return pages;
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.file) {
    const res = extractPdfViaPdfKit(args.file);
    const content = fs.readFileSync(res.outPath, 'utf8');
    const pages = splitPages(content);

    if (args.search) {
      const kw = args.search.toLowerCase();
      const hits = pages.filter((p) => p.text.toLowerCase().includes(kw));
      console.log(`檔案：${path.basename(res.pdfPath)}（共 ${res.pageCount} 頁），搜尋「${args.search}」命中 ${hits.length} 頁：`);
      for (const h of hits) {
        const lines = h.text
          .split('\n')
          .filter((l) => l.toLowerCase().includes(kw))
          .slice(0, 5);
        console.log(`\n[PAGE ${h.page}]`);
        for (const line of lines) console.log(`  ${line.trim()}`);
      }
      return;
    }

    const from = Math.max(1, args.from || 1);
    const to = Math.min(res.pageCount, args.to || res.pageCount);
    console.log(`檔案：${path.basename(res.pdfPath)}（共 ${res.pageCount} 頁），顯示第 ${from}–${to} 頁：\n`);
    for (const p of pages) {
      if (p.page >= from && p.page <= to) {
        console.log(`=== PAGE ${p.page} ===\n${p.text}`);
      }
    }
    return;
  }

  if (!fs.existsSync(DOC_DIR)) {
    console.error(`找不到 doc 資料夾：${DOC_DIR}`);
    process.exit(1);
  }

  const pdfFiles = fs
    .readdirSync(DOC_DIR)
    .filter((f) => f.toLowerCase().endsWith('.pdf'))
    .sort();

  if (pdfFiles.length === 0) {
    console.log('doc/ 資料夾中沒有 PDF 檔案。');
    return;
  }

  console.log(`開始抽取 ${pdfFiles.length} 份 PDF 至 ${path.relative(process.cwd(), OUT_DIR)}/ ...`);
  for (const file of pdfFiles) {
    const full = path.join(DOC_DIR, file);
    const res = extractPdfViaPdfKit(full);
    console.log(`✓ ${file}（${res.pageCount} 頁）→ ${path.relative(process.cwd(), res.outPath)}`);
  }
}

main();
