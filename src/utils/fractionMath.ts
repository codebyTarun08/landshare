/**
 * Exact BigInt-based decimal & rational fraction math for LandShare Calculator.
 * Avoids IEEE-754 floating-point drift on all additions, subtractions,
 * fraction simplifications, and percentage calculations.
 */

export interface Rational {
  numerator: bigint;
  denominator: bigint;
}

export interface ScaledDecimal {
  scaled: bigint;
  scale: number;
  normalized: string;
}

export interface LandEntryInput {
  id: string;
  owner: string;
  plotNumber?: string;
  measurement: string;
}

export interface LandShareRow {
  id: string;
  index: number;
  owner: string;
  plotNumber: string;
  /** Original measurement string preserving trailing zeros */
  measurementDisplay: string;
  /** Exact scaled BigInt value at the calculation's unified precision */
  scaledValue: bigint;
  /** Strictly simplified mathematical fraction (gcd = 1) */
  simplifiedFraction: Rational;
  simplifiedFractionText: string;
  /** Minimal common-denominator fraction shared across all rows */
  commonFraction: Rational;
  commonFractionText: string;
  /** Exact decimal ratio (measurement / total) rounded to 6 places for display */
  decimalShare: string;
  /** Percentage string rounded to 4 decimal places via BigInt half-up rounding */
  percentageDisplay: string;
  /** Numeric percentage for chart libraries */
  percentageNumber: number;
}

export interface LandShareCalculationResult {
  rows: LandShareRow[];
  invalidRowIds: Record<string, string>;
  totalDecimal: string;
  totalScaled: bigint;
  maxPrecision: number;
  commonDenominator: bigint;
  rationalSum: Rational;
  rationalSumText: string;
  exactSumIsOne: boolean;
  displayedPercentageSum: string;
  validCount: number;
}

export interface EqualDivisionResult {
  valid: boolean;
  error?: string;
  totalDisplay: string;
  ownerCount: number;
  perOwnerDecimal: string;
  perOwnerExactFraction: string;
  perOwnerPercentage: string;
  reconstructedTotal: string;
  roundingDifference: string;
}

export interface AllocationEntryInput {
  id: string;
  owner: string;
  plotNumber?: string;
  allocated: string;
}

export interface AllocationRowResult {
  id: string;
  owner: string;
  plotNumber: string;
  allocatedDisplay: string;
  fractionOfTotal: string;
  percentageOfTotal: string;
  percentageNumber: number;
}

export interface RemainingLandResult {
  valid: boolean;
  error?: string;
  targetTotalDisplay: string;
  distributedTotalDisplay: string;
  remainingDisplay: string;
  isOverAllocated: boolean;
  isExactMatch: boolean;
  distributedFraction: string;
  distributedPercentage: string;
  remainingFraction: string;
  remainingPercentage: string;
  remainingPercentageNumber: number;
  rows: AllocationRowResult[];
  invalidRowIds: Record<string, string>;
}

export interface PlotComparisonInput {
  id: string;
  label: string;
  measurement: string;
}

export interface PlotComparisonPair {
  baseLabel: string;
  targetLabel: string;
  baseMeasurement: string;
  targetMeasurement: string;
  /** target / base as simplified fraction */
  ratioFraction: string;
  /** target / base as readable ratio e.g. "0.4301 : 1" */
  ratioDecimal: string;
  /** (target / base) * 100 */
  percentageOfBase: string;
  /** target - base */
  differenceDisplay: string;
  /** Whether target is larger, smaller, or equal to base */
  comparisonRelation: 'larger' | 'smaller' | 'equal';
}

export interface PlotComparisonResult {
  valid: boolean;
  error?: string;
  basePlotId: string;
  combinedTotalDisplay: string;
  plots: Array<{
    id: string;
    label: string;
    measurementDisplay: string;
    shareOfCombinedFraction: string;
    shareOfCombinedPercentage: string;
    percentageNumber: number;
    relativeToBasePercent: string;
    relativeToBaseFraction: string;
    differenceFromBase: string;
  }>;
  pairs: PlotComparisonPair[];
}

export const SAMPLE_LAND_ENTRIES: LandEntryInput[] = [
  { id: 'sample-1', owner: 'Owner 1', plotNumber: 'P-101', measurement: '0.2825' },
  { id: 'sample-2', owner: 'Owner 2', plotNumber: 'P-102', measurement: '0.1215' },
  { id: 'sample-3', owner: 'Owner 3', plotNumber: 'P-103', measurement: '0.2430' },
  { id: 'sample-4', owner: 'Owner 4', plotNumber: 'P-104', measurement: '1.2950' },
  { id: 'sample-5', owner: 'Owner 5', plotNumber: 'P-105', measurement: '0.9720' },
  { id: 'sample-6', owner: 'Owner 6', plotNumber: 'P-106', measurement: '0.2430' },
];

const POSITIVE_DECIMAL_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)$/;

export function absBigInt(n: bigint): bigint {
  return n < 0n ? -n : n;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function lcmBigInt(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return absBigInt((a / gcdBigInt(a, b)) * b);
}

export function simplifyRational(numerator: bigint, denominator: bigint): Rational {
  if (denominator === 0n) {
    throw new Error('Division by zero in rational simplification');
  }
  if (numerator === 0n) {
    return { numerator: 0n, denominator: 1n };
  }
  const sign = denominator < 0n ? -1n : 1n;
  const num = numerator * sign;
  const den = denominator * sign;
  const divisor = gcdBigInt(num, den);
  return {
    numerator: num / divisor,
    denominator: den / divisor,
  };
}

export function addRationals(a: Rational, b: Rational): Rational {
  return simplifyRational(
    a.numerator * b.denominator + b.numerator * a.denominator,
    a.denominator * b.denominator
  );
}

export function subtractRationals(a: Rational, b: Rational): Rational {
  return simplifyRational(
    a.numerator * b.denominator - b.numerator * a.denominator,
    a.denominator * b.denominator
  );
}

export function multiplyRationals(a: Rational, b: Rational): Rational {
  return simplifyRational(a.numerator * b.numerator, a.denominator * b.denominator);
}

export function divideRationals(a: Rational, b: Rational): Rational {
  if (b.numerator === 0n) {
    throw new Error('Division by zero');
  }
  return simplifyRational(a.numerator * b.denominator, a.denominator * b.numerator);
}

export function pow10BigInt(exp: number): bigint {
  return 10n ** BigInt(exp);
}

/**
 * Validates a land measurement string.
 * Enforces strictly positive decimal values up to `maxDecimals` (default 6).
 */
export function validateMeasurementString(
  raw: string,
  maxDecimals = 6
): { valid: boolean; error?: string; normalized?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter a measurement' };
  }
  if (trimmed.startsWith('-')) {
    return { valid: false, error: 'Must be positive (> 0)' };
  }
  if (!POSITIVE_DECIMAL_PATTERN.test(trimmed)) {
    return { valid: false, error: 'Enter a valid decimal number' };
  }

  const normalized = trimmed.startsWith('.') ? `0${trimmed}` : trimmed;
  const parts = normalized.split('.');
  const fracPart = parts[1] ?? '';

  if (fracPart.length > maxDecimals) {
    return { valid: false, error: `Maximum ${maxDecimals} decimal places` };
  }

  // Strip leading zeros on integer part while preserving single zero and ALL trailing decimal zeros
  const intPartClean = parts[0].replace(/^0+(?=\d)/, '') || '0';
  const displayNormalized = parts.length === 2 ? `${intPartClean}.${fracPart}` : intPartClean;

  const digitsOnly = `${intPartClean}${fracPart}`;
  if (BigInt(digitsOnly) <= 0n) {
    return { valid: false, error: 'Must be greater than zero' };
  }

  return { valid: true, normalized: displayNormalized };
}

/**
 * Converts a validated decimal string into an exact scaled BigInt, preserving trailing zeros.
 */
export function parseDecimalToScaled(raw: string, maxDecimals = 6): ScaledDecimal {
  const validation = validateMeasurementString(raw, maxDecimals);
  if (!validation.valid || !validation.normalized) {
    throw new Error(validation.error ?? 'Invalid decimal measurement');
  }

  const normalized = validation.normalized;
  const parts = normalized.split('.');
  const intPart = parts[0];
  const fracPart = parts[1] ?? '';
  const scale = fracPart.length;
  const scaled = BigInt(`${intPart}${fracPart}`);

  return { scaled, scale, normalized };
}

/**
 * Parses a non-negative decimal string (allows 0) for general arithmetic such as unit conversion.
 */
export function parseNonNegativeDecimalToRational(raw: string, maxDecimals = 10): Rational {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('-') || !POSITIVE_DECIMAL_PATTERN.test(trimmed)) {
    throw new Error('Enter a valid non-negative decimal number');
  }
  const normalized = trimmed.startsWith('.') ? `0${trimmed}` : trimmed;
  const [intPartRaw, fracPart = ''] = normalized.split('.');
  if (fracPart.length > maxDecimals) {
    throw new Error(`Maximum ${maxDecimals} decimal places supported`);
  }
  const intPart = intPartRaw.replace(/^0+(?=\d)/, '') || '0';
  const num = BigInt(`${intPart}${fracPart}`);
  const den = pow10BigInt(fracPart.length);
  return simplifyRational(num, den);
}

/**
 * Converts a decimal string into an exact simplified Rational fraction.
 */
export function decimalStringToRational(raw: string, maxDecimals = 6): Rational {
  const { scaled, scale } = parseDecimalToScaled(raw, maxDecimals);
  return simplifyRational(scaled, pow10BigInt(scale));
}

/**
 * Formats a scaled BigInt back into a decimal string with exact trailing-zero precision.
 */
export function formatScaledDecimal(scaled: bigint, scale: number): string {
  const negative = scaled < 0n;
  const absVal = absBigInt(scaled);
  if (scale <= 0) {
    return `${negative ? '-' : ''}${absVal.toString()}`;
  }
  const raw = absVal.toString().padStart(scale + 1, '0');
  const intPart = raw.slice(0, raw.length - scale);
  const fracPart = raw.slice(raw.length - scale);
  return `${negative ? '-' : ''}${intPart}.${fracPart}`;
}

/**
 * Formats a Rational (numerator / denominator) to an exact half-up rounded decimal string
 * using pure BigInt arithmetic.
 */
export function formatRationalDecimal(
  numerator: bigint,
  denominator: bigint,
  decimals = 4,
  trimTrailingZeros = false
): string {
  if (denominator === 0n) {
    throw new Error('Division by zero');
  }
  const negative = (numerator < 0n) !== (denominator < 0n);
  const absNum = absBigInt(numerator);
  const absDen = absBigInt(denominator);

  const factor = pow10BigInt(decimals);
  const scaledNum = absNum * factor;
  const quotient = scaledNum / absDen;
  const remainder = scaledNum % absDen;
  const rounded = remainder * 2n >= absDen ? quotient + 1n : quotient;

  let formatted = formatScaledDecimal(rounded, decimals);
  if (trimTrailingZeros && decimals > 0) {
    formatted = formatted.replace(/\.?0+$/, '');
    if (formatted === '') formatted = '0';
  }
  if (negative && rounded !== 0n) {
    return `-${formatted}`;
  }
  return formatted;
}

/**
 * Formats (numerator / denominator) * 100 with exact BigInt half-up rounding.
 */
export function formatRationalPercentage(
  numerator: bigint,
  denominator: bigint,
  decimals = 4
): string {
  return `${formatRationalDecimal(numerator * 100n, denominator, decimals)}%`;
}

/**
 * Main calculation engine: computes exact total, strictly simplified fractions,
 * minimal common-denominator fractions, and exact percentages for all land measurements.
 */
export function calculateLandShares(entries: LandEntryInput[]): LandShareCalculationResult {
  const invalidRowIds: Record<string, string> = {};
  const parsedValid: Array<{
    entry: LandEntryInput;
    index: number;
    parsed: ScaledDecimal;
  }> = [];

  entries.forEach((entry, idx) => {
    const check = validateMeasurementString(entry.measurement, 6);
    if (!check.valid) {
      invalidRowIds[entry.id] = check.error ?? 'Invalid measurement';
    } else {
      parsedValid.push({
        entry,
        index: idx + 1,
        parsed: parseDecimalToScaled(entry.measurement, 6),
      });
    }
  });

  if (parsedValid.length === 0) {
    return {
      rows: [],
      invalidRowIds,
      totalDecimal: '0.0000',
      totalScaled: 0n,
      maxPrecision: 4,
      commonDenominator: 1n,
      rationalSum: { numerator: 0n, denominator: 1n },
      rationalSumText: '0/1',
      exactSumIsOne: false,
      displayedPercentageSum: '0.0000%',
      validCount: 0,
    };
  }

  const maxPrecision = parsedValid.reduce(
    (max, item) => Math.max(max, item.parsed.scale),
    0
  );

  // Align every valid measurement to unified maxPrecision via exact BigInt scaling
  const aligned = parsedValid.map((item) => {
    const scaleDiff = maxPrecision - item.parsed.scale;
    const alignedValue = item.parsed.scaled * pow10BigInt(scaleDiff);
    return {
      ...item,
      alignedValue,
    };
  });

  const totalScaled = aligned.reduce((sum, item) => sum + item.alignedValue, 0n);
  const totalDecimal = formatScaledDecimal(totalScaled, maxPrecision);

  // Minimal common denominator across all entries & total
  let globalGcd = totalScaled;
  for (const item of aligned) {
    globalGcd = gcdBigInt(globalGcd, item.alignedValue);
  }
  const commonDenominator = totalScaled / globalGcd;

  let rationalSum: Rational = { numerator: 0n, denominator: 1n };
  let displayedPctScaledSum = 0n;

  const rows: LandShareRow[] = aligned.map((item) => {
    const simplified = simplifyRational(item.alignedValue, totalScaled);
    const commonNumerator = item.alignedValue / globalGcd;
    const commonFraction: Rational = {
      numerator: commonNumerator,
      denominator: commonDenominator,
    };

    rationalSum = addRationals(rationalSum, simplified);

    const pctRaw = formatRationalDecimal(item.alignedValue * 100n, totalScaled, 4);
    const pctScaled = parseDecimalToScaled(pctRaw, 4).scaled;
    displayedPctScaledSum += pctScaled;

    const ownerName = item.entry.owner.trim() || `Owner ${item.index}`;
    const plotNum = (item.entry.plotNumber ?? '').trim();

    return {
      id: item.entry.id,
      index: item.index,
      owner: ownerName,
      plotNumber: plotNum,
      measurementDisplay: item.parsed.normalized,
      scaledValue: item.alignedValue,
      simplifiedFraction: simplified,
      simplifiedFractionText: `${simplified.numerator.toString()}/${simplified.denominator.toString()}`,
      commonFraction,
      commonFractionText: `${commonFraction.numerator.toString()}/${commonFraction.denominator.toString()}`,
      decimalShare: formatRationalDecimal(item.alignedValue, totalScaled, 6),
      percentageDisplay: `${pctRaw}%`,
      percentageNumber: Number(pctRaw),
    };
  });

  const exactSumIsOne =
    rationalSum.numerator === 1n && rationalSum.denominator === 1n;

  return {
    rows,
    invalidRowIds,
    totalDecimal,
    totalScaled,
    maxPrecision,
    commonDenominator,
    rationalSum,
    rationalSumText: `${rationalSum.numerator.toString()}/${rationalSum.denominator.toString()}`,
    exactSumIsOne,
    displayedPercentageSum: `${formatScaledDecimal(displayedPctScaledSum, 4)}%`,
    validCount: rows.length,
  };
}

/**
 * Divides a total land area equally among N owners using exact rational math.
 */
export function calculateEqualDivision(
  totalStr: string,
  ownerCount: number,
  outputDecimals = 4
): EqualDivisionResult {
  const check = validateMeasurementString(totalStr, 6);
  if (!check.valid || !check.normalized) {
    return {
      valid: false,
      error: check.error ?? 'Enter a valid total land area',
      totalDisplay: totalStr,
      ownerCount,
      perOwnerDecimal: '0',
      perOwnerExactFraction: '0/1',
      perOwnerPercentage: '0%',
      reconstructedTotal: '0',
      roundingDifference: '0',
    };
  }
  if (!Number.isInteger(ownerCount) || ownerCount < 1 || ownerCount > 1000) {
    return {
      valid: false,
      error: 'Number of owners must be a whole number between 1 and 1,000',
      totalDisplay: check.normalized,
      ownerCount,
      perOwnerDecimal: '0',
      perOwnerExactFraction: '0/1',
      perOwnerPercentage: '0%',
      reconstructedTotal: '0',
      roundingDifference: '0',
    };
  }

  const parsed = parseDecimalToScaled(check.normalized, 6);
  const precision = Math.max(parsed.scale, outputDecimals);
  const totalRat = simplifyRational(parsed.scaled, pow10BigInt(parsed.scale));
  const countBig = BigInt(ownerCount);
  const perOwnerRat = divideRationals(totalRat, { numerator: countBig, denominator: 1n });

  const perOwnerDecimal = formatRationalDecimal(
    perOwnerRat.numerator,
    perOwnerRat.denominator,
    precision
  );

  // Reconstructed sum of rounded per-owner shares vs exact total
  const perOwnerRoundedRat = parseNonNegativeDecimalToRational(perOwnerDecimal, precision);
  const reconstructedRat = multiplyRationals(perOwnerRoundedRat, {
    numerator: countBig,
    denominator: 1n,
  });
  const diffRat = subtractRationals(totalRat, reconstructedRat);

  return {
    valid: true,
    totalDisplay: check.normalized,
    ownerCount,
    perOwnerDecimal,
    perOwnerExactFraction: `1/${ownerCount}`,
    perOwnerPercentage: formatRationalPercentage(1n, countBig, 4),
    reconstructedTotal: formatRationalDecimal(
      reconstructedRat.numerator,
      reconstructedRat.denominator,
      precision
    ),
    roundingDifference: formatRationalDecimal(
      diffRat.numerator,
      diffRat.denominator,
      precision
    ),
  };
}

/**
 * Tracks unequal land allocations against a target total and calculates exact remaining land.
 */
export function calculateRemainingLand(
  targetTotalStr: string,
  allocations: AllocationEntryInput[]
): RemainingLandResult {
  const targetCheck = validateMeasurementString(targetTotalStr, 6);
  if (!targetCheck.valid || !targetCheck.normalized) {
    return {
      valid: false,
      error: targetCheck.error ?? 'Enter a valid target total land area',
      targetTotalDisplay: targetTotalStr,
      distributedTotalDisplay: '0.0000',
      remainingDisplay: '0.0000',
      isOverAllocated: false,
      isExactMatch: false,
      distributedFraction: '0/1',
      distributedPercentage: '0.0000%',
      remainingFraction: '0/1',
      remainingPercentage: '0.0000%',
      remainingPercentageNumber: 0,
      rows: [],
      invalidRowIds: {},
    };
  }

  const targetParsed = parseDecimalToScaled(targetCheck.normalized, 6);
  const invalidRowIds: Record<string, string> = {};
  const validAllocs: Array<{
    entry: AllocationEntryInput;
    index: number;
    parsed: ScaledDecimal;
  }> = [];

  allocations.forEach((entry, idx) => {
    const check = validateMeasurementString(entry.allocated, 6);
    if (!check.valid) {
      invalidRowIds[entry.id] = check.error ?? 'Invalid allocation';
    } else {
      validAllocs.push({
        entry,
        index: idx + 1,
        parsed: parseDecimalToScaled(entry.allocated, 6),
      });
    }
  });

  const maxPrecision = Math.max(
    targetParsed.scale,
    ...validAllocs.map((a) => a.parsed.scale)
  );

  const targetScaled =
    targetParsed.scaled * pow10BigInt(maxPrecision - targetParsed.scale);

  let distributedScaled = 0n;
  const rows: AllocationRowResult[] = validAllocs.map((item) => {
    const scaledVal =
      item.parsed.scaled * pow10BigInt(maxPrecision - item.parsed.scale);
    distributedScaled += scaledVal;
    const frac = simplifyRational(scaledVal, targetScaled);
    const pctStr = formatRationalDecimal(scaledVal * 100n, targetScaled, 4);

    return {
      id: item.entry.id,
      owner: item.entry.owner.trim() || `Owner ${item.index}`,
      plotNumber: (item.entry.plotNumber ?? '').trim(),
      allocatedDisplay: item.parsed.normalized,
      fractionOfTotal: `${frac.numerator.toString()}/${frac.denominator.toString()}`,
      percentageOfTotal: `${pctStr}%`,
      percentageNumber: Number(pctStr),
    };
  });

  const remainingScaled = targetScaled - distributedScaled;
  const isOverAllocated = remainingScaled < 0n;
  const isExactMatch = remainingScaled === 0n;

  const distFrac = simplifyRational(distributedScaled, targetScaled);
  const remFrac = simplifyRational(remainingScaled, targetScaled);
  const remPctRaw = formatRationalDecimal(remainingScaled * 100n, targetScaled, 4);

  return {
    valid: true,
    targetTotalDisplay: formatScaledDecimal(targetScaled, maxPrecision),
    distributedTotalDisplay: formatScaledDecimal(distributedScaled, maxPrecision),
    remainingDisplay: formatScaledDecimal(remainingScaled, maxPrecision),
    isOverAllocated,
    isExactMatch,
    distributedFraction: `${distFrac.numerator.toString()}/${distFrac.denominator.toString()}`,
    distributedPercentage: formatRationalPercentage(distributedScaled, targetScaled, 4),
    remainingFraction: `${remFrac.numerator.toString()}/${remFrac.denominator.toString()}`,
    remainingPercentage: `${remPctRaw}%`,
    remainingPercentageNumber: Number(remPctRaw),
    rows,
    invalidRowIds,
  };
}

/**
 * Compares two or more land measurements against a chosen reference plot and combined total.
 */
export function compareLandPlots(
  plots: PlotComparisonInput[],
  basePlotId?: string
): PlotComparisonResult {
  const validPlots: Array<{ id: string; label: string; parsed: ScaledDecimal }> = [];
  for (let i = 0; i < plots.length; i++) {
    const p = plots[i];
    const check = validateMeasurementString(p.measurement, 6);
    if (check.valid) {
      validPlots.push({
        id: p.id,
        label: p.label.trim() || `Plot ${i + 1}`,
        parsed: parseDecimalToScaled(p.measurement, 6),
      });
    }
  }

  if (validPlots.length < 2) {
    return {
      valid: false,
      error: 'Enter at least two valid positive land measurements to compare',
      basePlotId: basePlotId ?? '',
      combinedTotalDisplay: '0.0000',
      plots: [],
      pairs: [],
    };
  }

  const maxPrecision = validPlots.reduce(
    (max, p) => Math.max(max, p.parsed.scale),
    0
  );

  const aligned = validPlots.map((p) => ({
    ...p,
    scaled: p.parsed.scaled * pow10BigInt(maxPrecision - p.parsed.scale),
  }));

  const combinedTotal = aligned.reduce((acc, p) => acc + p.scaled, 0n);
  const basePlot = aligned.find((p) => p.id === basePlotId) ?? aligned[0];

  const plotResults = aligned.map((p) => {
    const shareFrac = simplifyRational(p.scaled, combinedTotal);
    const sharePctRaw = formatRationalDecimal(p.scaled * 100n, combinedTotal, 4);
    const relFrac = simplifyRational(p.scaled, basePlot.scaled);
    const relPct = formatRationalPercentage(p.scaled, basePlot.scaled, 4);
    const diffScaled = p.scaled - basePlot.scaled;
    const diffStr =
      diffScaled > 0n
        ? `+${formatScaledDecimal(diffScaled, maxPrecision)}`
        : formatScaledDecimal(diffScaled, maxPrecision);

    return {
      id: p.id,
      label: p.label,
      measurementDisplay: p.parsed.normalized,
      shareOfCombinedFraction: `${shareFrac.numerator.toString()}/${shareFrac.denominator.toString()}`,
      shareOfCombinedPercentage: `${sharePctRaw}%`,
      percentageNumber: Number(sharePctRaw),
      relativeToBasePercent: relPct,
      relativeToBaseFraction: `${relFrac.numerator.toString()}/${relFrac.denominator.toString()}`,
      differenceFromBase: diffStr,
    };
  });

  const pairs: PlotComparisonPair[] = aligned
    .filter((p) => p.id !== basePlot.id)
    .map((target) => {
      const ratioFrac = simplifyRational(target.scaled, basePlot.scaled);
      const diffScaled = target.scaled - basePlot.scaled;
      const comparisonRelation: 'larger' | 'smaller' | 'equal' =
        diffScaled > 0n ? 'larger' : diffScaled < 0n ? 'smaller' : 'equal';
      return {
        baseLabel: basePlot.label,
        targetLabel: target.label,
        baseMeasurement: basePlot.parsed.normalized,
        targetMeasurement: target.parsed.normalized,
        ratioFraction: `${ratioFrac.numerator.toString()}/${ratioFrac.denominator.toString()}`,
        ratioDecimal: `${formatRationalDecimal(target.scaled, basePlot.scaled, 4)} : 1`,
        percentageOfBase: formatRationalPercentage(target.scaled, basePlot.scaled, 4),
        differenceDisplay:
          diffScaled > 0n
            ? `+${formatScaledDecimal(diffScaled, maxPrecision)}`
            : formatScaledDecimal(diffScaled, maxPrecision),
        comparisonRelation,
      };
    });

  return {
    valid: true,
    basePlotId: basePlot.id,
    combinedTotalDisplay: formatScaledDecimal(combinedTotal, maxPrecision),
    plots: plotResults,
    pairs,
  };
}
