import { useCallback, useMemo, useState } from 'react';
import { ActiveTab, Header } from './components/Header';
import { HistoryPanel } from './components/HistoryPanel';
import { MeasurementInputPanel } from './components/MeasurementInputPanel';
import { PrintableStatement } from './components/PrintableStatement';
import { ShareResultsTable } from './components/ShareResultsTable';
import { ShareVisualization } from './components/ShareVisualization';
import { TotalSummaryStrip } from './components/TotalSummaryStrip';
import { UnitConverterPanel } from './components/UnitConverterPanel';
import { DistributionToolsPanel } from './components/DistributionToolsPanel';
import {
  LandEntryInput,
  SAMPLE_LAND_ENTRIES,
  calculateLandShares,
  scaleEntriesToTargetTotal,
} from './utils/fractionMath';
import { LandUnitId, RegionalUnitConfig, isRegionalUnit } from './utils/landUnits';
import {
  SavedCalculation,
  addCalculationToHistory,
  clearCalculationHistory,
  deleteCalculationFromHistory,
  loadCalculationHistory,
  loadRegionConfig,
  saveRegionConfig,
} from './utils/storage';

const DEFAULT_TITLE = 'Sample Land Partition — 6 Owners';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('calculator');
  const [title, setTitle] = useState<string>(DEFAULT_TITLE);
  const [unit, setUnit] = useState<LandUnitId>('decimal');
  const [entries, setEntries] = useState<LandEntryInput[]>(() =>
    SAMPLE_LAND_ENTRIES.map((e) => ({ ...e }))
  );
  const [customTotal, setCustomTotal] = useState<string | null>(null);
  const [externalSyncVersion, setExternalSyncVersion] = useState<number>(0);

  const [regionConfig, setRegionConfig] = useState<RegionalUnitConfig>(() =>
    loadRegionConfig()
  );
  const [history, setHistory] = useState<SavedCalculation[]>(() =>
    loadCalculationHistory()
  );

  const calculationResult = useMemo(
    () => calculateLandShares(entries, customTotal ?? undefined),
    [entries, customTotal]
  );

  const handleRegionConfigChange = useCallback((next: RegionalUnitConfig) => {
    setRegionConfig(next);
    saveRegionConfig(next);
  }, []);

  const handleLoadSample = useCallback(() => {
    setTitle(DEFAULT_TITLE);
    setUnit('decimal');
    setCustomTotal(null);
    setEntries(SAMPLE_LAND_ENTRIES.map((e) => ({ ...e })));
    setExternalSyncVersion((v) => v + 1);
  }, []);

  const handleClearAll = useCallback(() => {
    setCustomTotal(null);
    setEntries([]);
    setExternalSyncVersion((v) => v + 1);
  }, []);

  const handleScaleEntriesToTotal = useCallback(() => {
    if (!customTotal || !calculationResult.isCustomTotal) return;
    const scaled = scaleEntriesToTargetTotal(entries, customTotal);
    setEntries(scaled);
    setCustomTotal(null);
    setExternalSyncVersion((v) => v + 1);
  }, [customTotal, calculationResult.isCustomTotal, entries]);

  const handleAddEmptyMeasurement = useCallback(() => {
    setEntries((prev) => [
      ...prev,
      {
        id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        owner: `Owner ${prev.length + 1}`,
        plotNumber: '',
        measurement: '',
      },
    ]);
    setExternalSyncVersion((v) => v + 1);
  }, []);

  const handleSaveToHistory = useCallback(() => {
    if (calculationResult.validCount === 0) return;
    const validEntries = entries.filter(
      (e) => !calculationResult.invalidRowIds[e.id]
    );
    const updated = addCalculationToHistory({
      title: title.trim() || 'Land Share Calculation',
      unit,
      regionName: isRegionalUnit(unit) ? regionConfig.regionName : undefined,
      totalDecimal: calculationResult.totalDecimal,
      customTotal: calculationResult.isCustomTotal ? calculationResult.totalDecimal : undefined,
      entries: validEntries,
    });
    setHistory(updated);
  }, [calculationResult, entries, title, unit, regionConfig.regionName]);

  const handleLoadHistoryItem = useCallback((item: SavedCalculation) => {
    setTitle(item.title);
    setUnit(item.unit);
    setCustomTotal(item.customTotal ?? null);
    setEntries(
      item.entries.map((e, idx) => ({
        id: e.id || `loaded-${idx}`,
        owner: e.owner,
        plotNumber: e.plotNumber ?? '',
        measurement: e.measurement,
      }))
    );
    setExternalSyncVersion((v) => v + 1);
    setActiveTab('calculator');
  }, []);

  const handleDeleteHistoryItem = useCallback((id: string) => {
    setHistory(deleteCalculationFromHistory(id));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory(clearCalculationHistory());
  }, []);

  const handleApplyEntriesFromTool = useCallback(
    (nextTitle: string, nextEntries: LandEntryInput[]) => {
      setTitle(nextTitle);
      setCustomTotal(null);
      setEntries(nextEntries);
      setExternalSyncVersion((v) => v + 1);
      setActiveTab('calculator');
    },
    []
  );

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F9F7] text-[#112218]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        historyCount={history.length}
        onPrint={handlePrint}
        canPrint={calculationResult.validCount > 0}
      />

      <main className="no-print flex-1 mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {activeTab === 'calculator' && (
          <div className="space-y-6">
            {/* Page Heading */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#112218] sm:text-[26px]">
                  Land Measurement &amp; Share Calculator
                </h1>
                <p className="mt-1 text-sm text-[#4C6355]">
                  Compute exact land totals, simplified ownership fractions, and percentage shares without floating-point errors.
                </p>
              </div>
            </div>

            {/* Dominant Focal Anchor: Total Land Summary Strip */}
            <TotalSummaryStrip
              result={calculationResult}
              title={title}
              unit={unit}
              regionConfig={regionConfig}
              customTotal={customTotal}
              onChangeCustomTotal={setCustomTotal}
              onScaleEntriesToTotal={handleScaleEntriesToTotal}
              onOpenConverter={() => setActiveTab('converter')}
            />

            {/* Primary Two-Column Workspace */}
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="min-w-0 lg:col-span-5">
                <MeasurementInputPanel
                  title={title}
                  entries={entries}
                  externalSyncVersion={externalSyncVersion}
                  unit={unit}
                  regionConfig={regionConfig}
                  canSave={calculationResult.validCount > 0}
                  onChangeTitle={setTitle}
                  onChangeEntries={setEntries}
                  onChangeUnit={setUnit}
                  onSaveHistory={handleSaveToHistory}
                  onLoadSample={handleLoadSample}
                  onClearAll={handleClearAll}
                  onConfigureRegion={() => setActiveTab('converter')}
                />
              </div>

              <div className="min-w-0 lg:col-span-7 space-y-6">
                <ShareResultsTable
                  result={calculationResult}
                  unit={unit}
                  onLoadSample={handleLoadSample}
                  onAddMeasurement={handleAddEmptyMeasurement}
                />

                <ShareVisualization result={calculationResult} unit={unit} />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'distribution' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#112218] sm:text-[26px]">
                Land Distribution &amp; Plot Comparison
              </h1>
              <p className="mt-1 text-sm text-[#4C6355]">
                Divide total land equally, track remaining land during unequal partition, or compare relative plot ratios.
              </p>
            </div>

            <DistributionToolsPanel
              calculatorTotal={calculationResult.totalDecimal}
              calculatorEntries={entries}
              unit={unit}
              hasCalculatorTotal={calculationResult.validCount > 0}
              onApplyEntriesToCalculator={handleApplyEntriesFromTool}
            />
          </div>
        )}

        {activeTab === 'converter' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#112218] sm:text-[26px]">
                Indian Land Unit Converter
              </h1>
              <p className="mt-1 text-sm text-[#4C6355]">
                Convert between Decimal, Square Feet, Square Meter, Acre, Hectare, Bigha, Katha, and Biswa with state-specific regional settings.
              </p>
            </div>

            <UnitConverterPanel
              regionConfig={regionConfig}
              onChangeRegionConfig={handleRegionConfigChange}
              calculatorTotal={calculationResult.totalDecimal}
              calculatorUnit={unit}
              hasCalculatorTotal={calculationResult.validCount > 0}
            />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#112218] sm:text-[26px]">
                Calculation History
              </h1>
              <p className="mt-1 text-sm text-[#4C6355]">
                Review, search, and restore your previously saved land distribution statements.
              </p>
            </div>

            <HistoryPanel
              history={history}
              onLoadCalculation={handleLoadHistoryItem}
              onDeleteCalculation={handleDeleteHistoryItem}
              onClearHistory={handleClearHistory}
              onGoToCalculator={() => setActiveTab('calculator')}
            />
          </div>
        )}
      </main>

      <footer className="no-print border-t border-[#DCE6DF] bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-2 px-4 py-4 text-xs text-[#4C6355] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span>
            LandShare Calculator — Exact BigInt rational arithmetic for land measurement and property distribution.
          </span>
          <span>
            All calculations and saved history remain private in your local browser.
          </span>
        </div>
      </footer>

      <PrintableStatement
        title={title}
        result={calculationResult}
        unit={unit}
        regionConfig={regionConfig}
      />
    </div>
  );
}
