import {
  AlertTriangle,
  Check,
  Copy,
  FileSpreadsheet,
  FileText,
  Pencil,
  RotateCcw,
  Scaling,
} from 'lucide-react';
import { useState } from 'react';
import { LandShareCalculationResult } from '@/src/utils/fractionMath';
import {
  convertLandUnit,
  getUnitDefinition,
  isRegionalUnit,
  LandUnitId,
  RegionalUnitConfig,
} from '@/src/utils/landUnits';
import {
  exportStatementToExcel,
  exportStatementToPdf,
  formatFullSummaryCopyText,
} from '@/src/utils/exporters';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { cn, formatDecimalWithCommas } from '@/src/lib/utils';

interface TotalSummaryStripProps {
  result: LandShareCalculationResult;
  title: string;
  unit: LandUnitId;
  regionConfig: RegionalUnitConfig;
  customTotal: string | null;
  onChangeCustomTotal: (value: string | null) => void;
  onScaleEntriesToTotal: () => void;
  onOpenConverter: () => void;
}

export function TotalSummaryStrip({
  result,
  title,
  unit,
  regionConfig,
  customTotal,
  onChangeCustomTotal,
  onScaleEntriesToTotal,
  onOpenConverter,
}: TotalSummaryStripProps) {
  const [copiedAll, setCopiedAll] = useState(false);
  const unitDef = getUnitDefinition(unit);
  const hasValid = result.validCount > 0;
  const hasUsableTotal = result.totalScaled > 0n;

  const displayedInputValue =
    customTotal !== null ? customTotal : result.totalDecimal;

  // Quick equivalent conversions for practical field reference
  const equivalents = hasUsableTotal
    ? [
        unit !== 'sqft'
          ? `${formatDecimalWithCommas(convertLandUnit(result.totalDecimal, unit, 'sqft', regionConfig, 2))} sq.ft.`
          : null,
        unit !== 'sqm'
          ? `${formatDecimalWithCommas(convertLandUnit(result.totalDecimal, unit, 'sqm', regionConfig, 2))} sq.m.`
          : null,
        unit !== 'acre'
          ? `${formatDecimalWithCommas(convertLandUnit(result.totalDecimal, unit, 'acre', regionConfig, 4))} Acre`
          : null,
        unit !== 'decimal'
          ? `${formatDecimalWithCommas(convertLandUnit(result.totalDecimal, unit, 'decimal', regionConfig, 4))} Decimal`
          : null,
      ].filter((x): x is string => Boolean(x))
    : [];

  const handleCopyAll = async () => {
    if (!hasValid) return;
    const text = formatFullSummaryCopyText(result, {
      title,
      unit,
      regionConfig,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    }
  };

  const handleTotalBlur = () => {
    if (customTotal !== null && customTotal.trim() === '') {
      onChangeCustomTotal(null);
    }
  };

  const hasCustomError = Boolean(result.customTotalError);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Primary Focal Anchor: Editable Total Land Area */}
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#4C6355]">
            <label htmlFor="total-land-area-input" className="cursor-pointer">
              Total Land Area
            </label>
            <span aria-hidden="true">·</span>
            <span>{unitDef.name}</span>
            {isRegionalUnit(unit) && (
              <>
                <span aria-hidden="true">·</span>
                <span>{regionConfig.regionName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className={result.isCustomTotal ? 'text-[#15803D] font-semibold' : undefined}>
              {result.isCustomTotal ? 'Custom total' : 'Auto sum'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative inline-flex items-center">
              <input
                id="total-land-area-input"
                data-testid="total-land-value"
                type="text"
                inputMode="decimal"
                aria-label={`Total Land Area in ${unitDef.name}`}
                aria-invalid={hasCustomError}
                aria-describedby={hasCustomError ? 'total-land-error' : undefined}
                value={displayedInputValue}
                placeholder={result.entriesSumDecimal}
                onChange={(e) => onChangeCustomTotal(e.target.value)}
                onBlur={handleTotalBlur}
                className={cn(
                  'w-48 sm:w-56 rounded-lg border bg-[#FAFDFB] pl-3 pr-9 py-1.5 font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[#112218] tabular-nums transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2',
                  hasCustomError
                    ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
                    : result.isCustomTotal
                      ? 'border-[#15803D] bg-white focus:ring-[#15803D]/20'
                      : 'border-[#CBDAD0] hover:border-[#8BB99A] focus:border-[#15803D] focus:ring-[#15803D]/20'
                )}
              />
              <Pencil
                className="pointer-events-none absolute right-3 h-4 w-4 text-[#6B8575]"
                aria-hidden="true"
              />
            </div>

            <span className="text-base font-medium text-[#15803D]">
              {unitDef.name}
            </span>

            {customTotal !== null && (
              <div className="flex flex-wrap items-center gap-1.5">
                {result.isCustomTotal && hasValid && result.remainingScaled !== 0n && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={onScaleEntriesToTotal}
                    title="Proportionally rescale all entered plot measurements so they sum to this total"
                    className="h-8 px-2.5 text-xs"
                  >
                    <Scaling className="h-3.5 w-3.5" aria-hidden="true" />
                    Scale Plots
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onChangeCustomTotal(null)}
                  title="Revert Total Land Area to the automatic sum of all entered plots"
                  className="h-8 px-2.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Auto Sum ({result.entriesSumDecimal})
                </Button>
              </div>
            )}
          </div>

          {/* Inline Validation Error or Custom Total Balance Metadata */}
          {hasCustomError && (
            <p
              id="total-land-error"
              role="alert"
              className="text-xs font-medium text-[#B91C1C]"
            >
              {result.customTotalError} — showing shares against entries sum ({result.entriesSumDecimal}).
            </p>
          )}

          {result.isCustomTotal && !hasCustomError && hasValid && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              {result.isOverAllocated ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-[#B91C1C]">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    Entries sum ({result.entriesSumDecimal}) exceeds total by{' '}
                    {result.remainingDecimal.replace('-', '')} {unitDef.shortLabel}
                  </span>
                </span>
              ) : result.remainingScaled > 0n ? (
                <span className="text-[#354E3F] font-mono tabular-nums">
                  Entries sum: {result.entriesSumDecimal}
                  <span aria-hidden="true" className="mx-1.5 text-[#9EBCA8]">
                    ·
                  </span>
                  <strong className="font-semibold text-[#14532D]">
                    Remaining: {result.remainingDecimal} {unitDef.shortLabel} (
                    {result.remainingPercentageDisplay})
                  </strong>
                </span>
              ) : (
                <span className="text-[#15803D] font-medium">
                  Matches entries sum exactly (100%)
                </span>
              )}
            </div>
          )}

          {equivalents.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-xs text-[#4C6355] font-mono tabular-nums">
              {equivalents.slice(0, 3).map((eq, idx) => (
                <span key={eq} className="inline-flex items-center gap-2">
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#9EBCA8]">
                      /
                    </span>
                  )}
                  <span>{eq}</span>
                </span>
              ))}
              <button
                type="button"
                onClick={onOpenConverter}
                className="ml-1 font-sans text-xs font-medium text-[#15803D] underline-offset-2 hover:underline cursor-pointer"
              >
                All 8 units
              </button>
            </div>
          ) : (
            <p className="text-xs text-[#4C6355]">
              Enter one or more positive land measurements or type a custom total above.
            </p>
          )}
        </div>

        {/* Right Side: Structured Mathematical Verification Metrics + Export Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:gap-6 shrink-0">
          <dl className="grid grid-cols-3 gap-5 border-t border-[#EBF2ED] pt-4 sm:border-t-0 sm:border-l sm:pl-6 sm:pt-0">
            <div>
              <dt className="text-xs text-[#4C6355]">Plots</dt>
              <dd
                data-testid="valid-plot-count"
                className="mt-1 font-mono text-lg font-semibold text-[#112218] tabular-nums"
              >
                {result.validCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4C6355]">Common Denom.</dt>
              <dd
                data-testid="common-denominator"
                className="mt-1 font-mono text-lg font-semibold text-[#112218] tabular-nums"
              >
                {hasValid ? result.commonDenominator.toLocaleString('en-IN') : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4C6355]">
                {result.isCustomTotal && result.remainingScaled !== 0n
                  ? 'Allocated'
                  : 'Exact Sum'}
              </dt>
              <dd
                data-testid="rational-sum"
                className={cn(
                  'mt-1 font-mono text-lg font-semibold tabular-nums',
                  result.isOverAllocated ? 'text-[#B91C1C]' : 'text-[#15803D]'
                )}
              >
                {!hasValid
                  ? '0%'
                  : result.isCustomTotal && result.remainingScaled !== 0n
                    ? result.allocatedPercentageDisplay
                    : '100%'}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#EBF2ED] pt-4 sm:border-t-0 sm:border-l sm:pl-6 sm:pt-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyAll}
              disabled={!hasValid}
            >
              {copiedAll ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy All
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportStatementToExcel(result, { title, unit, regionConfig })
              }
              disabled={!hasValid}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
              Excel
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                exportStatementToPdf(result, { title, unit, regionConfig })
              }
              disabled={!hasValid}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              PDF
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
