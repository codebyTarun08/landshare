import { AlertTriangle, CheckCircle2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  AllocationEntryInput,
  LandEntryInput,
  PlotComparisonInput,
  calculateEqualDivision,
  calculateRemainingLand,
  compareLandPlots,
} from '@/src/utils/fractionMath';
import { getUnitDefinition, LandUnitId } from '@/src/utils/landUnits';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select } from './ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import { cn } from '@/src/lib/utils';

type SubTool = 'equal' | 'remaining' | 'compare';

interface DistributionToolsPanelProps {
  calculatorTotal: string;
  calculatorEntries: LandEntryInput[];
  unit: LandUnitId;
  hasCalculatorTotal: boolean;
  onApplyEntriesToCalculator: (title: string, entries: LandEntryInput[]) => void;
}

export function DistributionToolsPanel({
  calculatorTotal,
  calculatorEntries,
  unit,
  hasCalculatorTotal,
  onApplyEntriesToCalculator,
}: DistributionToolsPanelProps) {
  const [subTool, setSubTool] = useState<SubTool>('equal');
  const unitDef = getUnitDefinition(unit);

  // 1. Equal Division State
  const [equalTotal, setEqualTotal] = useState(
    hasCalculatorTotal ? calculatorTotal : '3.1570'
  );
  const [ownerCountStr, setOwnerCountStr] = useState('4');
  const [equalPrecision, setEqualPrecision] = useState(4);

  // 2. Remaining Land / Unequal Distribution State
  const [targetTotal, setTargetTotal] = useState('5.0000');
  const [allocations, setAllocations] = useState<AllocationEntryInput[]>([
    { id: 'alloc-1', owner: 'Heir 1', plotNumber: 'P-201', allocated: '1.2500' },
    { id: 'alloc-2', owner: 'Heir 2', plotNumber: 'P-202', allocated: '1.5000' },
    { id: 'alloc-3', owner: 'Heir 3', plotNumber: 'P-203', allocated: '0.9070' },
  ]);

  // 3. Plot Comparison State
  const [comparePlots, setComparePlots] = useState<PlotComparisonInput[]>([
    { id: 'cmp-1', label: 'Plot A (North)', measurement: '0.2825' },
    { id: 'cmp-2', label: 'Plot B (East)', measurement: '0.1215' },
    { id: 'cmp-3', label: 'Plot C (Main)', measurement: '1.2950' },
  ]);
  const [basePlotId, setBasePlotId] = useState<string>('cmp-1');

  const ownerCountNum = Number(ownerCountStr);
  const equalResult = useMemo(
    () => calculateEqualDivision(equalTotal, ownerCountNum, equalPrecision),
    [equalTotal, ownerCountNum, equalPrecision]
  );

  const remainingResult = useMemo(
    () => calculateRemainingLand(targetTotal, allocations),
    [targetTotal, allocations]
  );

  const compareResult = useMemo(
    () => compareLandPlots(comparePlots, basePlotId),
    [comparePlots, basePlotId]
  );

  const handleApplyEqualToCalculator = () => {
    if (!equalResult.valid || equalResult.ownerCount > 50) return;
    const generated: LandEntryInput[] = Array.from(
      { length: equalResult.ownerCount },
      (_, idx) => ({
        id: `eq-${Date.now()}-${idx}`,
        owner: `Owner ${idx + 1}`,
        plotNumber: `P-${idx + 1}`,
        measurement: equalResult.perOwnerDecimal,
      })
    );
    onApplyEntriesToCalculator(
      `Equal Division (${equalResult.totalDisplay} ${unitDef.shortLabel} ÷ ${equalResult.ownerCount})`,
      generated
    );
  };

  const handleSyncCompareFromCalculator = () => {
    const validOnes = calculatorEntries
      .filter((e) => e.measurement.trim() !== '')
      .map((e, idx) => ({
        id: `sync-${idx}-${e.id}`,
        label: e.owner.trim() || `Plot ${idx + 1}`,
        measurement: e.measurement,
      }));
    if (validOnes.length >= 2) {
      setComparePlots(validOnes);
      setBasePlotId(validOnes[0].id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Segmented Tool Switcher */}
      <div
        role="tablist"
        aria-label="Land distribution and comparison tools"
        className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#D8E4DC] bg-white p-1.5"
      >
        {(
          [
            { id: 'equal', label: 'Equal Division' },
            { id: 'remaining', label: 'Remaining Land & Unequal Split' },
            { id: 'compare', label: 'Compare Plots' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={subTool === tab.id}
            onClick={() => setSubTool(tab.id)}
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
              subTool === tab.id
                ? 'bg-[#15803D] text-white'
                : 'text-[#354E3F] hover:bg-[#EDF5F0] hover:text-[#112218]'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. EQUAL DIVISION */}
      {subTool === 'equal' && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Divide Total Land Equally</CardTitle>
              <CardDescription>
                Split a total area into identical ownership shares with exact fractions and percentages.
              </CardDescription>
            </div>
            {hasCalculatorTotal && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setEqualTotal(calculatorTotal)}
              >
                Use Calculator Total ({calculatorTotal} {unitDef.shortLabel})
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="equal-total-input">
                  Total Land ({unitDef.name})
                </Label>
                <Input
                  id="equal-total-input"
                  inputMode="decimal"
                  value={equalTotal}
                  onChange={(e) => setEqualTotal(e.target.value)}
                  className="font-mono text-right tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="equal-owners-input">Number of Owners</Label>
                <Input
                  id="equal-owners-input"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={ownerCountStr}
                  onChange={(e) => setOwnerCountStr(e.target.value)}
                  className="font-mono text-right tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="equal-precision-select">Display Decimals</Label>
                <Select
                  id="equal-precision-select"
                  value={String(equalPrecision)}
                  onChange={(e) => setEqualPrecision(Number(e.target.value))}
                >
                  <option value="4">4 decimal places</option>
                  <option value="6">6 decimal places</option>
                </Select>
              </div>
            </div>

            {!equalResult.valid ? (
              <p role="alert" className="text-sm text-[#B91C1C]">
                {equalResult.error}
              </p>
            ) : (
              <div className="space-y-5">
                <dl className="grid gap-4 rounded-xl border border-[#CBE0D1] bg-[#F4F9F5] p-5 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs font-medium text-[#4C6355]">
                      Per-Owner Land Area
                    </dt>
                    <dd
                      data-testid="equal-per-owner"
                      className="mt-1 font-mono text-2xl font-semibold text-[#14532D] tabular-nums"
                    >
                      {equalResult.perOwnerDecimal}{' '}
                      <span className="text-sm font-normal text-[#354E3F]">
                        {unitDef.shortLabel}
                      </span>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-[#4C6355]">
                      Exact Ownership Fraction
                    </dt>
                    <dd
                      data-testid="equal-fraction"
                      className="mt-1 font-mono text-2xl font-semibold text-[#112218] tabular-nums"
                    >
                      {equalResult.perOwnerExactFraction}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-[#4C6355]">
                      Each Owner Percentage
                    </dt>
                    <dd
                      data-testid="equal-percentage"
                      className="mt-1 font-mono text-2xl font-semibold text-[#112218] tabular-nums"
                    >
                      {equalResult.perOwnerPercentage}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#4C6355]">
                  <span className="font-mono tabular-nums">
                    Sum of {equalResult.ownerCount} rounded shares: {equalResult.reconstructedTotal}{' '}
                    {unitDef.shortLabel} (rounding variance: {equalResult.roundingDifference})
                  </span>
                  {equalResult.ownerCount <= 50 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleApplyEqualToCalculator}
                    >
                      Load into Main Calculator
                    </Button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 2. REMAINING LAND & UNEQUAL DISTRIBUTION */}
      {subTool === 'remaining' && (
        <Card>
          <CardHeader>
            <CardTitle>Remaining Land & Unequal Distribution</CardTitle>
            <CardDescription>
              Allocate unequal plots against a fixed total land parcel and track exact remaining unallocated area.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
              <div className="sm:col-span-5 space-y-1.5">
                <Label htmlFor="target-total-land">
                  Total Available Land ({unitDef.name})
                </Label>
                <Input
                  id="target-total-land"
                  inputMode="decimal"
                  value={targetTotal}
                  onChange={(e) => setTargetTotal(e.target.value)}
                  className="font-mono text-right tabular-nums"
                />
              </div>
              {hasCalculatorTotal && (
                <div className="sm:col-span-7">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setTargetTotal(calculatorTotal)}
                  >
                    Set to Calculator Total ({calculatorTotal} {unitDef.shortLabel})
                  </Button>
                </div>
              )}
            </div>

            {remainingResult.valid && (
              <div
                className={cn(
                  'rounded-xl border p-5',
                  remainingResult.isOverAllocated
                    ? 'border-[#FECACA] bg-[#FEF2F2]'
                    : 'border-[#CBE0D1] bg-[#F4F9F5]'
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    {remainingResult.isOverAllocated ? (
                      <>
                        <AlertTriangle
                          className="h-4 w-4 text-[#B91C1C]"
                          aria-hidden="true"
                        />
                        <span className="text-[#991B1B]">
                          Over-Allocated by {remainingResult.remainingDisplay.replace('-', '')}{' '}
                          {unitDef.shortLabel}
                        </span>
                      </>
                    ) : remainingResult.isExactMatch ? (
                      <>
                        <CheckCircle2
                          className="h-4 w-4 text-[#15803D]"
                          aria-hidden="true"
                        />
                        <span className="text-[#14532D]">
                          100% Fully Distributed — Exact Balance
                        </span>
                      </>
                    ) : (
                      <span className="text-[#14532D]">
                        Remaining Land Available for Distribution
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-[#4C6355] tabular-nums">
                    Allocated: {remainingResult.distributedPercentage}
                  </span>
                </div>

                <dl className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-[#4C6355]">Distributed Total</dt>
                    <dd className="mt-1 font-mono text-xl font-semibold text-[#112218] tabular-nums">
                      {remainingResult.distributedTotalDisplay} {unitDef.shortLabel}
                    </dd>
                    <div className="font-mono text-xs text-[#4C6355]">
                      Fraction: {remainingResult.distributedFraction}
                    </div>
                  </div>

                  <div>
                    <dt className="text-xs text-[#4C6355]">
                      {remainingResult.isOverAllocated ? 'Excess Allocated' : 'Remaining Land'}
                    </dt>
                    <dd
                      data-testid="remaining-land-value"
                      className={cn(
                        'mt-1 font-mono text-xl font-semibold tabular-nums',
                        remainingResult.isOverAllocated
                          ? 'text-[#B91C1C]'
                          : 'text-[#14532D]'
                      )}
                    >
                      {remainingResult.remainingDisplay} {unitDef.shortLabel}
                    </dd>
                    <div className="font-mono text-xs text-[#4C6355]">
                      Fraction: {remainingResult.remainingFraction}
                    </div>
                  </div>

                  <div>
                    <dt className="text-xs text-[#4C6355]">Remaining Share</dt>
                    <dd className="mt-1 font-mono text-xl font-semibold text-[#112218] tabular-nums">
                      {remainingResult.remainingPercentage}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {/* Allocation Rows */}
            <div className="space-y-3">
              {allocations.map((item, idx) => {
                const rowErr = remainingResult.invalidRowIds[item.id];
                const computed = remainingResult.rows.find((r) => r.id === item.id);
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-start"
                  >
                    <div className="sm:col-span-4">
                      <Label htmlFor={`alloc-owner-${idx}`} className="sr-only">
                        Owner {idx + 1}
                      </Label>
                      <Input
                        id={`alloc-owner-${idx}`}
                        value={item.owner}
                        placeholder={`Owner ${idx + 1}`}
                        onChange={(e) =>
                          setAllocations((prev) =>
                            prev.map((a) =>
                              a.id === item.id ? { ...a, owner: e.target.value } : a
                            )
                          )
                        }
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Label htmlFor={`alloc-amt-${idx}`} className="sr-only">
                        Allocated land for {item.owner || `Owner ${idx + 1}`}
                      </Label>
                      <Input
                        id={`alloc-amt-${idx}`}
                        inputMode="decimal"
                        hasError={Boolean(rowErr)}
                        value={item.allocated}
                        placeholder="0.0000"
                        className="font-mono text-right tabular-nums"
                        onChange={(e) =>
                          setAllocations((prev) =>
                            prev.map((a) =>
                              a.id === item.id ? { ...a, allocated: e.target.value } : a
                            )
                          )
                        }
                      />
                      {rowErr && (
                        <p className="mt-1 text-right text-xs text-[#B91C1C]">
                          {rowErr}
                        </p>
                      )}
                    </div>
                    <div className="sm:col-span-4 flex items-center justify-end gap-3 h-10 font-mono text-xs tabular-nums text-[#354E3F]">
                      {computed ? (
                        <>
                          <span className="font-semibold text-[#14532D]">
                            {computed.fractionOfTotal}
                          </span>
                          <span>/</span>
                          <span>{computed.percentageOfTotal}</span>
                        </>
                      ) : (
                        <span className="text-[#7D9486]">—</span>
                      )}
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove allocation for ${item.owner || `Owner ${idx + 1}`}`}
                        onClick={() =>
                          setAllocations((prev) => prev.filter((a) => a.id !== item.id))
                        }
                        className="h-9 w-9 text-[#5B7263] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setAllocations((prev) => [
                      ...prev,
                      {
                        id: `alloc-${Date.now()}`,
                        owner: `Heir ${prev.length + 1}`,
                        allocated: '',
                      },
                    ])
                  }
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Allocation
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 3. COMPARE TWO OR MORE PLOTS */}
      {subTool === 'compare' && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Compare Two or More Land Plots</CardTitle>
              <CardDescription>
                Calculate exact relative percentage, simplified ratio fraction, and area difference against a reference plot.
              </CardDescription>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSyncCompareFromCalculator}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Import Plots from Calculator
            </Button>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="space-y-2.5">
              {comparePlots.map((plot, idx) => (
                <div
                  key={plot.id}
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-5">
                    <Label htmlFor={`cmp-label-${idx}`} className="sr-only">
                      Plot {idx + 1} label
                    </Label>
                    <Input
                      id={`cmp-label-${idx}`}
                      value={plot.label}
                      placeholder={`Plot ${idx + 1}`}
                      onChange={(e) =>
                        setComparePlots((prev) =>
                          prev.map((p) =>
                            p.id === plot.id ? { ...p, label: e.target.value } : p
                          )
                        )
                      }
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <Label htmlFor={`cmp-val-${idx}`} className="sr-only">
                      Measurement for {plot.label || `Plot ${idx + 1}`}
                    </Label>
                    <Input
                      id={`cmp-val-${idx}`}
                      inputMode="decimal"
                      value={plot.measurement}
                      placeholder="0.0000"
                      className="font-mono text-right tabular-nums"
                      onChange={(e) =>
                        setComparePlots((prev) =>
                          prev.map((p) =>
                            p.id === plot.id
                              ? { ...p, measurement: e.target.value }
                              : p
                          )
                        )
                      }
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center">
                    <button
                      type="button"
                      onClick={() => setBasePlotId(plot.id)}
                      className={cn(
                        'w-full rounded-lg border px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer',
                        basePlotId === plot.id
                          ? 'border-[#15803D] bg-[#EDF5F0] text-[#14532D]'
                          : 'border-[#CBDAD0] bg-white text-[#4C6355] hover:bg-[#F6F9F7]'
                      )}
                    >
                      {basePlotId === plot.id ? 'Reference Plot' : 'Set Reference'}
                    </button>
                  </div>

                  <div className="sm:col-span-1 flex justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={comparePlots.length <= 2}
                      aria-label={`Remove ${plot.label || `Plot ${idx + 1}`}`}
                      onClick={() =>
                        setComparePlots((prev) => prev.filter((p) => p.id !== plot.id))
                      }
                      className="h-9 w-9 text-[#5B7263] hover:text-[#B91C1C]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setComparePlots((prev) => [
                    ...prev,
                    {
                      id: `cmp-${Date.now()}`,
                      label: `Plot ${String.fromCharCode(65 + prev.length)}`,
                      measurement: '',
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Plot to Compare
              </Button>
            </div>

            {!compareResult.valid ? (
              <p className="text-sm text-[#4C6355]">{compareResult.error}</p>
            ) : (
              <div className="rounded-xl border border-[#D8E4DC] overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Plot</TableHead>
                      <TableHead className="text-right">
                        Area ({unitDef.shortLabel})
                      </TableHead>
                      <TableHead className="text-right">Relative to Reference</TableHead>
                      <TableHead className="text-right">Ratio Fraction</TableHead>
                      <TableHead className="text-right">Difference</TableHead>
                      <TableHead className="text-right">Share of Combined</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {compareResult.plots.map((p) => {
                      const isBase = p.id === compareResult.basePlotId;
                      return (
                        <TableRow
                          key={p.id}
                          className={isBase ? 'bg-[#F4F9F5]' : undefined}
                        >
                          <TableCell className="font-medium text-[#112218]">
                            {p.label}
                            {isBase && (
                              <span className="ml-2 text-xs font-normal text-[#15803D]">
                                (Reference)
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {p.measurementDisplay}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-[#14532D] tabular-nums">
                            {p.relativeToBasePercent}
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {p.relativeToBaseFraction}
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums text-[#354E3F]">
                            {isBase ? '0' : p.differenceFromBase}
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {p.shareOfCombinedPercentage}{' '}
                            <span className="text-xs text-[#4C6355]">
                              ({p.shareOfCombinedFraction})
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
