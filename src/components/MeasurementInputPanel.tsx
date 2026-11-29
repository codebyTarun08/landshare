import { zodResolver } from '@hookform/resolvers/zod';
import { BookmarkCheck, BookmarkPlus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { LandEntryInput, validateMeasurementString } from '@/src/utils/fractionMath';
import {
  LAND_UNITS,
  LandUnitId,
  RegionalUnitConfig,
  isRegionalUnit,
} from '@/src/utils/landUnits';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select } from './ui/select';

const measurementRowSchema = z.object({
  id: z.string(),
  owner: z.string().max(80, 'Maximum 80 characters'),
  plotNumber: z.string().max(32, 'Maximum 32 characters').optional(),
  measurement: z.string().superRefine((val, ctx) => {
    const check = validateMeasurementString(val, 6);
    if (!check.valid) {
      ctx.addIssue({
        code: 'custom',
        message: check.error ?? 'Invalid measurement',
      });
    }
  }),
});

const calculatorFormSchema = z.object({
  title: z.string().max(120, 'Title is too long'),
  entries: z.array(measurementRowSchema),
});

type CalculatorFormValues = z.infer<typeof calculatorFormSchema>;

interface MeasurementInputPanelProps {
  title: string;
  entries: LandEntryInput[];
  externalSyncVersion: number;
  unit: LandUnitId;
  regionConfig: RegionalUnitConfig;
  canSave: boolean;
  onChangeTitle: (title: string) => void;
  onChangeEntries: (entries: LandEntryInput[]) => void;
  onChangeUnit: (unit: LandUnitId) => void;
  onSaveHistory: () => void;
  onLoadSample: () => void;
  onClearAll: () => void;
  onConfigureRegion: () => void;
}

export function MeasurementInputPanel({
  title,
  entries,
  externalSyncVersion,
  unit,
  regionConfig,
  canSave,
  onChangeTitle,
  onChangeEntries,
  onChangeUnit,
  onSaveHistory,
  onLoadSample,
  onClearAll,
  onConfigureRegion,
}: MeasurementInputPanelProps) {
  const [savedNotice, setSavedNotice] = useState(false);

  const {
    control,
    register,
    reset,
    formState: { errors },
  } = useForm<CalculatorFormValues>({
    resolver: zodResolver(calculatorFormSchema),
    mode: 'onChange',
    defaultValues: {
      title,
      entries: entries.map((e) => ({
        id: e.id,
        owner: e.owner,
        plotNumber: e.plotNumber ?? '',
        measurement: e.measurement,
      })),
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'entries',
    keyName: 'fieldKey',
  });

  // Reset form only when parent explicitly loads sample, history, equal division, or clears all
  useEffect(() => {
    reset({
      title,
      entries: entries.map((e) => ({
        id: e.id,
        owner: e.owner,
        plotNumber: e.plotNumber ?? '',
        measurement: e.measurement,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSyncVersion]);

  const watchedTitle = useWatch({ control, name: 'title' });
  const watchedEntries = useWatch({ control, name: 'entries' });

  useEffect(() => {
    if (typeof watchedTitle === 'string' && watchedTitle !== title) {
      onChangeTitle(watchedTitle);
    }
  }, [watchedTitle, title, onChangeTitle]);

  useEffect(() => {
    if (!watchedEntries) return;
    const mapped: LandEntryInput[] = watchedEntries.map((item, idx) => ({
      id: item?.id || `row-${idx}`,
      owner: item?.owner ?? '',
      plotNumber: item?.plotNumber ?? '',
      measurement: item?.measurement ?? '',
    }));
    onChangeEntries(mapped);
  }, [watchedEntries, onChangeEntries]);

  const handleAddRow = () => {
    const nextIndex = fields.length + 1;
    append({
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      owner: `Owner ${nextIndex}`,
      plotNumber: '',
      measurement: '',
    });
  };

  const handleSave = () => {
    if (!canSave) return;
    onSaveHistory();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Land Measurements</CardTitle>
            <CardDescription>
              Enter positive decimal values (up to 6 decimal places). Trailing zeros are preserved.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-5">
        {/* Statement Title & Unit Selector */}
        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-7 space-y-1.5">
            <Label htmlFor="statement-title">Statement Title / Reference</Label>
            <Input
              id="statement-title"
              placeholder="e.g., Khata No. 42 — Family Land Partition"
              {...register('title')}
            />
          </div>

          <div className="sm:col-span-5 space-y-1.5">
            <Label htmlFor="measurement-unit">Measurement Unit</Label>
            <Select
              id="measurement-unit"
              value={unit}
              onChange={(e) => onChangeUnit(e.target.value as LandUnitId)}
            >
              {LAND_UNITS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.shortLabel}){u.isRegional ? ' — Regional' : ''}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {/* Regional Conversion Notice when Bigha/Katha/Biswa selected */}
        {isRegionalUnit(unit) && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#CBE0D1] bg-[#F4F9F5] px-3.5 py-2.5 text-xs text-[#2B4635]">
            <span>
              Regional basis: <strong className="font-semibold text-[#112218]">{regionConfig.regionName}</strong>{' '}
              (1 Bigha = {regionConfig.bighaSqFt} sq.ft., 1 Katha = {regionConfig.kathaSqFt} sq.ft., 1 Biswa = {regionConfig.biswaSqFt} sq.ft.)
            </span>
            <button
              type="button"
              onClick={onConfigureRegion}
              className="font-medium text-[#15803D] underline-offset-2 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Configure region
            </button>
          </div>
        )}

        {/* Dynamic Measurement Rows */}
        <div className="space-y-2.5">
          {fields.length > 0 && (
            <div
              className="hidden sm:grid sm:grid-cols-12 gap-2.5 px-1 text-xs font-medium text-[#4C6355]"
              aria-hidden="true"
            >
              <div className="col-span-4">Owner / Description</div>
              <div className="col-span-3">Plot No.</div>
              <div className="col-span-4 text-right">Measurement</div>
              <div className="col-span-1" />
            </div>
          )}

          {fields.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#CBDAD0] bg-[#FAFDFB] px-4 py-8 text-center">
              <p className="text-sm font-medium text-[#112218]">All measurement rows cleared</p>
              <p className="mt-1 text-xs text-[#4C6355]">
                Click Add Measurement to begin entering plots, or reload the 6-plot sample data.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5" data-testid="measurement-rows">
              {fields.map((field, index) => {
                const rawVal = watchedEntries?.[index]?.measurement ?? field.measurement ?? '';
                const liveValidation = validateMeasurementString(rawVal, 6);
                const rowError =
                  errors.entries?.[index]?.measurement?.message ??
                  (!liveValidation.valid ? liveValidation.error : undefined);
                const ownerLabel =
                  watchedEntries?.[index]?.owner?.trim() || `Owner ${index + 1}`;

                return (
                  <div
                    key={field.fieldKey}
                    className="rounded-lg border border-[#E3ECE6] bg-[#FCFDFC] p-2.5 sm:border-0 sm:bg-transparent sm:p-0"
                  >
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-start">
                      <div className="sm:col-span-4">
                        <Label
                          htmlFor={`owner-${index}`}
                          className="mb-1 block sm:sr-only"
                        >
                          Owner name for row {index + 1}
                        </Label>
                        <Input
                          id={`owner-${index}`}
                          placeholder={`Owner ${index + 1}`}
                          {...register(`entries.${index}.owner`)}
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <Label
                          htmlFor={`plot-${index}`}
                          className="mb-1 block sm:sr-only"
                        >
                          Plot number for row {index + 1}
                        </Label>
                        <Input
                          id={`plot-${index}`}
                          placeholder="Plot no. (opt.)"
                          className="font-mono text-xs"
                          {...register(`entries.${index}.plotNumber`)}
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <Label
                          htmlFor={`measurement-${index}`}
                          className="mb-1 block sm:sr-only"
                        >
                          Land measurement for {ownerLabel}
                        </Label>
                        <Input
                          id={`measurement-${index}`}
                          inputMode="decimal"
                          placeholder="0.0000"
                          hasError={Boolean(rowError)}
                          aria-invalid={Boolean(rowError)}
                          aria-describedby={rowError ? `measurement-err-${index}` : undefined}
                          className="text-right font-mono tabular-nums"
                          {...register(`entries.${index}.measurement`)}
                        />
                        {rowError && (
                          <p
                            id={`measurement-err-${index}`}
                            role="alert"
                            className="mt-1 text-right text-xs text-[#B91C1C]"
                          >
                            {rowError}
                          </p>
                        )}
                      </div>

                      <div className="flex justify-end sm:col-span-1 sm:pt-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(index)}
                          aria-label={`Remove ${ownerLabel}`}
                          title={`Remove ${ownerLabel}`}
                          className="h-9 w-9 text-[#5B7263] hover:text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action Toolbar */}
        <div className="space-y-2.5 border-t border-[#EBF2ED] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="default" size="sm" onClick={handleAddRow}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Measurement
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleSave}
              disabled={!canSave}
            >
              {savedNotice ? (
                <>
                  <BookmarkCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  Saved to History
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                  Save to History
                </>
              )}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <Button variant="outline" size="sm" onClick={onLoadSample}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reload Sample Data
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={onClearAll}
              disabled={fields.length === 0}
            >
              Clear All
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
