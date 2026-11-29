import { Check, Copy, RotateCcw, Plus } from 'lucide-react';
import { useState } from 'react';
import { LandShareCalculationResult, LandShareRow } from '@/src/utils/fractionMath';
import { getUnitDefinition, LandUnitId } from '@/src/utils/landUnits';
import { formatRowCopyText } from '@/src/utils/exporters';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import { cn } from '@/src/lib/utils';

type FractionViewMode = 'both' | 'simplified' | 'common';

interface ShareResultsTableProps {
  result: LandShareCalculationResult;
  unit: LandUnitId;
  onLoadSample: () => void;
  onAddMeasurement: () => void;
}

export function ShareResultsTable({
  result,
  unit,
  onLoadSample,
  onAddMeasurement,
}: ShareResultsTableProps) {
  const [fractionMode, setFractionMode] = useState<FractionViewMode>('both');
  const [copiedRowId, setCopiedRowId] = useState<string | null>(null);

  const unitDef = getUnitDefinition(unit);
  const invalidCount = Object.keys(result.invalidRowIds).length;

  const handleCopyRow = async (row: LandShareRow) => {
    const text = formatRowCopyText(row, unitDef.name);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedRowId(row.id);
    setTimeout(() => {
      setCopiedRowId((prev) => (prev === row.id ? null : prev));
    }, 1600);
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Individual Land Share Breakdown</CardTitle>
          <CardDescription>
            Exact BigInt fraction simplification with zero floating-point rounding drift.
          </CardDescription>
        </div>

        {/* Segmented Control for Fraction View */}
        {result.validCount > 0 && (
          <div
            role="group"
            aria-label="Fraction display format"
            className="inline-flex items-center rounded-lg bg-[#EDF5F0] p-1 self-start sm:self-auto"
          >
            {(
              [
                { id: 'both', label: 'Both Forms' },
                { id: 'simplified', label: 'Simplified' },
                { id: 'common', label: `Common (/${result.commonDenominator.toString()})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFractionMode(opt.id)}
                className={cn(
                  'rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                  fractionMode === opt.id
                    ? 'bg-white text-[#112218] shadow-xs'
                    : 'text-[#4C6355] hover:text-[#112218]'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </CardHeader>

      {result.validCount === 0 ? (
        <CardContent className="py-12 text-center">
          <p className="text-sm font-medium text-[#112218]">
            No valid land measurements to calculate yet
          </p>
          <p className="mt-1 text-sm text-[#4C6355]">
            Add positive decimal values in the measurement panel, or load the 6-plot sample dataset to see exact fractions and percentages.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button variant="default" size="sm" onClick={onLoadSample}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Load Sample Data
            </Button>
            <Button variant="outline" size="sm" onClick={onAddMeasurement}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Measurement
            </Button>
          </div>
        </CardContent>
      ) : (
        <div>
          {result.isCustomTotal && result.isOverAllocated && (
            <div
              role="alert"
              className="border-b border-[#FECACA] bg-[#FEF2F2] px-6 py-2.5 text-xs font-medium text-[#991B1B]"
            >
              Entered measurements ({result.entriesSumDecimal} {unitDef.shortLabel}) exceed the custom Total Land Area ({result.totalDecimal} {unitDef.shortLabel}) by {result.remainingDecimal.replace('-', '')} {unitDef.shortLabel}.
            </div>
          )}

          {invalidCount > 0 && (
            <div
              role="status"
              className="border-b border-[#FDE68A] bg-[#FFFBEB] px-6 py-2.5 text-xs text-[#92400E]"
            >
              Showing results for {result.validCount} valid measurement{result.validCount === 1 ? '' : 's'}. {invalidCount} incomplete or invalid input row{invalidCount === 1 ? ' is' : 's are'} excluded until corrected.
            </div>
          )}

          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-10 px-3 text-center">#</TableHead>
                <TableHead className="px-3">Owner / Plot</TableHead>
                <TableHead className="px-3 text-right">
                  Area ({unitDef.shortLabel})
                </TableHead>
                {(fractionMode === 'both' || fractionMode === 'simplified') && (
                  <TableHead className="px-3 text-right">Simplified</TableHead>
                )}
                {(fractionMode === 'both' || fractionMode === 'common') && (
                  <TableHead className="px-3 text-right">Common</TableHead>
                )}
                <TableHead className="px-3 text-right">Share (%)</TableHead>
                <TableHead className="w-14 px-3 text-right">Copy</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {result.rows.map((row) => {
                const isCopied = copiedRowId === row.id;
                return (
                  <TableRow key={row.id} data-testid={`result-row-${row.index}`}>
                    <TableCell className="px-3 text-center font-mono text-xs text-[#4C6355] tabular-nums">
                      {row.index}
                    </TableCell>
                    <TableCell className="px-3">
                      <div className="font-medium text-[#112218] whitespace-nowrap">
                        {row.owner}
                      </div>
                      {row.plotNumber && (
                        <div className="text-xs text-[#4C6355] font-mono whitespace-nowrap">
                          Plot {row.plotNumber}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-3 text-right font-mono text-sm font-medium text-[#112218] tabular-nums whitespace-nowrap">
                      {row.measurementDisplay}
                    </TableCell>
                    {(fractionMode === 'both' || fractionMode === 'simplified') && (
                      <TableCell className="px-3 text-right font-mono text-sm font-semibold text-[#14532D] tabular-nums whitespace-nowrap">
                        {row.simplifiedFractionText}
                      </TableCell>
                    )}
                    {(fractionMode === 'both' || fractionMode === 'common') && (
                      <TableCell className="px-3 text-right font-mono text-sm text-[#354E3F] tabular-nums whitespace-nowrap">
                        {row.commonFractionText}
                      </TableCell>
                    )}
                    <TableCell className="px-3 text-right font-mono text-sm font-medium text-[#112218] tabular-nums whitespace-nowrap">
                      {row.percentageDisplay}
                    </TableCell>
                    <TableCell className="px-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleCopyRow(row)}
                        aria-label={`Copy share for ${row.owner}`}
                        title={`Copy ${row.owner} calculation`}
                        className="h-8 w-8"
                      >
                        {isCopied ? (
                          <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4 text-[#4C6355]" aria-hidden="true" />
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {result.isCustomTotal && result.remainingScaled > 0n && (
                <TableRow
                  data-testid="unallocated-row"
                  className="bg-[#FAFDFB] text-[#4C6355]"
                >
                  <TableCell className="px-3 text-center font-mono text-xs">—</TableCell>
                  <TableCell className="px-3">
                    <div className="font-medium text-[#354E3F] whitespace-nowrap">
                      Unallocated / Remaining
                    </div>
                    <div className="text-xs text-[#6B8575] whitespace-nowrap">
                      Balance of custom total
                    </div>
                  </TableCell>
                  <TableCell className="px-3 text-right font-mono text-sm font-medium text-[#354E3F] tabular-nums whitespace-nowrap">
                    {result.remainingDecimal}
                  </TableCell>
                  {(fractionMode === 'both' || fractionMode === 'simplified') && (
                    <TableCell className="px-3 text-right font-mono text-sm font-medium text-[#354E3F] tabular-nums whitespace-nowrap">
                      {result.remainingSimplifiedText}
                    </TableCell>
                  )}
                  {(fractionMode === 'both' || fractionMode === 'common') && (
                    <TableCell className="px-3 text-right font-mono text-sm text-[#4C6355] tabular-nums whitespace-nowrap">
                      {result.remainingCommonText}
                    </TableCell>
                  )}
                  <TableCell className="px-3 text-right font-mono text-sm font-medium text-[#354E3F] tabular-nums whitespace-nowrap">
                    {result.remainingPercentageDisplay}
                  </TableCell>
                  <TableCell className="px-3" />
                </TableRow>
              )}
            </TableBody>

            <TableFooter>
              <TableRow className="hover:bg-[#EDF5F0]">
                <TableCell className="px-3" />
                <TableCell className="px-3 font-semibold text-[#14532D] whitespace-nowrap">
                  {result.isCustomTotal && result.isOverAllocated
                    ? `Allocated (${result.validCount})`
                    : `Total (${result.validCount})`}
                </TableCell>
                <TableCell className="px-3 text-right font-mono text-sm font-semibold text-[#112218] tabular-nums whitespace-nowrap">
                  {result.isCustomTotal && result.isOverAllocated
                    ? result.entriesSumDecimal
                    : result.totalDecimal}
                </TableCell>
                {(fractionMode === 'both' || fractionMode === 'simplified') && (
                  <TableCell
                    className={cn(
                      'px-3 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap',
                      result.isOverAllocated ? 'text-[#B91C1C]' : 'text-[#14532D]'
                    )}
                  >
                    {result.isCustomTotal && result.remainingScaled > 0n
                      ? '1/1'
                      : result.rationalSumText}
                  </TableCell>
                )}
                {(fractionMode === 'both' || fractionMode === 'common') && (
                  <TableCell
                    className={cn(
                      'px-3 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap',
                      result.isOverAllocated ? 'text-[#B91C1C]' : 'text-[#14532D]'
                    )}
                  >
                    {result.isCustomTotal && result.isOverAllocated
                      ? `${result.rationalSumText}`
                      : `${result.commonDenominator.toString()}/${result.commonDenominator.toString()}`}
                  </TableCell>
                )}
                <TableCell
                  className={cn(
                    'px-3 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap',
                    result.isOverAllocated ? 'text-[#B91C1C]' : 'text-[#14532D]'
                  )}
                >
                  {result.isCustomTotal && result.isOverAllocated
                    ? result.allocatedPercentageDisplay
                    : '100.0000%'}
                </TableCell>
                <TableCell className="px-3" />
              </TableRow>
            </TableFooter>
          </Table>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EBF2ED] bg-[#FAFDFB] px-6 py-3 text-xs text-[#4C6355]">
            {result.isCustomTotal && result.isOverAllocated ? (
              <span>
                Allocated sum:{' '}
                <strong className="font-mono font-semibold text-[#B91C1C]">
                  {result.rationalSumText} ({result.allocatedPercentageDisplay})
                </strong>{' '}
                against custom total {result.totalDecimal} {unitDef.shortLabel}
              </span>
            ) : result.isCustomTotal && result.remainingScaled > 0n ? (
              <span>
                Plots ({result.allocatedPercentageDisplay}) + Remaining ({result.remainingPercentageDisplay}) ={' '}
                <strong className="font-mono font-semibold text-[#14532D]">
                  1/1 (100%)
                </strong>
              </span>
            ) : (
              <span>
                Exact rational sum verified:{' '}
                <strong className="font-mono font-semibold text-[#14532D]">
                  {result.rationalSumText} = 1 (100%)
                </strong>
              </span>
            )}
            {!result.isCustomTotal && result.displayedPercentageSum !== '100.0000%' && (
              <span className="font-mono tabular-nums">
                Sum of 4-decimal rounded display percentages: {result.displayedPercentageSum} (display rounding only)
              </span>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
