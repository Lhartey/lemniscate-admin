import { utils, writeFile } from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ExportColumn {
  header: string;
  key: string;
  width?: number;
}

export interface ExportOptions {
  filename: string;
  sheetName?: string;
  columns: ExportColumn[];
  data: Record<string, unknown>[] | { [key: string]: unknown }[];
  title?: string;
  subtitle?: string;
}

// Helper function to format date objects
const formatDate = (value: unknown): string => {
  if (value instanceof Date) {
    return value.toLocaleString();
  }
  if (typeof value === 'string') {
    const date = new Date(value);
    if (!isNaN(date.getTime())) {
      return date.toLocaleString();
    }
  }
  return String(value);
};

// Helper function to format cell values
const formatCellValue = (value: unknown): string => {
  if (value === null || value === undefined) {
    return '';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'number') {
    return value.toLocaleString();
  }
  return formatDate(value);
};

// Export to Excel
export const exportToExcel = ({
  filename,
  sheetName = 'Sheet1',
  columns,
  data,
  title,
  subtitle
}: ExportOptions) => {
  // Create worksheet data
  const ws_data = [
    // Add title if provided
    ...(title ? [[title]] : []),
    // Add subtitle if provided
    ...(subtitle ? [[subtitle]] : []),
    // Add empty row after title/subtitle if either exists
    ...(title || subtitle ? [[]] : []),
    // Add headers
    [columns.map(col => col.header)],
    // Add data rows
    ...data.map(row =>
      columns.map(col => formatCellValue(row[col.key]))
    )
  ];

  // Create worksheet
  const ws = utils.aoa_to_sheet(ws_data);

  // Set column widths
  const colWidths = columns.map(col => ({
    wch: col.width || Math.max(
      col.header.length,
      ...data.map(row => String(row[col.key] || '').length)
    )
  }));
  ws['!cols'] = colWidths;

  // Create workbook
  const wb = utils.book_new();
  utils.book_append_sheet(wb, ws, sheetName);

  // Save file
  writeFile(wb, `${filename}.xlsx`);
};

// Export to PDF
export const exportToPDF = ({
  filename,
  columns,
  data,
  title,
  subtitle
}: ExportOptions) => {
  // Create PDF document
  const doc = new jsPDF();

  // Add title
  if (title) {
    doc.setFontSize(16);
    doc.text(title, 14, 15);
  }

  // Add subtitle
  if (subtitle) {
    doc.setFontSize(12);
    doc.text(subtitle, 14, title ? 25 : 15);
  }

  // Configure table
  autoTable(doc, {
    head: [columns.map(col => col.header)],
    body: data.map(row =>
      columns.map(col => formatCellValue(row[col.key]))
    ),
    startY: title || subtitle ? (title && subtitle ? 30 : 20) : 15,
    headStyles: {
      fillColor: [66, 139, 202],
      textColor: 255,
      fontStyle: 'bold'
    },
    styles: {
      fontSize: 10,
      cellPadding: 3
    },
    columnStyles: columns.reduce((acc, col, index) => {
      if (col.width) {
        acc[index] = { cellWidth: col.width };
      }
      return acc;
    }, {} as { [key: number]: { cellWidth: number } })
  });

  // Save file
  doc.save(`${filename}.pdf`);
};