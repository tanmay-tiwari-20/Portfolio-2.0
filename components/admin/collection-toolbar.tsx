"use client";

import { Search, X } from "lucide-react";

export interface FilterOption {
  id: string;
  label: string;
  count?: number;
}

export default function CollectionToolbar({
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  searchLabel,
  filters,
  activeFilter,
  onFilterChange,
  totalCount,
  filteredCount,
  itemNoun = "items",
}: {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  searchLabel: string;
  filters: FilterOption[];
  activeFilter: string;
  onFilterChange: (filterId: string) => void;
  totalCount: number;
  filteredCount: number;
  itemNoun?: string;
}) {
  const isFiltered = Boolean(searchQuery.trim()) || activeFilter !== "all";

  return (
    <div className="admin-toolbar">
      <div className="admin-search-wrap">
        <Search size={16} className="admin-search-icon" aria-hidden="true" />
        <input
          type="search"
          className="form-input admin-search-input"
          placeholder={searchPlaceholder}
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label={searchLabel}
        />
        {searchQuery && (
          <button
            type="button"
            className="admin-search-clear"
            aria-label="Clear search"
            onClick={() => onSearchChange("")}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div
        className="admin-filter-group"
        role="group"
        aria-label="Filter items"
      >
        {filters.map((filter) => {
          const pressed = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              className="admin-filter-pill"
              aria-pressed={pressed}
              onClick={() => onFilterChange(filter.id)}
            >
              <span>{filter.label}</span>
              {filter.count !== undefined && (
                <span className="admin-toolbar-count">{filter.count}</span>
              )}
            </button>
          );
        })}
      </div>

      <span className="admin-toolbar-count" aria-live="polite" role="status">
        {isFiltered
          ? `Showing ${filteredCount} of ${totalCount} ${itemNoun}`
          : `${totalCount} ${itemNoun}`}
      </span>
    </div>
  );
}
