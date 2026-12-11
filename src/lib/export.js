import { moneyPdf, plain, fmtDate, amountInWords, num, round2 } from './format';
import { stateName } from './gst';
import { accLines, lineQty } from './accessories';

const SHOP_DEFAULT = 'My Mobile Shop';

const blank = (v) => v === '' || v === null || v === undefined;

// Every PDF uses Arimo (embedded, has ₹, same widths as Helvetica) instead of the built-in Helvetica (no ₹)
const PDF_FONT = 'Arimo';

async function loadPdf() {
  const [{ jsPDF: Base }, { autoTable }, { addPdfFont }] = await Promise.all([import('jspdf'), import('jspdf-autotable'), import('./pdfFont')]);
  // new jsPDF(...) comes back with the font already registered and selected
  function jsPDF(...args) {
    return addPdfFont(new Base(...args));
  }
  return { jsPDF, autoTable };
}

const imgFormat = (dataUrl) => (dataUrl?.startsWith('data:image/png') ? 'PNG' : 'JPEG');

/** Letterhead used by every PDF. Returns the y position below it. */
function drawHeader(doc, settings, title, rightLines = []) {
  const W = doc.internal.pageSize.getWidth();
  const M = 14;
  let x = M;
  const top = 14;
  if (settings?.logo) {
    try {
      doc.addImage(settings.logo, imgFormat(settings.logo), M, top, 20, 20);
      x = M + 25;
    } catch {
      /* unreadable logo - skip it */
    }
  }
  doc.setTextColor(0);
  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(17);
  doc.text(settings?.shopName || SHOP_DEFAULT, x, top + 6);
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(70);
  const info = [
    settings?.address,
    [settings?.phone && `Ph: ${settings.phone}`, settings?.email].filter(Boolean).join('  |  '),
    settings?.gstin && `GSTIN: ${settings.gstin}`,
  ].filter(Boolean);
  let y = top + 11;
  for (const line of info) {
    const wrapped = doc.splitTextToSize(line, W / 2 - 10);
    doc.text(wrapped, x, y);
    y += wrapped.length * 4;
  }

  doc.setTextColor(0);
  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(14);
  doc.text(title.toUpperCase(), W - M, top + 6, { align: 'right' });
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(9);
  let ry = top + 12;
  for (const l of rightLines) {
    doc.text(l, W - M, ry, { align: 'right' });
    ry += 4.6;
  }

  const lineY = Math.max(y, ry, top + 22) + 3;
  doc.setDrawColor(0);
  doc.setLineWidth(0.6);
  doc.line(M, lineY, W - M, lineY);
  return lineY + 6;
}

function drawFooter(doc, settings) {
  const pages = doc.getNumberOfPages();
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(120);
    doc.text(`${settings?.shopName || SHOP_DEFAULT} · Generated ${new Date().toLocaleString('en-IN')}`, 14, H - 8);
    doc.text(`Page ${i} of ${pages}`, W - 14, H - 8, { align: 'right' });
  }
}

const tableTheme = {
  theme: 'grid',
  styles: { font: PDF_FONT, fontSize: 8.5, cellPadding: 2.2, textColor: 20, lineColor: 200, lineWidth: 0.2 },
  headStyles: { fillColor: [10, 10, 10], textColor: 255, fontStyle: 'bold', lineColor: [10, 10, 10] },
  footStyles: { fillColor: [235, 235, 235], textColor: 0, fontStyle: 'bold' },
  alternateRowStyles: { fillColor: [248, 248, 248] },
  margin: { left: 14, right: 14 },
};

/**
 * Print without a pop-up (#36). The PDF is made after an await, so a new tab opened then is often
 * blocked (mobile Safari above all). Computers print from a hidden frame on this page; phones open
 * the PDF in a tab, and if that is blocked the PDF is downloaded so it can still be printed.
 */
function printDoc(doc, name) {
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  if (!mobile) {
    const url = doc.output('bloburl');
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    frame.onload = () => {
      setTimeout(() => {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch {
          if (!window.open(url, '_blank')) doc.save(`${name}.pdf`);
        }
      }, 250);
      setTimeout(() => frame.remove(), 120000);
    };
    frame.src = url;
    document.body.appendChild(frame);
    return;
  }
  doc.autoPrint();
  const win = window.open(doc.output('bloburl'), '_blank');
  if (!win) doc.save(`${name}.pdf`);
}

/**
 * How a finished PDF leaves: 'save' downloads it, 'print' opens the print dialog,
 * 'blob' returns it as a File (for WhatsApp sharing and the in-app preview).
 */
function finish(doc, name, output = 'save') {
  if (output === 'blob') return new File([doc.output('blob')], `${name}.pdf`, { type: 'application/pdf' });
  if (output === 'print') {
    printDoc(doc, name);
    return null;
  }
  doc.save(`${name}.pdf`);
  return null;
}

/**
 * Generic report PDF.
 * columns: [{ header, key, align?: 'right', money?: true }]
 */
export async function exportTablePdf({ settings, title, rightLines = [], meta = [], columns, rows, foot, summary = [], filename, landscape, output = 'save' }) {
  const { jsPDF, autoTable } = await loadPdf();
  const doc = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
  let y = drawHeader(doc, settings, title, rightLines);

  if (meta.length) {
    doc.setFontSize(9);
    for (const [k, v] of meta) {
      doc.setFont(PDF_FONT, 'bold');
      doc.text(`${k}:`, 14, y);
      doc.setFont(PDF_FONT, 'normal');
      doc.text(String(v ?? ''), 50, y);
      y += 5;
    }
    y += 2;
  }

  const cell = (c, r) => (c.money ? (blank(r[c.key]) ? '' : plain(r[c.key])) : r[c.key] ?? '');
  autoTable(doc, {
    ...tableTheme,
    startY: y,
    head: [columns.map((c) => c.header)],
    body: rows.map((r) => columns.map((c) => cell(c, r))),
    foot: foot ? [columns.map((c) => cell(c, foot))] : undefined,
    showFoot: 'lastPage',
    columnStyles: Object.fromEntries(columns.map((c, i) => [i, c.align === 'right' || c.money ? { halign: 'right' } : {}])),
  });

  if (summary.length) {
    let sy = doc.lastAutoTable.finalY + 8;
    const W = doc.internal.pageSize.getWidth();
    if (sy > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      sy = 20;
    }
    doc.setFontSize(10);
    for (const [k, v] of summary) {
      doc.setFont(PDF_FONT, 'normal');
      doc.text(k, W - 80, sy);
      doc.setFont(PDF_FONT, 'bold');
      doc.text(String(v), W - 14, sy, { align: 'right' });
      sy += 6;
    }
  }

  drawFooter(doc, settings);
  return finish(doc, filename, output);
}

/** Generic report Excel (.xlsx) with a letterhead block, bold header row and number formats. */
export async function exportExcel({ settings, title, meta = [], columns, rows, foot, summary = [], filename, sheetName }) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = settings?.shopName || SHOP_DEFAULT;
  const ws = wb.addWorksheet((sheetName || title).slice(0, 31));
  const span = Math.max(columns.length, 2);

  const addMerged = (text, font) => {
    const row = ws.addRow([text]);
    ws.mergeCells(row.number, 1, row.number, span);
    row.getCell(1).font = font;
    return row;
  };
  addMerged(settings?.shopName || SHOP_DEFAULT, { bold: true, size: 16 });
  const addr = [settings?.address, settings?.phone && `Ph: ${settings.phone}`, settings?.gstin && `GSTIN: ${settings.gstin}`]
    .filter(Boolean)
    .join('  |  ');
  if (addr) addMerged(addr, { size: 9, color: { argb: 'FF555555' } });
  addMerged(title, { bold: true, size: 13 });
  for (const [k, v] of meta) {
    const r = ws.addRow([k, v]);
    r.getCell(1).font = { bold: true };
  }
  ws.addRow([]);

  const head = ws.addRow(columns.map((c) => c.header));
  head.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A0A0A' } };
    c.border = { bottom: { style: 'thin' } };
    c.alignment = { vertical: 'middle' };
  });

  const val = (c, r) => (c.money ? (blank(r[c.key]) ? '' : num(r[c.key])) : r[c.key] ?? '');
  for (const r of rows) {
    const row = ws.addRow(columns.map((c) => val(c, r)));
    columns.forEach((c, i) => {
      if (c.money) row.getCell(i + 1).numFmt = '#,##0.00';
    });
  }
  if (foot) {
    const row = ws.addRow(columns.map((c) => val(c, foot)));
    row.eachCell((c, i) => {
      c.font = { bold: true };
      c.border = { top: { style: 'thin' } };
      if (columns[i - 1]?.money) c.numFmt = '#,##0.00';
    });
  }
  if (summary.length) {
    ws.addRow([]);
    for (const [k, v] of summary) {
      const r = ws.addRow([k, v]);
      r.getCell(1).font = { bold: true };
    }
  }

  columns.forEach((c, i) => {
    let w = c.header.length;
    for (const r of rows) w = Math.max(w, String(r[c.key] ?? '').length);
    ws.getColumn(i + 1).width = Math.min(Math.max(w + 2, 10), 50);
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${filename}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ------------------------------------------------------------------ invoice */

export async function invoicePdf(sale, settings, { action = 'download' } = {}) {
  const { jsPDF, autoTable } = await loadPdf();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 14;
  // margin scheme (used phones, Rule 32(5)): their GST is inside the price and never shown on the bill
  const marginTax = num(sale.marginTax);
  const normalTax = round2(num(sale.tax) - marginTax);
  const isMargin = (l) => Boolean(l.margin);
  const title = num(sale.taxPercent) > 0 && (normalTax > 0 || !sale.marginScheme) ? 'Tax Invoice' : 'Invoice';
  let y = drawHeader(doc, settings, title, [`No: ${sale.invoiceNo}`, `Date: ${fmtDate(sale.date)}`]);

  // bill to
  doc.setFontSize(8);
  doc.setTextColor(110);
  doc.text('BILL TO', M, y);
  doc.setTextColor(0);
  doc.setFontSize(11);
  doc.setFont(PDF_FONT, 'bold');
  doc.text(sale.customerName || 'Walk-in Customer', M, y + 5.5);
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(9);
  let by = y + 10.5;
  const taxInvoice = sale.marginScheme ? normalTax > 0 : num(sale.tax) > 0;
  const gstBill = num(sale.tax) > 0;
  const custLines = [
    sale.customerPhone && `Ph: ${sale.customerPhone}`,
    sale.customerAddress,
    gstBill && sale.customerGstin && `GSTIN: ${sale.customerGstin}`,
    gstBill && sale.placeOfSupply && `Place of supply: ${sale.placeOfSupply}-${stateName(sale.placeOfSupply)}`,
  ];
  for (const l of custLines.filter(Boolean)) {
    const w = doc.splitTextToSize(l, W / 2);
    doc.text(w, M, by);
    by += w.length * 4.3;
  }

  doc.setFontSize(8);
  doc.setTextColor(110);
  doc.text('PAYMENT', W - M, y, { align: 'right' });
  doc.setTextColor(0);
  doc.setFontSize(9);
  doc.text(sale.mode || 'Cash', W - M, y + 5.5, { align: 'right' });
  y = Math.max(by, y + 12) + 3;

  // customer copy: no internal details (condition, stock SN)
  const device = (it) => [it.brand, it.model, it.variant, it.color].filter(Boolean).join(' ');
  const imeis = (it) => [it.imei, it.imei2].filter(Boolean).join('\n');
  // accessories: name × qty @ rate, serial numbers in the IMEI column
  const acc = accLines(sale);
  const accName = (l) => (lineQty(l) > 1 ? `${l.name}\n${lineQty(l)} x ${plain(l.rate)}` : l.name);
  const accSerials = (l) => ((l.serials || []).length ? l.serials.join('\n') : '-');
  const itemHead = acc.length ? 'Item' : 'Device';
  const idHead = acc.length ? 'IMEI / Serial' : 'IMEI';
  const n0 = sale.items.length;
  autoTable(doc, {
    ...tableTheme,
    startY: y,
    ...(taxInvoice
      ? {
          head: [['#', itemHead, 'HSN', idHead, 'Warranty', 'Taxable value', `GST ${sale.taxPercent}%`, 'Amount']],
          body: [
            ...sale.items.map((it, i) => {
              const taxable = it.taxable ?? it.price;
              const gst = it.gst ?? 0;
              if (isMargin(it)) return [i + 1, device(it), it.hsn || settings?.hsnDefault || '8517', imeis(it), it.warranty || '-', 'Margin scheme', '-', plain(num(taxable) + num(gst))];
              return [i + 1, device(it), it.hsn || settings?.hsnDefault || '8517', imeis(it), it.warranty || '-', plain(taxable), plain(gst), plain(taxable + gst)];
            }),
            ...acc.map((l, i) => {
              const taxable = l.taxable ?? l.amount;
              const gst = l.gst ?? 0;
              return [n0 + i + 1, accName(l), l.hsn || settings?.hsnDefault || '8517', accSerials(l), l.warranty || '-', plain(taxable), plain(gst), plain(num(taxable) + num(gst))];
            }),
          ],
          columnStyles: { 0: { cellWidth: 8 }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' } },
        }
      : {
          head: [['#', itemHead, idHead, 'Warranty', 'Amount']],
          body: [
            ...sale.items.map((it, i) => [i + 1, device(it), imeis(it), it.warranty || '-', plain(it.price)]),
            ...acc.map((l, i) => [n0 + i + 1, accName(l), accSerials(l), l.warranty || '-', plain(l.amount)]),
          ],
          columnStyles: { 0: { cellWidth: 9 }, 4: { halign: 'right' } },
        }),
  });

  // totals
  let ty = doc.lastAutoTable.finalY + 6;
  if (ty > doc.internal.pageSize.getHeight() - 70) {
    doc.addPage();
    ty = 20;
  }
  const lines = [];
  if (taxInvoice && sale.marginScheme) {
    // normal-GST items (new phones, accessories) show their tax; margin-scheme phones only their price
    const normal = [...sale.items, ...acc].filter((l) => !isMargin(l));
    const marginValue = round2([...sale.items, ...acc].filter(isMargin).reduce((t, l) => t + num(l.taxable) + num(l.gst), 0));
    if (num(sale.discount)) lines.push(['Discount given', `- ${moneyPdf(sale.discount)}`]);
    lines.push(['Used phones (margin scheme)', moneyPdf(marginValue)]);
    lines.push(['Taxable value (other items)', moneyPdf(round2(normal.reduce((t, l) => t + num(l.taxable), 0)))]);
    if (num(sale.igst)) lines.push([`IGST @ ${sale.taxPercent}%`, moneyPdf(normalTax)]);
    else {
      lines.push([`CGST @ ${num(sale.taxPercent) / 2}%`, moneyPdf(round2(normalTax / 2))]);
      lines.push([`SGST @ ${num(sale.taxPercent) / 2}%`, moneyPdf(round2(normalTax - round2(normalTax / 2)))]);
    }
  } else if (taxInvoice) {
    if (num(sale.discount)) lines.push(['Discount given', `- ${moneyPdf(sale.discount)}`]);
    lines.push(['Taxable value', moneyPdf(sale.taxable ?? num(sale.total) - num(sale.tax))]);
    if (num(sale.igst)) lines.push([`IGST @ ${sale.taxPercent}%`, moneyPdf(sale.igst)]);
    else {
      lines.push([`CGST @ ${num(sale.taxPercent) / 2}%`, moneyPdf(sale.cgst ?? num(sale.tax) / 2)]);
      lines.push([`SGST @ ${num(sale.taxPercent) / 2}%`, moneyPdf(sale.sgst ?? num(sale.tax) / 2)]);
    }
  } else {
    lines.push(['Subtotal', moneyPdf(sale.subtotal)]);
    if (num(sale.discount)) lines.push(['Discount', `- ${moneyPdf(sale.discount)}`]);
  }
  doc.setFontSize(9.5);
  for (const [k, v] of lines) {
    doc.text(k, W - 80, ty);
    doc.text(v, W - M, ty, { align: 'right' });
    ty += 5.5;
  }
  doc.setLineWidth(0.4);
  doc.line(W - 80, ty - 2, W - M, ty - 2);
  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(12);
  doc.text('Total', W - 80, ty + 4);
  doc.text(moneyPdf(sale.total), W - M, ty + 4, { align: 'right' });
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(9.5);
  ty += 10;
  doc.text('Received', W - 80, ty);
  doc.text(moneyPdf(sale.received), W - M, ty, { align: 'right' });
  if (num(sale.advance) > 0) {
    ty += 5.5;
    doc.text('Advance adjusted', W - 80, ty);
    doc.text(moneyPdf(sale.advance), W - M, ty, { align: 'right' });
  }
  if (num(sale.returned) > 0) {
    // the bill itself never changes; returns are separate credit notes
    ty += 5.5;
    doc.text('Returned (credit notes)', W - 80, ty);
    doc.text(`- ${moneyPdf(sale.returned)}`, W - M, ty, { align: 'right' });
    if (num(sale.refunded) > 0) {
      ty += 5.5;
      doc.text('Refunded', W - 80, ty);
      doc.text(moneyPdf(sale.refunded), W - M, ty, { align: 'right' });
    }
  }
  // return credit moved between this customer's bills (see withSettlement)
  for (const [label, v] of [['Credit used on other bills', sale.creditUsed], ['Return credit adjusted', sale.credit]]) {
    if (!(num(v) > 0)) continue;
    ty += 5.5;
    doc.text(label, W - 80, ty);
    doc.text(moneyPdf(v), W - M, ty, { align: 'right' });
  }
  const due = sale.due ?? num(sale.total) - num(sale.received);
  if (due > 0.004) {
    ty += 5.5;
    doc.setFont(PDF_FONT, 'bold');
    doc.text('Balance Due', W - 80, ty);
    doc.text(moneyPdf(due), W - M, ty, { align: 'right' });
    doc.setFont(PDF_FONT, 'normal');
  }

  // amount in words + terms (left column)
  let ly = doc.lastAutoTable.finalY + 6;
  doc.setFontSize(8);
  doc.setTextColor(110);
  doc.text('AMOUNT IN WORDS', M, ly);
  doc.setTextColor(0);
  doc.setFontSize(9);
  const words = doc.splitTextToSize(amountInWords(sale.total), W - 110);
  doc.text(words, M, ly + 5);
  ly += 7 + words.length * 4.3;

  if (sale.marginScheme) {
    doc.setFontSize(8);
    doc.setTextColor(40);
    const ml = doc.splitTextToSize(
      'Second-hand goods sold under the margin scheme (Rule 32(5), CGST Rules). GST is paid on the margin and is not charged separately; input tax credit is not available on these items.',
      W - 110,
    );
    doc.text(ml, M, ly + 1);
    doc.setTextColor(0);
    ly += 3 + ml.length * 3.8;
  }

  const terms = (settings?.invoiceTerms || '').trim();
  if (terms) {
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text('TERMS & CONDITIONS', M, ly + 3);
    doc.setTextColor(40);
    const tl = doc.splitTextToSize(terms, W - 110);
    doc.text(tl, M, ly + 8);
    ly += 10 + tl.length * 3.8;
  }

  // signatures
  const sy = Math.max(ly, ty) + 22;
  doc.setTextColor(0);
  doc.setFontSize(9);
  doc.setLineWidth(0.3);
  doc.line(M, sy, M + 55, sy);
  doc.text("Customer's Signature", M, sy + 5);
  doc.line(W - M - 60, sy, W - M, sy);
  doc.text(`For ${settings?.shopName || SHOP_DEFAULT}`, W - M, sy + 5, { align: 'right' });

  if (settings?.invoiceFooter) {
    doc.setFontSize(9);
    doc.setFont(PDF_FONT, 'bold');
    doc.text(settings.invoiceFooter, W / 2, sy + 16, { align: 'center' });
  }

  drawFooter(doc, settings);
  return finish(doc, sale.invoiceNo, action === 'download' ? 'save' : action);
}

/** Credit Note (sales return) / Debit Note (purchase return) - same layout as the other vouchers. */
export async function returnNotePdf(note, settings, { refunded = 0, output = 'save' } = {}) {
  const sale = note.kind === 'sale';
  const gst = sale && num(note.tax) > 0;
  const rate = num(note.taxPercent);
  const rs = (v) => `₹${plain(v)}`;
  const adjusted = num(note.total) - num(refunded);
  return exportTablePdf({
    output,
    settings,
    title: sale ? (gst ? 'Credit Note' : 'Sales Return') : 'Debit Note',
    rightLines: [`No: ${note.returnNo}`, `Date: ${fmtDate(note.date)}`],
    meta: [
      [sale ? 'Customer' : 'Supplier', [note.partyName, note.partyPhone].filter(Boolean).join(' · ')],
      ...(note.customerGstin ? [['GSTIN', note.customerGstin]] : []),
      ...(gst && note.placeOfSupply ? [['Place of supply', `${note.placeOfSupply}-${stateName(note.placeOfSupply)}`]] : []),
      [sale ? 'Against invoice' : 'Against purchase', `${note.billNo} dated ${fmtDate(note.billDate)}`],
      ...(note.reason ? [['Reason', note.reason]] : []),
      ...(note.notes ? [['Notes', note.notes]] : []),
    ],
    columns: [
      { header: '#', key: 'n' },
      { header: accLines(note).length ? 'Item' : 'Device', key: 'device' },
      { header: accLines(note).length ? 'IMEI / Serial' : 'IMEI', key: 'imei' },
      ...(gst
        ? [
            { header: 'HSN', key: 'hsn' },
            { header: 'Taxable', key: 'taxable', money: true },
            { header: `GST ${rate}%`, key: 'gst', money: true },
          ]
        : []),
      { header: 'Amount', key: 'value', money: true },
    ],
    rows: [
      ...note.items.map((i, n) => ({
        n: n + 1,
        device: [i.brand, i.model, i.variant, i.color].filter(Boolean).join(' '),
        imei: [i.imei, i.imei2].filter(Boolean).join(' / '),
        hsn: i.hsn || settings?.hsnDefault || '',
        taxable: i.taxable,
        gst: i.gst,
        value: i.value,
      })),
      ...accLines(note).map((l, n) => ({
        n: note.items.length + n + 1,
        device: `${l.name} x ${lineQty(l)}`,
        imei: (l.serials || []).join(' / ') || '-',
        hsn: l.hsn || settings?.hsnDefault || '',
        taxable: l.taxable,
        gst: l.gst,
        value: l.value,
      })),
    ],
    summary: [
      ...(gst
        ? [
            ['Taxable value', rs(note.taxable)],
            ...(num(note.igst) > 0
              ? [[`IGST ${rate}%`, rs(note.igst)]]
              : [
                  [`CGST ${rate / 2}%`, rs(note.cgst)],
                  [`SGST ${rate / 2}%`, rs(note.sgst)],
                ]),
          ]
        : []),
      [sale ? 'Total credit' : 'Total debit', rs(note.total)],
      [sale ? 'Refunded' : 'Refund received', rs(refunded)],
      ...(Math.abs(adjusted) > 0.004 ? [[`Adjusted against ${note.billNo}`, rs(adjusted)]] : []),
    ],
    filename: note.returnNo,
  });
}

/** Purchase voucher (also used from the purchases list). */
export function purchaseVoucherPdf(p, settings, { output = 'save' } = {}) {
  const due = num(p.due ?? num(p.total) - num(p.paid));
  return exportTablePdf({
    output,
    settings,
    title: 'Purchase Voucher',
    rightLines: [`No: ${p.purchaseNo}`, `Date: ${fmtDate(p.date)}`],
    meta: [
      ['Supplier', p.partyName],
      ...(p.supplierBillNo ? [['Supplier bill', p.supplierBillNo]] : []),
    ],
    columns: [
      { header: '#', key: 'n' },
      { header: accLines(p).length ? 'Item' : 'Device', key: 'device' },
      { header: accLines(p).length ? 'IMEI / Serial' : 'IMEI', key: 'imei' },
      { header: 'Condition', key: 'cond' },
      { header: 'Amount', key: 'price', money: true },
    ],
    rows: [
      ...p.items.map((i, n) => ({
        n: n + 1,
        device: [i.brand, i.model, i.variant, i.color].filter(Boolean).join(' '),
        imei: [i.imei, i.imei2].filter(Boolean).join(' / '),
        cond: i.condition,
        price: i.price,
      })),
      ...accLines(p).map((l, n) => ({
        n: p.items.length + n + 1,
        device: `${l.name} x ${lineQty(l)} @ ${plain(l.rate)}`,
        imei: (l.serials || []).join(' / ') || '-',
        cond: 'New',
        price: l.amount,
      })),
    ],
    summary: [
      ['Subtotal', `₹${plain(p.subtotal)}`],
      ...(num(p.otherCharges) ? [['Other charges', `₹${plain(p.otherCharges)}`]] : []),
      ...(num(p.discount) ? [['Discount', `- ₹${plain(p.discount)}`]] : []),
      ['Total', `₹${plain(p.total)}`],
      ['Paid', `₹${plain(p.paid)}`],
      ...(num(p.advance) > 0 ? [['Advance adjusted', `₹${plain(p.advance)}`]] : []),
      ...(num(p.returned) > 0 ? [['Returned (debit notes)', `- ₹${plain(p.returned)}`], ['Refund received', `₹${plain(p.refunded)}`]] : []),
      ...(num(p.creditUsed) > 0 ? [['Credit used on other purchases', `₹${plain(p.creditUsed)}`]] : []),
      ...(num(p.credit) > 0 ? [['Return credit adjusted', `₹${plain(p.credit)}`]] : []),
      [due < -0.004 ? 'Supplier owes' : 'Balance', `₹${plain(Math.abs(due))}`],
    ],
    filename: p.purchaseNo,
  });
}

/* ------------------------------------------------------------------ sales / purchase register */
// Standard register exports (like Tally / Vyapar): a Summary, a bill-wise sheet and an item-wise
// sheet with every phone's IMEI and every accessory. Built from lib/registers.js.

const XL = {
  ink: 'FF111827',
  head: 'FF1F2937',
  zebra: 'FFF5F6F8',
  line: 'FFE2E5EA',
  total: 'FFE5E7EB',
  muted: 'FF6B7280',
  status: {
    Paid: ['FFDCFCE7', 'FF166534'],
    Settled: ['FFDBEAFE', 'FF1E40AF'],
    Due: ['FFFEF3C7', 'FF92400E'],
    'Refund owed': ['FFFEE2E2', 'FF991B1B'],
    'Supplier owes': ['FFFEE2E2', 'FF991B1B'],
    'In stock': ['FFDCFCE7', 'FF166534'],
    'At repair': ['FFFEF3C7', 'FF92400E'],
  },
};
const XL_MONEY = '"₹"#,##0.00;[Red]-"₹"#,##0.00';
// a date cell Excel can sort and filter (UTC, so Indian time never shifts it a day back)
const xlDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : null;
};
const thin = (argb) => ({ style: 'thin', color: { argb } });

/** Letterhead rows; returns the next free row number. */
function xlLetterhead(ws, settings, title, sub, span) {
  const merged = (text, font, fill, height) => {
    const row = ws.addRow([text]);
    ws.mergeCells(row.number, 1, row.number, span);
    const c = row.getCell(1);
    c.font = font;
    c.alignment = { vertical: 'middle' };
    if (fill) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
    if (height) row.height = height;
    return row;
  };
  merged(`  ${settings?.shopName || ''}`, { bold: true, size: 16, color: { argb: 'FFFFFFFF' } }, XL.ink, 30);
  const addr = [settings?.address, settings?.phone && `Ph: ${settings.phone}`, settings?.gstin && `GSTIN: ${settings.gstin}`].filter(Boolean).join('   |   ');
  if (addr) merged(`  ${addr}`, { size: 9, color: { argb: 'FFD1D5DB' } }, XL.ink, 18);
  merged(title, { bold: true, size: 13, color: { argb: XL.ink } }, null, 24);
  merged(sub, { size: 9, color: { argb: XL.muted } }, null, 16);
  ws.addRow([]);
  return ws.rowCount + 1;
}

/**
 * A styled table. columns: [{ header, key, type: 'text'|'code'|'date'|'money'|'int'|'status'|'flag', width, sum }]
 * Totals use SUBTOTAL(109) so they follow the Excel filter. Returns { headRow, lastRow }.
 */
function xlTable(ws, columns, rows, { totalLabel = 'TOTAL' } = {}) {
  const head = ws.addRow(columns.map((c) => c.header));
  head.height = 22;
  head.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.head } };
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    c.border = { top: thin(XL.head), bottom: thin(XL.head), left: thin('FF374151'), right: thin('FF374151') };
  });
  const first = head.number + 1;
  rows.forEach((r, n) => {
    const row = ws.addRow(
      columns.map((c) => {
        const v = r[c.key];
        if (c.type === 'date') return xlDate(v);
        if (c.type === 'money' || c.type === 'int') return v === '' || v === null || v === undefined ? null : num(v);
        return v === null || v === undefined ? '' : String(v);
      }),
    );
    columns.forEach((c, i) => {
      const cell = row.getCell(i + 1);
      cell.border = { bottom: thin(XL.line), left: thin(XL.line), right: thin(XL.line) };
      cell.alignment = { vertical: 'middle', wrapText: c.type === 'text' };
      if (n % 2) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.zebra } };
      if (c.type === 'money') cell.numFmt = XL_MONEY;
      if (c.type === 'int') cell.alignment = { horizontal: 'center', vertical: 'middle' };
      if (c.type === 'date') {
        cell.numFmt = 'dd-mmm-yyyy';
        cell.alignment = { horizontal: 'left', vertical: 'middle' };
      }
      if (c.type === 'code') {
        cell.numFmt = '@'; // IMEI / serial stay text - never 3.5E+14
        cell.font = { name: 'Consolas', size: 10 };
      }
      if (c.type === 'status') {
        const key = Object.keys(XL.status).find((k) => String(r[c.key] || '').startsWith(k));
        const [bg, fg] = XL.status[key] || [null, 'FF374151'];
        if (bg) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.font = { bold: true, color: { argb: fg } };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }
      if (c.type === 'flag' && r[c.key]) cell.font = { bold: true, color: { argb: 'FF991B1B' } };
    });
  });
  const last = ws.rowCount;
  const tot = ws.addRow(columns.map(() => null));
  tot.height = 22;
  columns.forEach((c, i) => {
    const cell = tot.getCell(i + 1);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.total } };
    cell.font = { bold: true, color: { argb: XL.ink } };
    cell.border = { top: { style: 'medium', color: { argb: XL.ink } }, bottom: { style: 'medium', color: { argb: XL.ink } } };
    cell.alignment = { vertical: 'middle', horizontal: c.type === 'int' ? 'center' : undefined };
    if (i === 0) cell.value = `${totalLabel} (${rows.length})`;
    else if (c.sum && rows.length) {
      const L = ws.getColumn(i + 1).letter;
      cell.value = { formula: `SUBTOTAL(109,${L}${first}:${L}${last})`, result: round2(rows.reduce((t, r) => t + num(r[c.key]), 0)) };
      if (c.type === 'money') cell.numFmt = XL_MONEY;
    }
  });
  columns.forEach((c, i) => {
    let w = c.width || c.header.length + 2;
    if (!c.width) for (const r of rows.slice(0, 400)) w = Math.max(w, String(r[c.key] ?? '').length + 2);
    ws.getColumn(i + 1).width = Math.min(Math.max(w, c.type === 'money' ? 14 : 8), 46);
  });
  ws.views = [{ state: 'frozen', ySplit: head.number, xSplit: 0, activeCell: `A${first}` }];
  ws.autoFilter = { from: { row: head.number, column: 1 }, to: { row: head.number, column: columns.length } };
  ws.pageSetup = {
    orientation: 'landscape',
    paperSize: 9,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: `${head.number}:${head.number}`,
    margins: { left: 0.3, right: 0.3, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
  };
  return { headRow: head.number, lastRow: last };
}

function registerColumns(kind, showProfit) {
  const sale = kind === 'sale';
  const bills = sale
    ? [
        { header: 'Date', key: 'date', type: 'date', width: 13 },
        { header: 'Invoice No', key: 'no', type: 'text', width: 13 },
        { header: 'Customer', key: 'party', type: 'text', width: 24 },
        { header: 'Mobile', key: 'phone', type: 'code', width: 14 },
        { header: 'GSTIN', key: 'gstin', type: 'code', width: 17 },
        { header: 'Bill type', key: 'billType', type: 'text', width: 11 },
        { header: 'Phones', key: 'phones', type: 'int', sum: true, width: 9 },
        { header: 'Accessories', key: 'accPcs', type: 'int', sum: true, width: 12 },
        { header: 'Subtotal', key: 'subtotal', type: 'money', sum: true },
        { header: 'Discount', key: 'discount', type: 'money', sum: true },
        { header: 'Taxable value', key: 'taxable', type: 'money', sum: true },
        { header: 'CGST', key: 'cgst', type: 'money', sum: true },
        { header: 'SGST', key: 'sgst', type: 'money', sum: true },
        { header: 'IGST', key: 'igst', type: 'money', sum: true },
        { header: 'Bill total', key: 'total', type: 'money', sum: true },
        { header: 'Returned', key: 'returned', type: 'money', sum: true },
        { header: 'Received', key: 'paid', type: 'money', sum: true },
        { header: 'Due', key: 'due', type: 'money', sum: true },
        { header: 'Mode', key: 'mode', type: 'text', width: 13 },
        { header: 'Status', key: 'status', type: 'status', width: 13 },
        ...(showProfit ? [{ header: 'Cost', key: 'cost', type: 'money', sum: true }, { header: 'Profit', key: 'profit', type: 'money', sum: true }] : []),
      ]
    : [
        { header: 'Date', key: 'date', type: 'date', width: 13 },
        { header: 'Purchase No', key: 'no', type: 'text', width: 13 },
        { header: 'Supplier', key: 'party', type: 'text', width: 24 },
        { header: 'Supplier bill', key: 'supplierBill', type: 'code', width: 14 },
        { header: 'Phones', key: 'phones', type: 'int', sum: true, width: 9 },
        { header: 'Accessories', key: 'accPcs', type: 'int', sum: true, width: 12 },
        { header: 'Subtotal', key: 'subtotal', type: 'money', sum: true },
        { header: 'Other charges', key: 'other', type: 'money', sum: true },
        { header: 'Discount', key: 'discount', type: 'money', sum: true },
        { header: 'Total', key: 'total', type: 'money', sum: true },
        { header: 'Returned', key: 'returned', type: 'money', sum: true },
        { header: 'Paid', key: 'paid', type: 'money', sum: true },
        { header: 'Due', key: 'due', type: 'money', sum: true },
        { header: 'Mode', key: 'mode', type: 'text', width: 13 },
        { header: 'Status', key: 'status', type: 'status', width: 14 },
      ];
  const items = sale
    ? [
        { header: 'Date', key: 'date', type: 'date', width: 13 },
        { header: 'Invoice No', key: 'no', type: 'text', width: 13 },
        { header: 'Customer', key: 'party', type: 'text', width: 22 },
        { header: 'Type', key: 'type', type: 'text', width: 11 },
        { header: 'Item', key: 'item', type: 'text', width: 30 },
        { header: 'Condition', key: 'condition', type: 'text', width: 10 },
        { header: 'IMEI 1', key: 'imei1', type: 'code', width: 18 },
        { header: 'IMEI 2', key: 'imei2', type: 'code', width: 18 },
        { header: 'SN / Serial', key: 'sn', type: 'code', width: 16 },
        { header: 'HSN', key: 'hsn', type: 'code', width: 9 },
        { header: 'Qty', key: 'qty', type: 'int', sum: true, width: 7 },
        { header: 'Rate', key: 'rate', type: 'money' },
        { header: 'Taxable', key: 'taxable', type: 'money', sum: true },
        { header: 'GST', key: 'gst', type: 'money', sum: true },
        { header: 'Amount', key: 'amount', type: 'money', sum: true },
        { header: 'Warranty', key: 'warranty', type: 'text', width: 14 },
        { header: 'Returned on', key: 'returned', type: 'flag', width: 14 },
        ...(showProfit ? [{ header: 'Cost', key: 'cost', type: 'money', sum: true }, { header: 'Profit', key: 'profit', type: 'money', sum: true }] : []),
      ]
    : [
        { header: 'Date', key: 'date', type: 'date', width: 13 },
        { header: 'Purchase No', key: 'no', type: 'text', width: 13 },
        { header: 'Supplier', key: 'party', type: 'text', width: 22 },
        { header: 'Type', key: 'type', type: 'text', width: 11 },
        { header: 'Item', key: 'item', type: 'text', width: 30 },
        { header: 'Condition', key: 'condition', type: 'text', width: 10 },
        { header: 'IMEI 1', key: 'imei1', type: 'code', width: 18 },
        { header: 'IMEI 2', key: 'imei2', type: 'code', width: 18 },
        { header: 'SN / Serial', key: 'sn', type: 'code', width: 16 },
        { header: 'Battery %', key: 'battery', type: 'int', width: 10 },
        { header: 'Qty', key: 'qty', type: 'int', sum: true, width: 7 },
        { header: 'Rate', key: 'rate', type: 'money' },
        { header: 'Amount', key: 'amount', type: 'money', sum: true },
        { header: 'Status now', key: 'now', type: 'status', width: 18 },
        { header: 'Returned on', key: 'returned', type: 'flag', width: 14 },
      ];
  return { bills, items };
}

/** The summary lines shown on the Summary sheet and under the PDF table. */
function registerSummary(kind, t, showProfit) {
  if (kind === 'sale') {
    return [
      ['Bills', t.bills, 'int'],
      ['Phones sold', t.phones, 'int'],
      ['Accessory pieces sold', t.accPcs, 'int'],
      ['Subtotal (before discount)', t.subtotal, 'money'],
      ['Discount', t.discount, 'money'],
      ['Taxable value', t.taxable, 'money'],
      ['CGST', t.cgst, 'money'],
      ['SGST', t.sgst, 'money'],
      ['IGST', t.igst, 'money'],
      ['Total GST', t.tax, 'money'],
      ['Bill total', t.total, 'money', true],
      ['Returns (credit notes)', t.returned, 'money'],
      ['Net sales', round2(t.total - t.returned), 'money', true],
      ['Received', t.paid, 'money'],
      ['Due from customers', t.due, 'money', true],
      ...(t.owedBack ? [['Refund owed to customers', t.owedBack, 'money']] : []),
      ...(showProfit ? [['Cost of goods sold', t.cost, 'money'], ['Gross profit', t.profit, 'money', true]] : []),
    ];
  }
  return [
    ['Purchases', t.bills, 'int'],
    ['Phones bought', t.phones, 'int'],
    ['Accessory pieces bought', t.accPcs, 'int'],
    ['Subtotal', t.subtotal, 'money'],
    ['Other charges', t.other, 'money'],
    ['Discount', t.discount, 'money'],
    ['Purchase total', t.total, 'money', true],
    ['Returns (debit notes)', t.returned, 'money'],
    ['Net purchases', round2(t.total - t.returned), 'money', true],
    ['Paid', t.paid, 'money'],
    ['Due to suppliers', t.due, 'money', true],
    ...(t.owedBack ? [['Suppliers owe you', t.owedBack, 'money']] : []),
  ];
}

const registerTitle = (kind) => (kind === 'sale' ? 'Sales Register' : 'Purchase Register');

/**
 * Excel register: Summary · Bills · Items, colour-coded, filters on, frozen headers, live totals.
 *   reg: buildRegister(...) · opts: { settings, period, filter, showProfit, filename }
 */
export async function registerExcel(kind, reg, { settings, period = '', filter = '', showProfit = false, filename }) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = settings?.shopName || '';
  wb.created = new Date();
  const title = registerTitle(kind);
  const sub = [`Period: ${period}`, filter && `Filter: ${filter}`, `Generated ${new Date().toLocaleString('en-IN')}`].filter(Boolean).join('   ·   ');
  const cols = registerColumns(kind, showProfit);

  // Summary
  const ws = wb.addWorksheet('Summary', { properties: { tabColor: { argb: XL.ink } } });
  ws.getColumn(1).width = 34;
  ws.getColumn(2).width = 20;
  ws.getColumn(3).width = 4;
  ws.getColumn(4).width = 18;
  ws.getColumn(5).width = 10;
  ws.getColumn(6).width = 18;
  xlLetterhead(ws, settings, title, sub, 6);
  const sh = ws.addRow(['Summary', 'Amount']);
  sh.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.head } };
  });
  registerSummary(kind, reg.totals, showProfit).forEach(([k, v, type, strong], n) => {
    const r = ws.addRow([k, v]);
    const a = r.getCell(1);
    const b = r.getCell(2);
    [a, b].forEach((c) => {
      c.border = { bottom: thin(XL.line) };
      if (n % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.zebra } };
      if (strong) {
        c.font = { bold: true };
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.total } };
      }
    });
    if (type === 'money') b.numFmt = XL_MONEY;
    else b.alignment = { horizontal: 'right' };
  });
  if (kind === 'sale' && reg.modes.length) {
    ws.addRow([]);
    const mh = ws.addRow(['Payment mode', 'Bills', null, 'Amount']);
    [1, 2, 4].forEach((i) => {
      const c = mh.getCell(i);
      c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: XL.head } };
    });
    for (const m of reg.modes) {
      const r = ws.addRow([m.mode, m.bills, null, m.amount]);
      r.getCell(2).alignment = { horizontal: 'right' };
      r.getCell(4).numFmt = XL_MONEY;
    }
  }
  ws.views = [{ showGridLines: false }];

  // Bills
  const wsB = wb.addWorksheet('Bills', { properties: { tabColor: { argb: 'FF2563EB' } } });
  xlLetterhead(wsB, settings, `${title} - bill-wise`, sub, Math.min(cols.bills.length, 12));
  xlTable(wsB, cols.bills, reg.bills.map((b) => ({ ...b, billType: b.gstBill ? 'GST invoice' : 'Non-GST' })), { totalLabel: 'TOTAL BILLS' });

  // Items
  const wsI = wb.addWorksheet('Items', { properties: { tabColor: { argb: 'FF16A34A' } } });
  xlLetterhead(wsI, settings, `${title} - item-wise (every phone and accessory)`, sub, Math.min(cols.items.length, 12));
  xlTable(wsI, cols.items, reg.lines, { totalLabel: 'TOTAL ITEMS' });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${filename}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/**
 * PDF register (landscape): summary boxes, then each bill once with all its phones (IMEI) and
 * accessories underneath, bill total / paid / due / status, grand totals and the tax summary.
 */
export async function registerPdf(kind, reg, { settings, period = '', filter = '', showProfit = false, filename, output = 'save' }) {
  const { jsPDF, autoTable } = await loadPdf();
  const sale = kind === 'sale';
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 14;
  const t = reg.totals;
  let y = drawHeader(doc, settings, registerTitle(kind), [`Period: ${period}`, ...(filter ? [`Filter: ${filter}`] : [])]);

  // summary boxes
  const boxes = sale
    ? [
        ['Bills', String(t.bills)],
        ['Phones', String(t.phones)],
        ['Accessories', String(t.accPcs)],
        ['Bill total', `₹${plain(t.total)}`],
        ['Received', `₹${plain(t.paid)}`],
        ['Due', `₹${plain(t.due)}`],
        ...(showProfit ? [['Gross profit', `₹${plain(t.profit)}`]] : [['Total GST', `₹${plain(t.tax)}`]]),
      ]
    : [
        ['Purchases', String(t.bills)],
        ['Phones', String(t.phones)],
        ['Accessories', String(t.accPcs)],
        ['Total', `₹${plain(t.total)}`],
        ['Returned', `₹${plain(t.returned)}`],
        ['Paid', `₹${plain(t.paid)}`],
        ['Due', `₹${plain(t.due)}`],
      ];
  const gap = 3;
  const bw = (W - 2 * M - gap * (boxes.length - 1)) / boxes.length;
  boxes.forEach(([label, value], i) => {
    const x = M + i * (bw + gap);
    const dark = i === 3;
    doc.setDrawColor(210);
    doc.setFillColor(...(dark ? [17, 24, 39] : [246, 247, 249]));
    doc.roundedRect(x, y, bw, 15, 2, 2, 'FD');
    doc.setFontSize(7.5);
    doc.setTextColor(...(dark ? [209, 213, 219] : [107, 114, 128]));
    doc.setFont(PDF_FONT, 'normal');
    doc.text(label.toUpperCase(), x + 3, y + 5);
    doc.setFontSize(11);
    doc.setFont(PDF_FONT, 'bold');
    doc.setTextColor(...(dark ? [255, 255, 255] : [17, 24, 39]));
    doc.text(value, x + 3, y + 11.5);
  });
  doc.setTextColor(0);
  y += 21;

  // one block per bill: bill cells span all of its item rows
  const STATUS = { Paid: [22, 101, 52], Settled: [30, 64, 175], Due: [146, 64, 14], 'Refund owed': [153, 27, 27], 'Supplier owes': [153, 27, 27] };
  const head = sale
    ? ['Date', 'Invoice', 'Customer', 'Item', 'IMEI / Serial', 'Qty', 'Rate', 'Amount', 'Bill total', 'Received', 'Due', 'Status']
    : ['Date', 'Purchase', 'Supplier', 'Item', 'IMEI / Serial', 'Qty', 'Rate', 'Amount', 'Now', 'Total', 'Paid', 'Due', 'Status'];
  const body = [];
  reg.bills.forEach((b, gi) => {
    const fill = gi % 2 ? [246, 247, 249] : [255, 255, 255];
    const lines = b.lines.length ? b.lines : [{ item: '-', imei1: '', imei2: '', sn: '', qty: '', rate: '', amount: '' }];
    const n = lines.length;
    const span = (content, extra = {}) => ({ content, rowSpan: n, styles: { valign: 'middle', fillColor: fill, ...extra } });
    lines.forEach((l, li) => {
      const id = [l.imei1, l.imei2, l.type === 'Phone' && l.sn ? `SN ${l.sn}` : l.type === 'Accessory' ? l.sn : ''].filter(Boolean).join('\n');
      const itemText = [l.item, l.type === 'Phone' && l.condition, l.returned && `Returned: ${l.returned}`].filter(Boolean).join('\n');
      const cell = (content, extra = {}) => ({ content, styles: { fillColor: fill, ...extra } });
      const lineCells = [
        cell(itemText, l.returned ? { textColor: [153, 27, 27] } : {}),
        cell(id, { font: 'courier', fontSize: 7.2 }),
        cell(l.qty === '' ? '' : String(l.qty), { halign: 'center' }),
        cell(l.rate === '' ? '' : plain(l.rate), { halign: 'right' }),
        cell(l.amount === '' ? '' : plain(l.amount), { halign: 'right' }),
        ...(sale ? [] : [cell(l.now || '', { fontSize: 7 })]),
      ];
      if (li === 0) {
        body.push([
          span(fmtDate(b.date)),
          span(b.no, { fontStyle: 'bold' }),
          span([b.party, b.phone, b.supplierBill && `Bill ${b.supplierBill}`].filter(Boolean).join('\n')),
          ...lineCells,
          span(plain(b.total), { halign: 'right', fontStyle: 'bold' }),
          span(plain(b.paid), { halign: 'right' }),
          span(plain(Math.max(0, b.due)), { halign: 'right', textColor: b.due > 0.004 ? [146, 64, 14] : [20, 20, 20] }),
          span(b.status, { halign: 'center', fontStyle: 'bold', textColor: STATUS[b.status] || [20, 20, 20] }),
        ]);
      } else body.push(lineCells);
    });
  });

  const footLabel = { content: `TOTAL  ·  ${t.bills} bills  ·  ${t.phones} phones  ·  ${t.accPcs} accessories`, colSpan: 7 };
  const foot = sale
    ? [[footLabel, plain(t.lineAmount), plain(t.total), plain(t.paid), plain(t.due), '']]
    : [[footLabel, plain(t.lineAmount), '', plain(t.total), plain(t.paid), plain(t.due), '']];
  const colStyles = sale
    ? { 0: { cellWidth: 19 }, 1: { cellWidth: 20 }, 2: { cellWidth: 30 }, 3: { cellWidth: 46 }, 4: { cellWidth: 34 }, 5: { cellWidth: 9 }, 6: { cellWidth: 18 }, 7: { cellWidth: 19 }, 8: { cellWidth: 20 }, 9: { cellWidth: 19 }, 10: { cellWidth: 17 }, 11: { cellWidth: 18 } }
    : { 0: { cellWidth: 18 }, 1: { cellWidth: 19 }, 2: { cellWidth: 27 }, 3: { cellWidth: 40 }, 4: { cellWidth: 32 }, 5: { cellWidth: 8 }, 6: { cellWidth: 17 }, 7: { cellWidth: 18 }, 8: { cellWidth: 21 }, 9: { cellWidth: 19 }, 10: { cellWidth: 17 }, 11: { cellWidth: 16 }, 12: { cellWidth: 17 } };
  autoTable(doc, {
    ...tableTheme,
    alternateRowStyles: undefined,
    styles: { ...tableTheme.styles, fontSize: 7.6, cellPadding: 1.8, overflow: 'linebreak' },
    headStyles: { ...tableTheme.headStyles, fillColor: [31, 41, 55], halign: 'center', fontSize: 7.8 },
    footStyles: { fillColor: [229, 231, 235], textColor: [17, 24, 39], fontStyle: 'bold', halign: 'right' },
    startY: y,
    head: [head],
    body,
    foot,
    showFoot: 'lastPage',
    showHead: 'everyPage',
    columnStyles: colStyles,
    rowPageBreak: 'avoid',
  });

  // totals + tax summary, and (sales) payment modes
  let sy = doc.lastAutoTable.finalY + 8;
  const H = doc.internal.pageSize.getHeight();
  const lines = registerSummary(kind, t, showProfit).filter(([, , type]) => type === 'money');
  const step = 4.6;
  // a long summary goes in two columns side by side (tax breakdown | totals), so it fits under the table
  const half = Math.ceil(lines.length / 2);
  const groups = lines.length > 9 ? [lines.slice(0, half), lines.slice(half)] : [lines];
  const colW = 84;
  if (sy + Math.max(...groups.map((g) => g.length)) * step + 12 > H - 14) {
    doc.addPage();
    sy = 20;
  }
  groups.forEach((group, gi) => {
    const x0 = W - M - colW - (groups.length - 1 - gi) * (colW + 8);
    doc.setFontSize(10);
    doc.setFont(PDF_FONT, 'bold');
    doc.text(gi === 0 && groups.length > 1 ? 'Amounts & GST' : 'Totals', x0, sy);
    doc.setFontSize(9);
    let ty = sy + 5;
    for (const [k, v, , strong] of group) {
      doc.setFont(PDF_FONT, strong ? 'bold' : 'normal');
      doc.text(k, x0, ty);
      doc.text(`₹${plain(v)}`, x0 + colW, ty, { align: 'right' });
      if (strong) {
        doc.setDrawColor(200);
        doc.line(x0, ty + 1.5, x0 + colW, ty + 1.5);
      }
      ty += step;
    }
  });
  sy += 5;
  if (sale && reg.modes.length) {
    doc.setFont(PDF_FONT, 'bold');
    doc.setFontSize(10);
    doc.text('By payment mode', M, sy - 5);
    autoTable(doc, {
      ...tableTheme,
      startY: sy - 2,
      margin: { left: M },
      tableWidth: 84,
      styles: { ...tableTheme.styles, fontSize: 8.5 },
      headStyles: { ...tableTheme.headStyles, fillColor: [31, 41, 55] },
      head: [['Mode', 'Bills', 'Amount']],
      body: reg.modes.map((m) => [m.mode, String(m.bills), plain(m.amount)]),
      columnStyles: { 1: { halign: 'center' }, 2: { halign: 'right' } },
    });
  }

  drawFooter(doc, settings);
  return finish(doc, filename, output);
}
