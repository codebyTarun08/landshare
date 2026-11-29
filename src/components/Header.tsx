import { Printer, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from './ui/button';
import { cn } from '@/src/lib/utils';

export type ActiveTab = 'calculator' | 'distribution' | 'converter' | 'history';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  historyCount: number;
  onPrint: () => void;
  canPrint: boolean;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'calculator', label: 'Calculator' },
  { id: 'distribution', label: 'Distribution' },
  { id: 'converter', label: 'Unit Converter' },
  { id: 'history', label: 'History' },
];

export function Header({
  activeTab,
  onSelectTab,
  historyCount,
  onPrint,
  canPrint,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#D8E4DC] bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('calculator')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] rounded-md cursor-pointer"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" fill="#15803D" />
            <rect x="6" y="6" width="9" height="9" rx="1.5" fill="#FFFFFF" />
            <rect x="17" y="6" width="5" height="9" rx="1.5" fill="#BBF7D0" />
            <rect x="6" y="17" width="6" height="5" rx="1.5" fill="#BBF7D0" />
            <rect x="14" y="17" width="8" height="5" rx="1.5" fill="#FFFFFF" />
          </svg>
          <span
            className="text-lg font-bold tracking-tight text-[#112218]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            LandShare Calculator
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const labelText =
              item.id === 'history' && historyCount > 0
                ? `${item.label} (${historyCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] rounded-xs cursor-pointer',
                  isActive
                    ? 'text-[#14532D] font-semibold'
                    : 'text-[#4C6355] hover:text-[#112218]'
                )}
              >
                {labelText}
                {isActive && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-[#15803D]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Menu Button */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="default"
            size="sm"
            onClick={onPrint}
            disabled={!canPrint}
            className="hidden sm:inline-flex h-9 px-3.5"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Statement
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden h-10 w-10"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#EBF2ED] bg-white px-4 py-3 space-y-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-left transition-colors',
                  isActive
                    ? 'bg-[#EDF5F0] text-[#14532D] font-semibold'
                    : 'text-[#354E3F] hover:bg-[#F6F9F7]'
                )}
              >
                <span>{item.label}</span>
                {item.id === 'history' && historyCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#4C6355]">
                    {historyCount}
                  </span>
                )}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#EBF2ED]">
            <Button
              variant="default"
              className="w-full"
              onClick={() => {
                setMobileMenuOpen(false);
                onPrint();
              }}
              disabled={!canPrint}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print Statement
            </Button>
          </div>
        </nav>
      )}
    </header>
  );
}
