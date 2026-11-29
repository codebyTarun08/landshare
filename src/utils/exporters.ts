import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { LandShareCalculationResult, LandShareRow } from './fractionMath';
import { getUnitDefinition, isRegionalUnit, LandUnitId, RegionalUnitConfig } from './landUnits';

export interface ExportStatementMeta {
  title: string;
  unit: LandUnitId;
  regionConfig: RegionalUnitConfig;
  generatedDate?: string;
}

export function formatRowCopyText(row: LandShareRow, unitLabel: string): string {
  const plotPart = row.plotNumber ? ` (${row.plotNumber})` : '';
  const commonNote =
    row.commonFractionText !== row.simplifiedFractionText
      ? ` [Common: ${row.commonFractionText}]`
      : '';
  return `${row.owner}${plotPart}: ${row.measurementDisplay} ${unitLabel} | Share: ${row.simplifiedFractionText}${commonNote} (${row.percentageDisplay})`;
}

export function formatFullSummaryCopyText(
  result: LandShareCalculationResult,
  meta: ExportStatementMeta
): string {
  const unitDef = getUnitDefinition(meta.unit);
  const remainingLine =
    result.isCustomTotal &&
    result.remainingScaled > 0n &&
    result.remainingSimplifiedText &&
    result.remainingCommonText &&
    result.remainingPercentageDisplay
      ? [
          `Unallocated / Remaining | - | ${result.remainingDecimal} | ${result.remainingSimplifiedText} | ${result.remainingCommonText} | ${result.remainingPercentageDisplay}`,
        ]
      : [];

  const totalLine =
    result.isCustomTotal && result.isOverAllocated
      ? `Allocated Sum: ${result.entriesSumDecimal} ${unitDef.name} (Exceeds Custom Total ${result.totalDecimal} ${unitDef.name}) | Allocated Share: ${result.allocatedPercentageDisplay}`
      : `Total: ${result.totalDecimal} ${unitDef.name} | Exact Rational Sum: 1/1 | Total Share: 100%`;

  const lines: string[] = [
    `LandShare Distribution Statement — ${meta.title || 'Land Measurement Summary'}`,
    `Unit: ${unitDef.name}${isRegionalUnit(meta.unit) ? ` (${meta.regionConfig.regionName})` : ''}`,
    `Total Land Area: ${result.totalDecimal} ${unitDef.name}${result.isCustomTotal ? ' (Custom Total)' : ''}`,
    '',
    'Owner | Plot | Measurement | Simplified Fraction | Common Fraction | Percentage',
    ...result.rows.map(
      (r) =>
        `${r.owner} | ${r.plotNumber || '-'} | ${r.measurementDisplay} | ${r.simplifiedFractionText} | ${r.commonFractionText} | ${r.percentageDisplay}`
    ),
    ...remainingLine,
    '',
    totalLine,
  ];
  return lines.join('\n');
}

export function exportStatementToExcel(
  result: LandShareCalculationResult,
  meta: ExportStatementMeta
): void {
  const unitDef = getUnitDefinition(meta.unit);
  const dateStr = meta.generatedDate ?? new Date().toLocaleDateString('en-IN');

  const sheetData: (string | number)[][] = [
    ['LandShare Calculator — Land Distribution Statement'],
    ['Statement Title', meta.title || 'Land Share Calculation'],
    ['Date', dateStr],
    ['Measurement Unit', unitDef.name],
    ...(isRegionalUnit(meta.unit)
      ? [
          ['Regional Basis', meta.regionConfig.regionName],
          [
            'Regional Factors (sq.ft.)',
            `1 Bigha = ${meta.regionConfig.bighaSqFt}, 1 Katha = ${meta.regionConfig.kathaSqFt}, 1 Biswa = ${meta.regionConfig.biswaSqFt}`,
          ],
        ]
      : []),
    [],
    [
      'S.No.',
      'Owner / Description',
      'Plot No.',
      `Land Measurement (${unitDef.name})`,
      'Simplified Fraction',
      'Common-Denominator Fraction',
      'Percentage of Total',
    ],
    ...result.rows.map((r) => [
      r.index,
      r.owner,
      r.plotNumber || '-',
      r.measurementDisplay,
      r.simplifiedFractionText,
      r.commonFractionText,
      r.percentageDisplay,
    ]),
    ...(result.isCustomTotal &&
    result.remainingScaled > 0n &&
    result.remainingSimplifiedText &&
    result.remainingCommonText &&
    result.remainingPercentageDisplay
      ? [
          [
            '',
            'Unallocated / Remaining',
            '-',
            result.remainingDecimal,
            result.remainingSimplifiedText,
            result.remainingCommonText,
            result.remainingPercentageDisplay,
          ],
        ]
      : []),
    [],
    [
      '',
      result.isCustomTotal && result.isOverAllocated ? 'Allocated Total' : 'Total',
      '',
      result.isCustomTotal && result.isOverAllocated
        ? result.entriesSumDecimal
        : result.totalDecimal,
      result.isCustomTotal && result.remainingScaled > 0n
        ? '1/1'
        : result.rationalSumText,
      result.isCustomTotal && result.isOverAllocated
        ? result.rationalSumText
        : `${result.commonDenominator.toString()}/${result.commonDenominator.toString()}`,
      result.isCustomTotal && result.isOverAllocated
        ? result.allocatedPercentageDisplay
        : '100.0000%',
    ],
  ];

  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  worksheet['!cols'] = [
    { wch: 8 },
    { wch: 24 },
    { wch: 14 },
    { wch: 24 },
    { wch: 20 },
    { wch: 26 },
    { wch: 20 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Land Shares');

  const safeSlug = (meta.title || 'landshare')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  XLSX.writeFile(workbook, `${safeSlug || 'landshare'}-statement.xlsx`);
}

export function exportStatementToPdf(
  result: LandShareCalculationResult,
  meta: ExportStatementMeta
): void {
  const unitDef = getUnitDefinition(meta.unit);
  const dateStr = meta.generatedDate ?? new Date().toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Clean formal header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(17, 34, 24);
  doc.text('LandShare Calculator', 14, 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(76, 99, 85);
  doc.text('Official Land Measurement & Ownership Fraction Statement', 14, 24);

  doc.setDrawColor(216, 228, 220);
  doc.line(14, 28, 196, 28);

  // Metadata block
  doc.setFontSize(9.5);
  doc.setTextColor(17, 34, 24);
  doc.text(`Statement: ${meta.title || 'Land Distribution Calculation'}`, 14, 35);
  doc.text(`Date: ${dateStr}`, 140, 35);
  doc.text(`Measurement Unit: ${unitDef.name}`, 14, 41);
  doc.text(`Total Land Area: ${result.totalDecimal} ${unitDef.shortLabel}`, 140, 41);

  let startY = 48;
  if (isRegionalUnit(meta.unit)) {
    doc.setFontSize(8.5);
    doc.setTextColor(76, 99, 85);
    doc.text(
      `Regional Basis: ${meta.regionConfig.regionName} (Bigha: ${meta.regionConfig.bighaSqFt} sq.ft., Katha: ${meta.regionConfig.kathaSqFt} sq.ft., Biswa: ${meta.regionConfig.biswaSqFt} sq.ft.)`,
      14,
      47
    );
    startY = 53;
  }

  autoTable(doc, {
    startY,
    head: [
      [
        '#',
        'Owner / Description',
        'Plot No.',
        `Measurement (${unitDef.shortLabel})`,
        'Simplified Fraction',
        'Common Fraction',
        'Share (%)',
      ],
    ],
    body: [
      ...result.rows.map((r) => [
        String(r.index),
        r.owner,
        r.plotNumber || '—',
        r.measurementDisplay,
        r.simplifiedFractionText,
        r.commonFractionText,
        r.percentageDisplay,
      ]),
      ...(result.isCustomTotal &&
      result.remainingScaled > 0n &&
      result.remainingSimplifiedText &&
      result.remainingCommonText &&
      result.remainingPercentageDisplay
        ? [
            [
              '—',
              'Unallocated / Remaining',
              '—',
              result.remainingDecimal,
              result.remainingSimplifiedText,
              result.remainingCommonText,
              result.remainingPercentageDisplay,
            ],
          ]
        : []),
    ],
    foot: [
      [
        '',
        result.isCustomTotal && result.isOverAllocated
          ? 'Allocated Total'
          : 'Total Verified',
        `${result.validCount} plots`,
        result.isCustomTotal && result.isOverAllocated
          ? result.entriesSumDecimal
          : result.totalDecimal,
        result.isCustomTotal && result.remainingScaled > 0n
          ? '1/1'
          : result.rationalSumText,
        result.isCustomTotal && result.isOverAllocated
          ? result.rationalSumText
          : `${result.commonDenominator.toString()}/${result.commonDenominator.toString()}`,
        result.isCustomTotal && result.isOverAllocated
          ? result.allocatedPercentageDisplay
          : '100.0000%',
      ],
    ],
    styles: {
      fontSize: 9,
      cellPadding: 3,
      textColor: [17, 34, 24],
      lineColor: [216, 228, 220],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [21, 128, 61],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    footStyles: {
      fillColor: [237, 245, 240],
      textColor: [20, 83, 45],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      3: { halign: 'right', font: 'courier' },
      4: { halign: 'right', font: 'courier' },
      5: { halign: 'right', font: 'courier' },
      6: { halign: 'right', font: 'courier' },
    },
  });

  const safeSlug = (meta.title || 'landshare')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  doc.save(`${safeSlug || 'landshare'}-statement.pdf`);
}
