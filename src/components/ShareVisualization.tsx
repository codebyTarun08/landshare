import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { LandShareCalculationResult } from '@/src/utils/fractionMath';
import { getUnitDefinition, LandUnitId } from '@/src/utils/landUnits';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { cn } from '@/src/lib/utils';

const SHARE_PALETTE = [
  '#15803D', // Deep Forest Green
  '#22A055', // Meadow Green
  '#0F766E', // Deep Teal Pine
  '#4D7C0F', // Olive Acre
  '#65A30D', // Pasture Moss
  '#0D9488', // River Sage
  '#166534', // Timber Dark
  '#84A98C', // Soft Sage
  '#3F6212', // Lichen Green
  '#2F6F4E', // Cypress
];

interface ShareVisualizationProps {
  result: LandShareCalculationResult;
  unit: LandUnitId;
}

export function ShareVisualization({ result, unit }: ShareVisualizationProps) {
  const [chartView, setChartView] = useState<'combined' | 'bars'>('combined');
  const unitDef = getUnitDefinition(unit);

  const chartData = [
    ...result.rows.map((row, idx) => ({
      name: row.owner,
      plotNumber: row.plotNumber,
      value: row.percentageNumber,
      measurement: row.measurementDisplay,
      fraction: row.simplifiedFractionText,
      percentageDisplay: row.percentageDisplay,
      color: SHARE_PALETTE[idx % SHARE_PALETTE.length],
    })),
    ...(result.isCustomTotal &&
    result.remainingScaled > 0n &&
    result.remainingPercentageNumber !== undefined &&
    result.remainingPercentageDisplay &&
    result.remainingSimplifiedText
      ? [
          {
            name: 'Unallocated / Remaining',
            plotNumber: '',
            value: result.remainingPercentageNumber,
            measurement: result.remainingDecimal,
            fraction: result.remainingSimplifiedText,
            percentageDisplay: result.remainingPercentageDisplay,
            color: '#CBDAD0',
          },
        ]
      : []),
  ];

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Percentage Distribution</CardTitle>
          <CardDescription>
            Visual ownership share of total land ({result.totalDecimal} {unitDef.shortLabel}).
          </CardDescription>
        </div>

        {result.validCount > 0 && (
          <div
            role="group"
            aria-label="Chart layout mode"
            className="inline-flex items-center rounded-lg bg-[#EDF5F0] p-1 self-start sm:self-auto"
          >
            <button
              type="button"
              onClick={() => setChartView('combined')}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                chartView === 'combined'
                  ? 'bg-white text-[#112218] shadow-xs'
                  : 'text-[#4C6355] hover:text-[#112218]'
              )}
            >
              Pie + Bars
            </button>
            <button
              type="button"
              onClick={() => setChartView('bars')}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                chartView === 'bars'
                  ? 'bg-white text-[#112218] shadow-xs'
                  : 'text-[#4C6355] hover:text-[#112218]'
              )}
            >
              Bars Only
            </button>
          </div>
        )}
      </CardHeader>

      <CardContent>
        {result.validCount === 0 ? (
          <div className="py-10 text-center text-sm text-[#4C6355]">
            Enter positive measurements to render the land share chart.
          </div>
        ) : (
          <div
            className={cn(
              'grid gap-8 items-center',
              chartView === 'combined' ? 'lg:grid-cols-12' : 'grid-cols-1'
            )}
          >
            {/* Donut / Pie Chart */}
            {chartView === 'combined' && (
              <div className="lg:col-span-5 flex flex-col items-center">
                <div className="h-[260px] w-full max-w-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={62}
                        outerRadius={106}
                        paddingAngle={1.5}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                        isAnimationActive={false}
                      >
                        {chartData.map((entry) => (
                          <Cell key={entry.name + entry.measurement} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(_value, _name, item) => {
                          const payload = item?.payload as (typeof chartData)[number] | undefined;
                          if (!payload) return ['', ''];
                          return [
                            `${payload.measurement} ${unitDef.shortLabel} (${payload.fraction}) — ${payload.percentageDisplay}`,
                            payload.name,
                          ];
                        }}
                        contentStyle={{
                          borderRadius: '8px',
                          border: '1px solid #D8E4DC',
                          backgroundColor: '#FFFFFF',
                          fontSize: '12px',
                          color: '#112218',
                          boxShadow: '0 4px 12px rgba(17, 34, 24, 0.08)',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-1 text-center">
                  <div className="font-mono text-sm font-semibold text-[#112218] tabular-nums">
                    {result.totalDecimal} {unitDef.shortLabel}
                  </div>
                  <div className="text-xs text-[#4C6355]">
                    100% total across {result.validCount}{' '}
                    {result.validCount === 1 ? 'owner' : 'owners'}
                  </div>
                </div>
              </div>
            )}

            {/* Horizontal Share Bars */}
            <div
              className={cn(
                'space-y-3.5',
                chartView === 'combined' ? 'lg:col-span-7' : 'w-full'
              )}
            >
              {chartData.map((item) => (
                <div key={item.name + item.measurement + item.fraction} className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-xs"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-[#112218] truncate">
                        {item.name}
                      </span>
                      {item.plotNumber && (
                        <span className="font-mono text-xs text-[#4C6355]">
                          {item.plotNumber}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 font-mono text-xs tabular-nums shrink-0">
                      <span className="text-[#4C6355]">
                        {item.measurement} {unitDef.shortLabel}
                      </span>
                      <span aria-hidden="true" className="text-[#C4DACB]">
                        /
                      </span>
                      <span className="font-semibold text-[#14532D]">
                        {item.fraction}
                      </span>
                      <span className="w-16 text-right font-semibold text-[#112218]">
                        {item.percentageDisplay}
                      </span>
                    </div>
                  </div>
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full bg-[#EBF2ED]"
                    role="progressbar"
                    aria-label={`${item.name} land share`}
                    aria-valuenow={Number(item.value.toFixed(2))}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full transition-[width] duration-200"
                      style={{
                        width: `${Math.min(100, Math.max(0.6, item.value))}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
