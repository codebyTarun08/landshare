import { Check, Copy, FileSpreadsheet, FileText } from 'lucide-react';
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
import { formatDecimalWithCommas } from '@/src/lib/utils';

interface TotalSummaryStripProps {
  result: LandShareCalculationResult;
  title: string;
  unit: LandUnitId;
  regionConfig: RegionalUnitConfig;
  onOpenConverter: () => void;
}

export function TotalSummaryStrip({
  result,
  title,
  unit,
  regionConfig,
  onOpenConverter,
}: TotalSummaryStripProps) {
  const [copiedAll, setCopiedAll] = useState(false);
  const unitDef = getUnitDefinition(unit);
  const hasValid = result.validCount > 0;

  // Quick equivalent conversions for practical field reference
  const equivalents = hasValid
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
      // Fallback copy if clipboard API restricted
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

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-6 p-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Primary Focal Anchor: Total Land Area */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#4C6355]">
            <span>Total Land Area</span>
            <span aria-hidden="true">·</span>
            <span>{unitDef.name}</span>
            {isRegionalUnit(unit) && (
              <>
                <span aria-hidden="true">·</span>
                <span>{regionConfig.regionName}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-baseline gap-2.5">
            <p
              data-testid="total-land-value"
              className="font-mono text-3xl font-semibold tracking-tight text-[#112218] tabular-nums sm:text-4xl"
            >
              {result.totalDecimal}
            </p>
            <span className="text-base font-medium text-[#15803D]">
              {unitDef.name}
            </span>
          </div>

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
              Enter one or more positive land measurements to calculate totals and shares.
            </p>
          )}
        </div>

        {/* Right Side: Structured Mathematical Verification Metrics + Export Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center lg:gap-6">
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
              <dt className="text-xs text-[#4C6355]">Exact Sum</dt>
              <dd
                data-testid="rational-sum"
                className="mt-1 font-mono text-lg font-semibold text-[#15803D] tabular-nums"
              >
                {hasValid ? '100%' : '0%'}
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
