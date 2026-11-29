import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDecimalWithCommas(decimalStr: string): string {
  const negative = decimalStr.startsWith('-');
  const unsigned = negative ? decimalStr.slice(1) : decimalStr;
  const [intPart, fracPart] = unsigned.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const result = fracPart !== undefined ? `${formattedInt}.${fracPart}` : formattedInt;
  return negative ? `-${result}` : result;
}
