import { LandShareCalculationResult } from '@/src/utils/fractionMath';
import {
  getUnitDefinition,
  isRegionalUnit,
  LandUnitId,
  RegionalUnitConfig,
} from '@/src/utils/landUnits';

interface PrintableStatementProps {
  title: string;
  result: LandShareCalculationResult;
  unit: LandUnitId;
  regionConfig: RegionalUnitConfig;
}

export function PrintableStatement({
  title,
  result,
  unit,
  regionConfig,
}: PrintableStatementProps) {
  const unitDef = getUnitDefinition(unit);
  const dateStr = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
  }).format(new Date());

  return (
    <section
      aria-label="Printable Land Distribution Statement"
      className="print-only hidden bg-white text-[#112218]"
    >
      <div className="border-b-2 border-[#15803D] pb-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#112218]">
              LandShare Calculator — Land Distribution Statement
            </h1>
            <p className="mt-0.5 text-sm text-[#4C6355]">
              {title || 'Land Measurement & Individual Ownership Share Record'}
            </p>
          </div>
          <div className="text-right text-xs text-[#4C6355]">
            <div>Date: {dateStr}</div>
            <div>Unit: {unitDef.name}</div>
          </div>
        </div>
        {isRegionalUnit(unit) && (
          <p className="mt-2 text-xs text-[#354E3F]">
            Regional Unit Basis: {regionConfig.regionName} (1 Bigha ={' '}
            {regionConfig.bighaSqFt} sq.ft., 1 Katha = {regionConfig.kathaSqFt}{' '}
            sq.ft., 1 Biswa = {regionConfig.biswaSqFt} sq.ft.)
          </p>
        )}
      </div>

      <div className="my-5 grid grid-cols-3 gap-4 border border-[#D8E4DC] bg-[#F6F9F7] p-4">
        <div>
          <div className="text-xs text-[#4C6355]">Total Land Area</div>
          <div className="mt-1 font-mono text-lg font-bold tabular-nums">
            {result.totalDecimal} {unitDef.name}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#4C6355]">Included Plots / Owners</div>
          <div className="mt-1 font-mono text-lg font-bold tabular-nums">
            {result.validCount}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#4C6355]">
            {result.isCustomTotal && result.remainingScaled !== 0n
              ? 'Allocated Share'
              : 'Verified Share Sum'}
          </div>
          <div className="mt-1 font-mono text-lg font-bold tabular-nums">
            {result.isCustomTotal && result.remainingScaled !== 0n
              ? `${result.allocatedPercentageDisplay} (${result.rationalSumText})`
              : `100.0000% (${result.rationalSumText})`}
          </div>
        </div>
      </div>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-y border-[#112218] bg-[#EDF5F0]">
            <th className="px-3 py-2 text-center font-semibold">#</th>
            <th className="px-3 py-2 text-left font-semibold">Owner / Description</th>
            <th className="px-3 py-2 text-left font-semibold">Plot No.</th>
            <th className="px-3 py-2 text-right font-semibold">
              Measurement ({unitDef.shortLabel})
            </th>
            <th className="px-3 py-2 text-right font-semibold">Simplified Fraction</th>
            <th className="px-3 py-2 text-right font-semibold">Common Fraction</th>
            <th className="px-3 py-2 text-right font-semibold">Percentage</th>
          </tr>
        </thead>
        <tbody>
          {result.rows.map((row) => (
            <tr key={row.id} className="border-b border-[#D8E4DC]">
              <td className="px-3 py-2 text-center font-mono tabular-nums">
                {row.index}
              </td>
              <td className="px-3 py-2 font-medium">{row.owner}</td>
              <td className="px-3 py-2 font-mono text-xs">
                {row.plotNumber || '—'}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {row.measurementDisplay}
              </td>
              <td className="px-3 py-2 text-right font-mono font-semibold tabular-nums">
                {row.simplifiedFractionText}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {row.commonFractionText}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {row.percentageDisplay}
              </td>
            </tr>
          ))}
          {result.isCustomTotal && result.remainingScaled > 0n && (
            <tr className="border-b border-[#D8E4DC] bg-[#FAFDFB] text-[#4C6355]">
              <td className="px-3 py-2 text-center font-mono">—</td>
              <td className="px-3 py-2 font-medium">Unallocated / Remaining</td>
              <td className="px-3 py-2 font-mono text-xs">—</td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {result.remainingDecimal}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {result.remainingSimplifiedText}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {result.remainingCommonText}
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums">
                {result.remainingPercentageDisplay}
              </td>
            </tr>
          )}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-[#112218] bg-[#EDF5F0] font-semibold">
            <td />
            <td className="px-3 py-2.5" colSpan={2}>
              {result.isCustomTotal && result.isOverAllocated
                ? 'Allocated Total'
                : 'Total Verified'}
            </td>
            <td className="px-3 py-2.5 text-right font-mono tabular-nums">
              {result.isCustomTotal && result.isOverAllocated
                ? result.entriesSumDecimal
                : result.totalDecimal}
            </td>
            <td className="px-3 py-2.5 text-right font-mono tabular-nums">
              {result.isCustomTotal && result.remainingScaled > 0n
                ? '1/1'
                : result.rationalSumText}
            </td>
            <td className="px-3 py-2.5 text-right font-mono tabular-nums">
              {result.isCustomTotal && result.isOverAllocated
                ? result.rationalSumText
                : `${result.commonDenominator.toString()}/${result.commonDenominator.toString()}`}
            </td>
            <td className="px-3 py-2.5 text-right font-mono tabular-nums">
              {result.isCustomTotal && result.isOverAllocated
                ? result.allocatedPercentageDisplay
                : '100.0000%'}
            </td>
          </tr>
        </tfoot>
      </table>

      <div className="mt-10 grid grid-cols-2 gap-12 pt-8 text-xs text-[#4C6355]">
        <div className="border-t border-[#9EBCA8] pt-2">
          Prepared / Verified By (Name &amp; Signature)
        </div>
        <div className="border-t border-[#9EBCA8] pt-2">
          Surveyor / Witness Signature &amp; Date
        </div>
      </div>
    </section>
  );
}
