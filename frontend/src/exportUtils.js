import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportExcel(filename, sheetName, headers, rows) {
  const data = [
    headers,
    ...rows.map(row => headers.map(key => row[key] ?? ''))
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(data);
  worksheet['!cols'] = headers.map((key, index) => ({
    wch: Math.min(35, Math.max(
      String(key).length + 3,
      ...rows.slice(0, 100).map(row => String(row[key] ?? '').length + 2)
    ))
  }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, filename.endsWith('.xlsx') ? filename : filename + '.xlsx');
}

export function exportPDF(title, filename, headers, rows) {
  const doc = new jsPDF({
    orientation: headers.length > 5 ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  doc.setFontSize(15);
  doc.text('NYAKIAMBI SECONDARY SCHOOL', 14, 15);
  doc.setFontSize(12);
  doc.text(title, 14, 23);
  doc.setFontSize(8);
  doc.text('Generated: ' + new Date().toLocaleString('en-KE'), 14, 29);

  autoTable(doc, {
    startY: 34,
    head: [headers],
    body: rows.map(row => headers.map(key => String(row[key] ?? '—'))),
    styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' },
    headStyles: { fillColor: [35, 75, 115] },
    margin: { left: 10, right: 10 },
    didDrawPage: () => {
      doc.setFontSize(8);
      doc.text(
        'Nyakiambi Secondary School',
        10,
        doc.internal.pageSize.height - 7
      );
      doc.text(
        'Page ' + doc.internal.getNumberOfPages(),
        doc.internal.pageSize.width - 25,
        doc.internal.pageSize.height - 7
      );
    }
  });

  doc.save(filename.endsWith('.pdf') ? filename : filename + '.pdf');
}
