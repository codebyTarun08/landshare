import {
  Rational,
  divideRationals,
  formatRationalDecimal,
  multiplyRationals,
  parseNonNegativeDecimalToRational,
  simplifyRational,
} from './fractionMath';

export type LandUnitId =
  | 'decimal'
  | 'sqft'
  | 'sqm'
  | 'acre'
  | 'hectare'
  | 'bigha'
  | 'katha'
  | 'biswa';

export interface LandUnitDefinition {
  id: LandUnitId;
  name: string;
  shortLabel: string;
  isRegional: boolean;
  description: string;
}

export interface RegionalUnitConfig {
  regionId: string;
  regionName: string;
  notes: string;
  /** Exact Square Feet per 1 Bigha (decimal string) */
  bighaSqFt: string;
  /** Exact Square Feet per 1 Katha (decimal string) */
  kathaSqFt: string;
  /** Exact Square Feet per 1 Biswa (decimal string) */
  biswaSqFt: string;
}

export const LAND_UNITS: LandUnitDefinition[] = [
  {
    id: 'decimal',
    name: 'Decimal',
    shortLabel: 'Dec',
    isRegional: false,
    description: 'Standard Indian land unit (1/100 Acre = 435.6 sq.ft.)',
  },
  {
    id: 'sqft',
    name: 'Square Feet',
    shortLabel: 'sq.ft.',
    isRegional: false,
    description: 'Imperial area unit (1 ft × 1 ft)',
  },
  {
    id: 'sqm',
    name: 'Square Meter',
    shortLabel: 'sq.m.',
    isRegional: false,
    description: 'SI metric area unit (1 m × 1 m ≈ 10.7639 sq.ft.)',
  },
  {
    id: 'acre',
    name: 'Acre',
    shortLabel: 'Acre',
    isRegional: false,
    description: 'Standard survey unit (43,560 sq.ft. = 100 Decimal)',
  },
  {
    id: 'hectare',
    name: 'Hectare',
    shortLabel: 'Ha',
    isRegional: false,
    description: 'Metric revenue unit (10,000 sq.m. ≈ 2.4711 Acre)',
  },
  {
    id: 'bigha',
    name: 'Bigha',
    shortLabel: 'Bigha',
    isRegional: true,
    description: 'Traditional unit — exact size varies by state & district',
  },
  {
    id: 'katha',
    name: 'Katha',
    shortLabel: 'Katha',
    isRegional: true,
    description: 'Sub-unit of Bigha — exact size varies by state & region',
  },
  {
    id: 'biswa',
    name: 'Biswa',
    shortLabel: 'Biswa',
    isRegional: true,
    description: 'Sub-unit of Bigha (typically 1/20 Bigha) — varies by state',
  },
];

export const REGIONAL_PRESETS: RegionalUnitConfig[] = [
  {
    regionId: 'bihar',
    regionName: 'Bihar & Jharkhand (Standard Pucca)',
    notes: '1 Bigha = 20 Katha = 27,220 sq.ft. (1 Katha = 1,361 sq.ft. = 3.1244 Decimal).',
    bighaSqFt: '27220',
    kathaSqFt: '1361',
    biswaSqFt: '1361',
  },
  {
    regionId: 'west_bengal',
    regionName: 'West Bengal',
    notes: '1 Bigha = 20 Katha = 14,400 sq.ft. (1 Katha = 720 sq.ft.).',
    bighaSqFt: '14400',
    kathaSqFt: '720',
    biswaSqFt: '720',
  },
  {
    regionId: 'uttar_pradesh',
    regionName: 'Uttar Pradesh (Pucca Bigha)',
    notes: '1 Pucca Bigha = 20 Biswa = 27,225 sq.ft. (5/8 Acre; 1 Biswa = 1,361.25 sq.ft.).',
    bighaSqFt: '27225',
    kathaSqFt: '1361.25',
    biswaSqFt: '1361.25',
  },
  {
    regionId: 'assam',
    regionName: 'Assam',
    notes: '1 Bigha = 5 Katha = 14,400 sq.ft. (1 Katha = 2,880 sq.ft.).',
    bighaSqFt: '14400',
    kathaSqFt: '2880',
    biswaSqFt: '720',
  },
  {
    regionId: 'rajasthan',
    regionName: 'Rajasthan (Pucca Bigha)',
    notes: '1 Pucca Bigha = 20 Biswa = 27,225 sq.ft. (1 Biswa = 1,361.25 sq.ft.).',
    bighaSqFt: '27225',
    kathaSqFt: '1361.25',
    biswaSqFt: '1361.25',
  },
  {
    regionId: 'punjab_haryana',
    regionName: 'Punjab & Haryana',
    notes: '1 Bigha = 20 Biswa = 10,890 sq.ft. (1/4 Acre; 1 Biswa = 544.5 sq.ft.).',
    bighaSqFt: '10890',
    kathaSqFt: '544.5',
    biswaSqFt: '544.5',
  },
  {
    regionId: 'madhya_pradesh',
    regionName: 'Madhya Pradesh',
    notes: '1 Bigha = 20 Biswa = 12,000 sq.ft. (1 Biswa = 600 sq.ft.).',
    bighaSqFt: '12000',
    kathaSqFt: '600',
    biswaSqFt: '600',
  },
  {
    regionId: 'himachal_uttarakhand',
    regionName: 'Himachal Pradesh & Uttarakhand',
    notes: '1 Bigha = 20 Biswa = 8,712 sq.ft. (1/5 Acre; 1 Biswa = 435.6 sq.ft.).',
    bighaSqFt: '8712',
    kathaSqFt: '435.6',
    biswaSqFt: '435.6',
  },
];

export const DEFAULT_REGION_CONFIG: RegionalUnitConfig = REGIONAL_PRESETS[0];

// Exact international definitions in Square Feet:
// 1 ft = 0.3048 m => 1 sq.ft. = 0.09290304 sq.m. => 1 sq.m. = 100000000 / 9290304 sq.ft.
const SQM_IN_SQFT: Rational = simplifyRational(100000000n, 9290304n);
const HECTARE_IN_SQFT: Rational = simplifyRational(100000000n * 10000n, 9290304n);
const ACRE_IN_SQFT: Rational = { numerator: 43560n, denominator: 1n };
const DECIMAL_IN_SQFT: Rational = simplifyRational(4356n, 10n); // 435.6 sq.ft. = 1/100 Acre
const SQFT_IN_SQFT: Rational = { numerator: 1n, denominator: 1n };

export function getUnitDefinition(unitId: LandUnitId): LandUnitDefinition {
  return LAND_UNITS.find((u) => u.id === unitId) ?? LAND_UNITS[0];
}

export function isRegionalUnit(unitId: LandUnitId): boolean {
  return unitId === 'bigha' || unitId === 'katha' || unitId === 'biswa';
}

/**
 * Returns the exact rational number of Square Feet in 1 unit of `unitId`.
 */
export function getUnitSqFtFactor(
  unitId: LandUnitId,
  regionConfig: RegionalUnitConfig
): Rational {
  switch (unitId) {
    case 'sqft':
      return SQFT_IN_SQFT;
    case 'decimal':
      return DECIMAL_IN_SQFT;
    case 'acre':
      return ACRE_IN_SQFT;
    case 'sqm':
      return SQM_IN_SQFT;
    case 'hectare':
      return HECTARE_IN_SQFT;
    case 'bigha': {
      const r = parseNonNegativeDecimalToRational(regionConfig.bighaSqFt, 6);
      if (r.numerator <= 0n) throw new Error('Bigha sq.ft. factor must be > 0');
      return r;
    }
    case 'katha': {
      const r = parseNonNegativeDecimalToRational(regionConfig.kathaSqFt, 6);
      if (r.numerator <= 0n) throw new Error('Katha sq.ft. factor must be > 0');
      return r;
    }
    case 'biswa': {
      const r = parseNonNegativeDecimalToRational(regionConfig.biswaSqFt, 6);
      if (r.numerator <= 0n) throw new Error('Biswa sq.ft. factor must be > 0');
      return r;
    }
  }
}

export interface UnitConversionResult {
  unit: LandUnitDefinition;
  valueDisplay: string;
  exactSqFtPerUnit: string;
}

/**
 * Converts a decimal measurement from one land unit to another using exact BigInt rationals.
 */
export function convertLandUnit(
  valueStr: string,
  fromUnit: LandUnitId,
  toUnit: LandUnitId,
  regionConfig: RegionalUnitConfig,
  outputDecimals = 4
): string {
  const inputRat = parseNonNegativeDecimalToRational(valueStr, 8);
  if (fromUnit === toUnit) {
    return formatRationalDecimal(inputRat.numerator, inputRat.denominator, outputDecimals);
  }
  const fromSqFt = getUnitSqFtFactor(fromUnit, regionConfig);
  const toSqFt = getUnitSqFtFactor(toUnit, regionConfig);
  const inSqFt = multiplyRationals(inputRat, fromSqFt);
  const converted = divideRationals(inSqFt, toSqFt);
  return formatRationalDecimal(converted.numerator, converted.denominator, outputDecimals);
}

/**
 * Converts a single measurement into all 8 supported land measurement units.
 */
export function convertToAllUnits(
  valueStr: string,
  fromUnit: LandUnitId,
  regionConfig: RegionalUnitConfig,
  outputDecimals = 4
): UnitConversionResult[] {
  return LAND_UNITS.map((unit) => {
    const sqFtFactor = getUnitSqFtFactor(unit.id, regionConfig);
    return {
      unit,
      valueDisplay: convertLandUnit(valueStr, fromUnit, unit.id, regionConfig, outputDecimals),
      exactSqFtPerUnit: formatRationalDecimal(
        sqFtFactor.numerator,
        sqFtFactor.denominator,
        2,
        true
      ),
    };
  });
}
