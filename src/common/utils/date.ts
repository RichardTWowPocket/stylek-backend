import { format, parseISO, isValid } from 'date-fns';

/**
 * Format date to ISO string
 */
export function formatDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(dateObj)) {
    throw new Error('Invalid date');
  }
  return dateObj.toISOString();
}

/**
 * Format date for display
 */
export function formatDateDisplay(date: Date | string, formatStr = 'dd MMM yyyy'): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(dateObj)) {
    throw new Error('Invalid date');
  }
  return format(dateObj, formatStr);
}


