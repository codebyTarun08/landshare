import { ArrowRightLeft, Check, Copy, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { validateMeasurementString } from '@/src/utils/fractionMath';
import {
  LAND_UNITS,
  LandUnitId,
  REGIONAL_PRESETS,
  RegionalUnitConfig,
  convertLandUnit,
  convertToAllUnits,
  getUnitDefinition,
} from '@/src/utils/landUnits';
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
import { formatDecimalWithCommas as formatWithCommas } from '@/src/lib/utils';

interface UnitConverterPanelProps {
  regionConfig: RegionalUnitConfig;
  onChangeRegionConfig: (config: RegionalUnitConfig) => void;
  calculatorTotal: string;
  calculatorUnit: LandUnitId;
  hasCalculatorTotal: boolean;
}

export function UnitConverterPanel({
  regionConfig,
  onChangeRegionConfig,
  calculatorTotal,
  calculatorUnit,
  hasCalculatorTotal,
}: UnitConverterPanelProps) {
  const [inputValue, setInputValue] = useState(
    hasCalculatorTotal ? calculatorTotal : '3.1570'
  );
  const [fromUnit, setFromUnit] = useState<LandUnitId>(calculatorUnit);
  const [targetUnit, setTargetUnit] = useState<LandUnitId>('sqft');
  const [precision, setPrecision] = useState<number>(4);
  const [copiedUnit, setCopiedUnit] = useState<string | null>(null);

  const inputValidation = validateMeasurementString(inputValue, 8);
  const bighaCheck = validateMeasurementString(regionConfig.bighaSqFt, 6);
  const kathaCheck = validateMeasurementString(regionConfig.kathaSqFt, 6);
  const biswaCheck = validateMeasurementString(regionConfig.biswaSqFt, 6);
  const regionValid = bighaCheck.valid && kathaCheck.valid && biswaCheck.valid;

  const allConversions = useMemo(() => {
    if (!inputValidation.valid || !regionValid) return [];
    try {
      return convertToAllUnits(inputValue, fromUnit, regionConfig, precision);
    } catch {
      return [];
    }
  }, [inputValidation.valid, regionValid, inputValue, fromUnit, regionConfig, precision]);

  const directResult = useMemo(() => {
    if (!inputValidation.valid || !regionValid) return null;
    try {
      return convertLandUnit(inputValue, fromUnit, targetUnit, regionConfig, precision);
    } catch {
      return null;
    }
  }, [inputValidation.valid, regionValid, inputValue, fromUnit, targetUnit, regionConfig, precision]);

  const handlePresetChange = (regionId: string) => {
    const found = REGIONAL_PRESETS.find((r) => r.regionId === regionId);
    if (found) {
      onChangeRegionConfig(found);
    } else if (regionId === 'custom') {
      onChangeRegionConfig({
        ...regionConfig,
        regionId: 'custom',
        regionName: 'Custom Regional Settings',
        notes: 'User-defined square feet conversion factors for Bigha, Katha, and Biswa.',
      });
    }
  };

  const handleCustomFactorChange = (
    field: 'bighaSqFt' | 'kathaSqFt' | 'biswaSqFt',
    value: string
  ) => {
    onChangeRegionConfig({
      ...regionConfig,
      regionId: 'custom',
      regionName: 'Custom Regional Settings',
      notes: 'User-defined square feet conversion factors for Bigha, Katha, and Biswa.',
      [field]: value,
    });
  };

  const handleSwapUnits = () => {
    const prevFrom = fromUnit;
    setFromUnit(targetUnit);
    setTargetUnit(prevFrom);
  };

  const handlePullCalculatorTotal = () => {
    if (!hasCalculatorTotal) return;
    setInputValue(calculatorTotal);
    setFromUnit(calculatorUnit);
  };

  const handleCopyValue = async (unitId: string, text: string) => {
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
    setCopiedUnit(unitId);
    setTimeout(() => setCopiedUnit((p) => (p === unitId ? null : p)), 1500);
  };

  const fromDef = getUnitDefinition(fromUnit);
  const toDef = getUnitDefinition(targetUnit);

  return (
    <div className="space-y-6">
      {/* Regional Indian Units Configuration Card */}
      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Regional Indian Unit Settings (Bigha, Katha, Biswa)</CardTitle>
            <CardDescription>
              Bigha, Katha, and Biswa vary significantly across Indian states and districts. Select your state preset or enter local revenue square-feet equivalents before converting.
            </CardDescription>
          </div>
          {regionConfig.regionId === 'custom' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onChangeRegionConfig(REGIONAL_PRESETS[0])}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset to Bihar Preset
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-12">
            <div className="md:col-span-5 space-y-1.5">
              <Label htmlFor="region-preset-select">State / Regional Standard</Label>
              <Select
                id="region-preset-select"
                value={regionConfig.regionId}
                onChange={(e) => handlePresetChange(e.target.value)}
              >
                {REGIONAL_PRESETS.map((preset) => (
                  <option key={preset.regionId} value={preset.regionId}>
                    {preset.regionName}
                  </option>
                ))}
                <option value="custom">Custom Regional Values</option>
              </Select>
              <p className="text-xs text-[#4C6355]">{regionConfig.notes}</p>
            </div>

            <div className="md:col-span-7 grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="bigha-sqft">1 Bigha (sq.ft.)</Label>
                <Input
                  id="bigha-sqft"
                  inputMode="decimal"
                  value={regionConfig.bighaSqFt}
                  hasError={!bighaCheck.valid}
                  onChange={(e) => handleCustomFactorChange('bighaSqFt', e.target.value)}
                  className="font-mono text-right tabular-nums"
                />
                {!bighaCheck.valid && (
                  <p className="text-xs text-[#B91C1C]">{bighaCheck.error}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="katha-sqft">1 Katha (sq.ft.)</Label>
                <Input
                  id="katha-sqft"
                  inputMode="decimal"
                  value={regionConfig.kathaSqFt}
                  hasError={!kathaCheck.valid}
                  onChange={(e) => handleCustomFactorChange('kathaSqFt', e.target.value)}
                  className="font-mono text-right tabular-nums"
                />
                {!kathaCheck.valid && (
                  <p className="text-xs text-[#B91C1C]">{kathaCheck.error}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="biswa-sqft">1 Biswa (sq.ft.)</Label>
                <Input
                  id="biswa-sqft"
                  inputMode="decimal"
                  value={regionConfig.biswaSqFt}
                  hasError={!biswaCheck.valid}
                  onChange={(e) => handleCustomFactorChange('biswaSqFt', e.target.value)}
                  className="font-mono text-right tabular-nums"
                />
                {!biswaCheck.valid && (
                  <p className="text-xs text-[#B91C1C]">{biswaCheck.error}</p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Unit Converter Card */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Land Unit Conversion Calculator</CardTitle>
            <CardDescription>
              Convert any land measurement accurately across all 8 supported standard and regional units.
            </CardDescription>
          </div>
          {hasCalculatorTotal && (
            <Button variant="secondary" size="sm" onClick={handlePullCalculatorTotal}>
              Use Current Total ({calculatorTotal}{' '}
              {getUnitDefinition(calculatorUnit).shortLabel})
            </Button>
          )}
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Direct Pair Converter */}
          <div className="grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="converter-value">Area Value</Label>
              <Input
                id="converter-value"
                inputMode="decimal"
                value={inputValue}
                hasError={!inputValidation.valid}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="3.1570"
                className="font-mono text-right tabular-nums"
              />
              {!inputValidation.valid && (
                <p className="text-xs text-[#B91C1C]">{inputValidation.error}</p>
              )}
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="converter-from">From Unit</Label>
              <Select
                id="converter-from"
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value as LandUnitId)}
              >
                {LAND_UNITS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.shortLabel})
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-1 flex justify-center">
              <Button
                variant="outline"
                size="icon"
                onClick={handleSwapUnits}
                aria-label="Swap source and target units"
                title="Swap units"
                className="h-10 w-10"
              >
                <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <Label htmlFor="converter-to">To Unit</Label>
              <Select
                id="converter-to"
                value={targetUnit}
                onChange={(e) => setTargetUnit(e.target.value as LandUnitId)}
              >
                {LAND_UNITS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.shortLabel})
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <Label htmlFor="converter-precision">Decimals</Label>
              <Select
                id="converter-precision"
                value={String(precision)}
                onChange={(e) => setPrecision(Number(e.target.value))}
              >
                <option value="2">2 decimals</option>
                <option value="4">4 decimals</option>
                <option value="6">6 decimals</option>
              </Select>
            </div>
          </div>

          {/* Direct Result Banner */}
          {directResult !== null && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#CBE0D1] bg-[#F4F9F5] px-5 py-4">
              <div>
                <div className="text-xs font-medium text-[#4C6355]">
                  Converted Equivalent ({regionConfig.regionName})
                </div>
                <div
                  data-testid="direct-conversion-result"
                  className="mt-1 flex flex-wrap items-baseline gap-2 font-mono tabular-nums"
                >
                  <span className="text-sm text-[#4C6355]">
                    {inputValidation.normalized} {fromDef.name} =
                  </span>
                  <span className="text-2xl font-semibold text-[#14532D]">
                    {directResult}
                  </span>
                  <span className="text-base font-medium text-[#112218]">
                    {toDef.name}
                  </span>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleCopyValue(
                    'direct',
                    `${inputValidation.normalized} ${fromDef.name} = ${directResult} ${toDef.name}`
                  )
                }
              >
                {copiedUnit === 'direct' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Result
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Complete 8-Unit Table */}
          {allConversions.length > 0 && (
            <div className="rounded-xl border border-[#D8E4DC] overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Unit</TableHead>
                    <TableHead>Basis / Notes</TableHead>
                    <TableHead className="text-right">1 Unit in sq.ft.</TableHead>
                    <TableHead className="text-right">Converted Area</TableHead>
                    <TableHead className="w-16 text-right">Copy</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allConversions.map((item) => {
                    const isSource = item.unit.id === fromUnit;
                    return (
                      <TableRow
                        key={item.unit.id}
                        className={isSource ? 'bg-[#F4F9F5]' : undefined}
                      >
                        <TableCell>
                          <div className="font-medium text-[#112218]">
                            {item.unit.name}
                            {isSource && (
                              <span className="ml-2 text-xs font-normal text-[#15803D]">
                                (Source)
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#4C6355]">
                            {item.unit.shortLabel}
                            {item.unit.isRegional ? ` · ${regionConfig.regionName}` : ' · Standard'}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-[#4C6355]">
                          {item.unit.description}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-[#4C6355] tabular-nums">
                          {formatWithCommas(item.exactSqFtPerUnit)}
                        </TableCell>
                        <TableCell
                          data-testid={`converted-${item.unit.id}`}
                          className="text-right font-mono text-sm font-semibold text-[#112218] tabular-nums"
                        >
                          {formatWithCommas(item.valueDisplay)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              handleCopyValue(
                                item.unit.id,
                                `${item.valueDisplay} ${item.unit.name}`
                              )
                            }
                            aria-label={`Copy converted ${item.unit.name} value`}
                            className="h-8 w-8"
                          >
                            {copiedUnit === item.unit.id ? (
                              <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                            ) : (
                              <Copy className="h-4 w-4 text-[#4C6355]" aria-hidden="true" />
                            )}
                          </Button>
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
    </div>
  );
}
