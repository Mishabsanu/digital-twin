"use client";

import React, { useState } from "react";
import { Search, Filter } from "lucide-react";

interface ListToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onSearch?: () => void;
  placeholder?: string;
  filters?: (close: () => void) => React.ReactNode;
}

/** Reusable list search with optional filters revealed on demand — matches iWMS ListToolbar exactly */
export default function ListToolbar({
  search,
  onSearchChange,
  onSearch,
  placeholder = "Search...",
  filters,
}: ListToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const closeFilters = () => setFiltersOpen(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) onSearch();
  };

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center gap-2">
        <form className="flex w-full max-w-md" onSubmit={handleSubmit}>
          <label className="relative min-w-0 flex-1" aria-label={placeholder}>
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#808080]">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={placeholder}
              className="h-10 w-full border border-[#e5e5e5] bg-white py-2 pl-9 pr-3 text-sm text-[#1a1a1a] outline-none transition placeholder:text-[#a0a0a0] focus:border-[#06b6d4] focus:ring-2 focus:ring-[#ecfeff]"
            />
          </label>
          <button
            type="submit"
            className="h-10 border border-[#06b6d4] bg-[#06b6d4] px-4 text-xs font-bold text-white uppercase tracking-widest transition hover:bg-[#0891b2]"
          >
            Search
          </button>
        </form>

        {filters && (
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            className="inline-flex h-10 items-center gap-2 border border-[#808080] bg-white px-4 text-xs font-bold text-[#808080] transition hover:border-[#06b6d4] hover:bg-[#ecfeff] hover:text-[#1a1a1a]"
          >
            <Filter className="h-4 w-4" />
            Filters
          </button>
        )}
      </div>

      {filtersOpen && filters && (
        <div className="mt-2 flex flex-wrap items-center gap-2 border-l-2 border-[#06b6d4] pl-3 py-2 bg-slate-50 border border-slate-200">
          {filters(closeFilters)}
        </div>
      )}
    </div>
  );
}
