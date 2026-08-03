import { useMemo, useState } from 'react';

export interface Pagination<T> {
  /** Éléments de la page courante */
  paged: T[];
  /** Page courante (1-indexée, toujours bornée) */
  currentPage: number;
  setCurrentPage: (page: number) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
  totalPages: number;
  totalItems: number;
  /** Index d'affichage "X–Y sur Z" */
  rangeStart: number;
  rangeEnd: number;
}

/**
 * Pagination générique : la page est automatiquement bornée quand la liste
 * filtrée rétrécit (jamais de page vide orpheline).
 */
export function usePagination<T>(items: T[], defaultPageSize = 10): Pagination<T> {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(defaultPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(Math.max(1, currentPage), totalPages);

  const paged = useMemo(
    () => items.slice((page - 1) * pageSize, page * pageSize),
    [items, page, pageSize]
  );

  const setPageSize = (size: number) => {
    setPageSizeState(size);
    setCurrentPage(1);
  };

  return {
    paged,
    currentPage: page,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalPages,
    totalItems,
    rangeStart: totalItems === 0 ? 0 : (page - 1) * pageSize + 1,
    rangeEnd: Math.min(page * pageSize, totalItems),
  };
}
