import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  scrollTargetId?: string;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  scrollTargetId = 'catalog-top',
}) => {
  if (totalPages <= 1) return null;

  // AJAX pagination with smooth auto-scroll to top of grid (Comment 8)
  const handlePageClick = (page: number) => {
    onPageChange(page);
    const target = document.getElementById(scrollTargetId);
    if (target) {
      const y = target.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 180, behavior: 'smooth' });
    }
  };

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex items-center justify-center gap-2.5 pt-10 pb-4">
      <button
        type="button"
        disabled={currentPage === 1}
        onClick={() => handlePageClick(currentPage - 1)}
        className="w-9 h-9 rounded-full bg-[#D9D5D7] text-[#171517] disabled:bg-[#EAE7E9] disabled:text-[#9E979A] disabled:cursor-not-allowed hover:bg-[#C03479] hover:text-white flex items-center justify-center transition-colors"
        aria-label="صفحه قبلی"
      >
        <ChevronRight className="w-4 h-4 stroke-[2]" />
      </button>

      <div className="bg-[#EFECEE] rounded-full px-1.5 py-1 flex items-center gap-1">
        {pages.map((page) => {
          const isActive = page === currentPage;
          return (
            <button
              key={page}
              type="button"
              onClick={() => handlePageClick(page)}
              className={`w-8 h-8 rounded-full text-xs font-bold transition-colors ${
                isActive
                  ? 'bg-white border border-[#171517] text-[#171517]'
                  : 'text-[#6E676B] hover:text-[#171517] hover:bg-white/60'
              }`}
            >
              {page.toLocaleString('fa-IR')}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={currentPage === totalPages}
        onClick={() => handlePageClick(currentPage + 1)}
        className="w-9 h-9 rounded-full bg-[#D9D5D7] text-[#171517] disabled:bg-[#EAE7E9] disabled:text-[#9E979A] disabled:cursor-not-allowed hover:bg-[#C03479] hover:text-white flex items-center justify-center transition-colors"
        aria-label="صفحه بعدی"
      >
        <ChevronLeft className="w-4 h-4 stroke-[2]" />
      </button>
    </div>
  );
};
