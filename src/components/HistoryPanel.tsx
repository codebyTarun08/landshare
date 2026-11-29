import { ArrowUpRight, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getUnitDefinition } from '@/src/utils/landUnits';
import { SavedCalculation } from '@/src/utils/storage';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';

interface HistoryPanelProps {
  history: SavedCalculation[];
  onLoadCalculation: (item: SavedCalculation) => void;
  onDeleteCalculation: (id: string) => void;
  onClearHistory: () => void;
  onGoToCalculator: () => void;
}

export function HistoryPanel({
  history,
  onLoadCalculation,
  onDeleteCalculation,
  onClearHistory,
  onGoToCalculator,
}: HistoryPanelProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.totalDecimal.includes(q) ||
        item.entries.some(
          (e) =>
            e.owner.toLowerCase().includes(q) ||
            (e.plotNumber ?? '').toLowerCase().includes(q)
        )
    );
  }, [history, query]);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Saved Calculation History</CardTitle>
          <CardDescription>
            Stored locally in this browser. Load any saved land partition back into the calculator at any time.
          </CardDescription>
        </div>

        {history.length > 0 && (
          <Button variant="destructive" size="sm" onClick={onClearHistory}>
            Clear History
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {history.length > 0 && (
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D9486]"
              aria-hidden="true"
            />
            <Input
              aria-label="Search calculation history"
              placeholder="Search by title, owner, plot number, or total..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        )}

        {history.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-[#112218]">
              No saved calculations yet
            </p>
            <p className="mt-1 text-sm text-[#4C6355]">
              Click Save to History in the Calculator to store land share statements locally for quick recall.
            </p>
            <div className="mt-5">
              <Button variant="default" size="sm" onClick={onGoToCalculator}>
                Open Share Calculator
              </Button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#4C6355]">
            No saved calculations match &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <ul className="divide-y divide-[#EBF2ED] border-t border-b border-[#EBF2ED]">
            {filtered.map((item) => {
              const unitDef = getUnitDefinition(item.unit);
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-medium text-[#112218] truncate">
                      {item.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4C6355]">
                      <span className="font-mono font-semibold text-[#14532D] tabular-nums">
                        {item.totalDecimal} {unitDef.name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.entryCount}{' '}
                        {item.entryCount === 1 ? 'measurement' : 'measurements'}
                      </span>
                      {item.regionName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.regionName}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onLoadCalculation(item)}
                    >
                      Load
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete saved calculation ${item.title}`}
                      onClick={() => onDeleteCalculation(item.id)}
                      className="h-8 w-8 text-[#5B7263] hover:text-[#B91C1C] hover:bg-[#FEF2F2]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
