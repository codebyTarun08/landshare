import { z } from 'zod';
import { LandEntryInput } from './fractionMath';
import { DEFAULT_REGION_CONFIG, LandUnitId, RegionalUnitConfig } from './landUnits';

const HISTORY_STORAGE_KEY = 'landshare_calculation_history_v1';
const REGION_STORAGE_KEY = 'landshare_region_config_v1';

const LandEntrySchema = z.object({
  id: z.string(),
  owner: z.string(),
  plotNumber: z.string().optional(),
  measurement: z.string(),
});

const RegionalUnitConfigSchema = z.object({
  regionId: z.string(),
  regionName: z.string(),
  notes: z.string(),
  bighaSqFt: z.string(),
  kathaSqFt: z.string(),
  biswaSqFt: z.string(),
});

const SavedCalculationSchema = z.object({
  id: z.string(),
  title: z.string(),
  createdAt: z.string(),
  unit: z.enum([
    'decimal',
    'sqft',
    'sqm',
    'acre',
    'hectare',
    'bigha',
    'katha',
    'biswa',
  ]),
  regionName: z.string().optional(),
  totalDecimal: z.string(),
  customTotal: z.string().optional(),
  entryCount: z.number(),
  entries: z.array(LandEntrySchema),
});

export type SavedCalculation = z.infer<typeof SavedCalculationSchema>;

const HistoryListSchema = z.array(SavedCalculationSchema);

export function loadCalculationHistory(): SavedCalculation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const result = HistoryListSchema.safeParse(parsed);
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

export function saveCalculationHistory(items: SavedCalculation[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function addCalculationToHistory(record: {
  title: string;
  unit: LandUnitId;
  regionName?: string;
  totalDecimal: string;
  customTotal?: string;
  entries: LandEntryInput[];
}): SavedCalculation[] {
  const existing = loadCalculationHistory();
  const next: SavedCalculation = {
    id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: record.title.trim() || 'Untitled Land Calculation',
    createdAt: new Date().toISOString(),
    unit: record.unit,
    regionName: record.regionName,
    totalDecimal: record.totalDecimal,
    customTotal: record.customTotal?.trim() ? record.customTotal.trim() : undefined,
    entryCount: record.entries.length,
    entries: record.entries.map((e) => ({
      id: e.id,
      owner: e.owner,
      plotNumber: e.plotNumber ?? '',
      measurement: e.measurement,
    })),
  };
  const updated = [next, ...existing].slice(0, 50);
  saveCalculationHistory(updated);
  return updated;
}

export function deleteCalculationFromHistory(id: string): SavedCalculation[] {
  const updated = loadCalculationHistory().filter((item) => item.id !== id);
  saveCalculationHistory(updated);
  return updated;
}

export function clearCalculationHistory(): SavedCalculation[] {
  saveCalculationHistory([]);
  return [];
}

export function loadRegionConfig(): RegionalUnitConfig {
  if (typeof window === 'undefined') return DEFAULT_REGION_CONFIG;
  try {
    const raw = window.localStorage.getItem(REGION_STORAGE_KEY);
    if (!raw) return DEFAULT_REGION_CONFIG;
    const parsed = JSON.parse(raw);
    const result = RegionalUnitConfigSchema.safeParse(parsed);
    return result.success ? result.data : DEFAULT_REGION_CONFIG;
  } catch {
    return DEFAULT_REGION_CONFIG;
  }
}

export function saveRegionConfig(config: RegionalUnitConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REGION_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors gracefully
  }
}
