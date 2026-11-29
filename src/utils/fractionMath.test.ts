import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_LAND_ENTRIES,
  calculateEqualDivision,
  calculateLandShares,
  calculateRemainingLand,
  compareLandPlots,
  decimalStringToRational,
  gcdBigInt,
  scaleEntriesToTargetTotal,
  validateMeasurementString,
} from './fractionMath';

test('gcdBigInt computes exact GCD for positive and negative values', () => {
  assert.equal(gcdBigInt(2825n, 31570n), 5n);
  assert.equal(gcdBigInt(2590n, 6314n), 14n);
  assert.equal(gcdBigInt(-48n, 18n), 6n);
  assert.equal(gcdBigInt(0n, 7n), 7n);
});

test('validateMeasurementString enforces positive decimals up to 6 places and preserves trailing zeros', () => {
  assert.deepEqual(validateMeasurementString('0.2430'), {
    valid: true,
    normalized: '0.2430',
  });
  assert.deepEqual(validateMeasurementString('0.000001'), {
    valid: true,
    normalized: '0.000001',
  });
  assert.deepEqual(validateMeasurementString('.2500'), {
    valid: true,
    normalized: '0.2500',
  });
  assert.equal(validateMeasurementString('0').valid, false);
  assert.equal(validateMeasurementString('0.0000').valid, false);
  assert.equal(validateMeasurementString('-1.25').valid, false);
  assert.equal(validateMeasurementString('0.1234567').valid, false);
  assert.equal(validateMeasurementString('').valid, false);
  assert.equal(validateMeasurementString('abc').valid, false);
});

test('decimalStringToRational converts decimals to exact simplified fractions without floating-point drift', () => {
  const f1 = decimalStringToRational('0.2825');
  assert.equal(f1.numerator, 113n);
  assert.equal(f1.denominator, 400n);

  const f2 = decimalStringToRational('0.1');
  assert.equal(f2.numerator, 1n);
  assert.equal(f2.denominator, 10n);
});

test('calculateLandShares computes exact totals, simplified fractions, common fractions, and percentages for the preloaded 6-row sample', () => {
  const result = calculateLandShares(SAMPLE_LAND_ENTRIES);

  assert.equal(result.totalDecimal, '3.1570');
  assert.equal(result.validCount, 6);
  assert.equal(result.commonDenominator, 6314n);
  assert.equal(result.exactSumIsOne, true);
  assert.equal(result.rationalSumText, '1/1');

  // Verify trailing zeros preserved on individual measurements
  assert.equal(result.rows[0].measurementDisplay, '0.2825');
  assert.equal(result.rows[2].measurementDisplay, '0.2430');
  assert.equal(result.rows[3].measurementDisplay, '1.2950');
  assert.equal(result.rows[4].measurementDisplay, '0.9720');
  assert.equal(result.rows[5].measurementDisplay, '0.2430');

  // Verify exact common-denominator fractions
  assert.deepEqual(
    result.rows.map((r) => r.commonFractionText),
    ['565/6314', '243/6314', '486/6314', '2590/6314', '1944/6314', '486/6314']
  );

  // Verify strictly simplified fractions (gcd(num, den) === 1)
  assert.deepEqual(
    result.rows.map((r) => r.simplifiedFractionText),
    ['565/6314', '243/6314', '243/3157', '185/451', '972/3157', '243/3157']
  );

  // Verify exact percentages (BigInt half-up rounding to 4 decimal places)
  assert.deepEqual(
    result.rows.map((r) => r.percentageDisplay),
    ['8.9484%', '3.8486%', '7.6972%', '41.0200%', '30.7887%', '7.6972%']
  );
});

test('calculateLandShares avoids classic IEEE-754 floating-point errors (0.1 + 0.2 = 0.3)', () => {
  const result = calculateLandShares([
    { id: 'a', owner: 'A', measurement: '0.1' },
    { id: 'b', owner: 'B', measurement: '0.2' },
  ]);
  assert.equal(result.totalDecimal, '0.3');
  assert.equal(result.rows[0].simplifiedFractionText, '1/3');
  assert.equal(result.rows[1].simplifiedFractionText, '2/3');
  assert.equal(result.rows[0].percentageDisplay, '33.3333%');
  assert.equal(result.rows[1].percentageDisplay, '66.6667%');
  assert.equal(result.exactSumIsOne, true);
});

test('calculateLandShares handles 6-decimal precision and mixed precisions accurately', () => {
  const result = calculateLandShares([
    { id: '1', owner: 'A', measurement: '0.000001' },
    { id: '2', owner: 'B', measurement: '0.000003' },
  ]);
  assert.equal(result.totalDecimal, '0.000004');
  assert.equal(result.rows[0].simplifiedFractionText, '1/4');
  assert.equal(result.rows[1].simplifiedFractionText, '3/4');
  assert.equal(result.exactSumIsOne, true);
});

test('calculateLandShares handles empty and invalid rows safely without division by zero', () => {
  const emptyRes = calculateLandShares([]);
  assert.equal(emptyRes.validCount, 0);
  assert.equal(emptyRes.totalDecimal, '0.0000');
  assert.equal(emptyRes.exactSumIsOne, false);

  const mixedRes = calculateLandShares([
    { id: '1', owner: 'Valid', measurement: '1.5000' },
    { id: '2', owner: 'Zero', measurement: '0' },
    { id: '3', owner: 'Neg', measurement: '-0.5' },
  ]);
  assert.equal(mixedRes.validCount, 1);
  assert.equal(mixedRes.totalDecimal, '1.5000');
  assert.equal(mixedRes.rows[0].simplifiedFractionText, '1/1');
  assert.equal(mixedRes.rows[0].percentageDisplay, '100.0000%');
  assert.ok(mixedRes.invalidRowIds['2']);
  assert.ok(mixedRes.invalidRowIds['3']);
});

test('calculateEqualDivision divides total land accurately among N owners', () => {
  const res = calculateEqualDivision('3.1570', 4, 4);
  assert.equal(res.valid, true);
  assert.equal(res.perOwnerExactFraction, '1/4');
  assert.equal(res.perOwnerPercentage, '25.0000%');
  assert.equal(res.perOwnerDecimal, '0.7893'); // 3.1570 / 4 = 0.78925 -> half-up 0.7893

  const exactRes = calculateEqualDivision('10.0000', 4, 4);
  assert.equal(exactRes.perOwnerDecimal, '2.5000');
  assert.equal(exactRes.roundingDifference, '0.0000');

  const badRes = calculateEqualDivision('10', 0);
  assert.equal(badRes.valid, false);
});

test('calculateRemainingLand tracks remaining land and over-allocation accurately', () => {
  const under = calculateRemainingLand('5.0000', [
    { id: 'a', owner: 'Owner A', allocated: '1.2500' },
    { id: 'b', owner: 'Owner B', allocated: '2.5000' },
  ]);
  assert.equal(under.valid, true);
  assert.equal(under.distributedTotalDisplay, '3.7500');
  assert.equal(under.remainingDisplay, '1.2500');
  assert.equal(under.remainingFraction, '1/4');
  assert.equal(under.remainingPercentage, '25.0000%');
  assert.equal(under.isOverAllocated, false);

  const over = calculateRemainingLand('2.0000', [
    { id: 'a', owner: 'Owner A', allocated: '1.5000' },
    { id: 'b', owner: 'Owner B', allocated: '1.0000' },
  ]);
  assert.equal(over.isOverAllocated, true);
  assert.equal(over.remainingDisplay, '-0.5000');
});

test('compareLandPlots calculates relative percentage, ratio fraction, and difference', () => {
  const cmp = compareLandPlots(
    [
      { id: 'p1', label: 'Plot A', measurement: '0.5000' },
      { id: 'p2', label: 'Plot B', measurement: '0.2500' },
      { id: 'p3', label: 'Plot C', measurement: '0.7500' },
    ],
    'p1'
  );
  assert.equal(cmp.valid, true);
  assert.equal(cmp.combinedTotalDisplay, '1.5000');
  assert.equal(cmp.pairs[0].targetLabel, 'Plot B');
  assert.equal(cmp.pairs[0].ratioFraction, '1/2');
  assert.equal(cmp.pairs[0].percentageOfBase, '50.0000%');
  assert.equal(cmp.pairs[0].differenceDisplay, '-0.2500');

  assert.equal(cmp.pairs[1].targetLabel, 'Plot C');
  assert.equal(cmp.pairs[1].ratioFraction, '3/2');
  assert.equal(cmp.pairs[1].percentageOfBase, '150.0000%');
  assert.equal(cmp.pairs[1].differenceDisplay, '+0.2500');
});

test('calculateLandShares with custom total calculates exact shares against custom basis and tracks remaining land', () => {
  const res = calculateLandShares(SAMPLE_LAND_ENTRIES, '4.0000');

  assert.equal(res.isCustomTotal, true);
  assert.equal(res.totalDecimal, '4.0000');
  assert.equal(res.entriesSumDecimal, '3.1570');
  assert.equal(res.remainingDecimal, '0.8430');
  assert.equal(res.isOverAllocated, false);
  // Owner 1: 0.2825 / 4.0000 = 2825 / 40000 = 113 / 1600 = 7.0625%
  assert.equal(res.rows[0].simplifiedFractionText, '113/1600');
  assert.equal(res.rows[0].percentageDisplay, '7.0625%');
  // Remaining: 0.8430 / 4.0000 = 843 / 4000 = 21.0750%
  assert.equal(res.remainingSimplifiedText, '843/4000');
  assert.equal(res.remainingPercentageDisplay, '21.0750%');
  assert.equal(res.allocatedPercentageDisplay, '78.9250%');
});

test('calculateLandShares with custom total smaller than entries flags over-allocation safely', () => {
  const res = calculateLandShares(SAMPLE_LAND_ENTRIES, '2.5000');
  assert.equal(res.isCustomTotal, true);
  assert.equal(res.isOverAllocated, true);
  assert.equal(res.remainingDecimal, '-0.6570');
  assert.equal(res.allocatedPercentageDisplay, '126.2800%');
});

test('calculateLandShares handles invalid custom total without crashing', () => {
  const res = calculateLandShares(SAMPLE_LAND_ENTRIES, '0');
  assert.equal(res.isCustomTotal, false);
  assert.ok(res.customTotalError);
  assert.equal(res.totalDecimal, '3.1570');
});

test('scaleEntriesToTargetTotal rescales all valid measurements proportionally to exact target total', () => {
  const scaled = scaleEntriesToTargetTotal(SAMPLE_LAND_ENTRIES, '6.3140');
  const recalculated = calculateLandShares(scaled);
  assert.equal(recalculated.totalDecimal, '6.3140');
  assert.equal(scaled[0].measurement, '0.5650');
  assert.equal(scaled[1].measurement, '0.2430');
  assert.equal(scaled[3].measurement, '2.5900');
});
