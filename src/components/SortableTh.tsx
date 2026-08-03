import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export interface SortState<K extends string = string> {
  key: K;
  direction: 'asc' | 'desc';
}

interface SortableThProps<K extends string> {
  columnKey: K;
  label: string;
  sort: SortState<K>;
  onSort: (sort: SortState<K>) => void;
  className?: string;
}

/**
 * En-tête de colonne triable (clic : bascule asc/desc, autre colonne : asc).
 */
export function SortableTh<K extends string>({ columnKey, label, sort, onSort, className = '' }: SortableThProps<K>) {
  const isActive = sort.key === columnKey;

  const handleClick = () => {
    if (isActive) {
      onSort({ key: columnKey, direction: sort.direction === 'asc' ? 'desc' : 'asc' });
    } else {
      onSort({ key: columnKey, direction: 'asc' });
    }
  };

  return (
    <th
      className={`p-3 ${className}`}
      aria-sort={isActive ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1 uppercase font-bold tracking-wide transition-colors ${
          isActive ? 'text-[#3b6e36]' : 'text-slate-600 hover:text-slate-800'
        }`}
      >
        {label}
        {isActive ? (
          sort.direction === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    </th>
  );
}

/** Applique un tri générique sur une liste (comparateurs : string / number / date ISO). */
export function applySort<T, K extends string>(
  items: T[],
  sort: SortState<K>,
  accessors: Record<K, (item: T) => string | number>
): T[] {
  const accessor = accessors[sort.key];
  if (!accessor) return items;
  return [...items].sort((a, b) => {
    const va = accessor(a);
    const vb = accessor(b);
    let cmp: number;
    if (typeof va === 'number' && typeof vb === 'number') {
      cmp = va - vb;
    } else {
      cmp = String(va).localeCompare(String(vb), 'fr', { sensitivity: 'base' });
    }
    return sort.direction === 'asc' ? cmp : -cmp;
  });
}
