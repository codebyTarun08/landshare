import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REGIONAL_PRESETS,
  convertLandUnit,
  convertToAllUnits,
} from './landUnits';

test('standard Indian and metric unit conversions are exact', () => {
  const bihar = REGIONAL_PRESETS.find((r) => r.regionId === 'bihar')!;

  // 1 Acre = 100 Decimal = 43560 sq.ft.
  assert.equal(convertLandUnit('1', 'acre', 'decimal', bihar, 4), '100.0000');
  assert.equal(convertLandUnit('1', 'acre', 'sqft', bihar, 4), '43560.0000');
  assert.equal(convertLandUnit('100', 'decimal', 'acre', bihar, 4), '1.0000');
  assert.equal(convertLandUnit('1', 'decimal', 'sqft', bihar, 4), '435.6000');

  // 1 Hectare = 10,000 sq.m.
  assert.equal(convertLandUnit('1', 'hectare', 'sqm', bihar, 4), '10000.0000');
  assert.equal(convertLandUnit('10000', 'sqm', 'hectare', bihar, 4), '1.0000');
});

test('regional Bigha, Katha, and Biswa conversions respect state-specific factors', () => {
  const bihar = REGIONAL_PRESETS.find((r) => r.regionId === 'bihar')!;
  const wb = REGIONAL_PRESETS.find((r) => r.regionId === 'west_bengal')!;
  const assam = REGIONAL_PRESETS.find((r) => r.regionId === 'assam')!;

  // Bihar: 1 Bigha = 20 Katha = 27,220 sq.ft.
  assert.equal(convertLandUnit('1', 'bigha', 'sqft', bihar, 2), '27220.00');
  assert.equal(convertLandUnit('1', 'bigha', 'katha', bihar, 4), '20.0000');

  // West Bengal: 1 Bigha = 20 Katha = 14,400 sq.ft.
  assert.equal(convertLandUnit('1', 'bigha', 'sqft', wb, 2), '14400.00');
  assert.equal(convertLandUnit('1', 'bigha', 'katha', wb, 4), '20.0000');

  // Assam: 1 Bigha = 5 Katha = 14,400 sq.ft.
  assert.equal(convertLandUnit('1', 'bigha', 'katha', assam, 4), '5.0000');
});

test('custom regional conversion factors compute accurately across all 8 units', () => {
  const custom = {
    regionId: 'custom',
    regionName: 'Custom District',
    notes: 'Custom factors',
    bighaSqFt: '16000',
    kathaSqFt: '800',
    biswaSqFt: '1000',
  };

  assert.equal(convertLandUnit('1', 'bigha', 'katha', custom, 4), '20.0000');
  assert.equal(convertLandUnit('1', 'bigha', 'biswa', custom, 4), '16.0000');

  const all = convertToAllUnits('3.1570', 'decimal', custom, 4);
  assert.equal(all.length, 8);
  const decimalRow = all.find((r) => r.unit.id === 'decimal')!;
  assert.equal(decimalRow.valueDisplay, '3.1570');
});
