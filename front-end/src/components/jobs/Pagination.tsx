import { Button } from "@/src/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalJobs: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

const Pagination = ({
  currentPage,
  totalPages,
  totalJobs,
  pageSize,
  onPageChange,
}: PaginationProps) => {
  // Calculate the range of pages to show
  const getPageNumbers = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots = [];

    for (
      let i = Math.max(2, currentPage - delta);
      i <= Math.min(totalPages - 1, currentPage + delta);
      i++
    ) {
      range.push(i);
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, -1);
    } else {
      rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push(-1, totalPages);
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages);
    }

    const uniquePages = [...new Set(rangeWithDots)];
    return uniquePages.filter((p) => p <= totalPages);
  };

  const pageNumbers = getPageNumbers();
  const startItem = Math.min((currentPage - 1) * pageSize + 1, totalJobs);
  const endItem = Math.min(currentPage * pageSize, totalJobs);

  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-line bg-white/90 px-6 py-4 shadow-sm backdrop-blur sm:flex-row">
      <div className="flex sm:hidden w-full justify-between items-center">
        <Button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          variant="outline"
          className="border-line text-ink hover:bg-brand-50 disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>
        <span className="text-sm text-ink-soft">
          {currentPage} / {totalPages}
        </span>
        <Button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          variant="outline"
          className="border-line text-ink hover:bg-brand-50 disabled:opacity-50"
        >
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between w-full">
        <div className="flex items-center gap-2">
          <p className="text-sm text-ink-soft">
            Showing{" "}
            <span className="font-semibold text-ink">{startItem}</span>
            {" - "}
            <span className="font-semibold text-ink">{endItem}</span>
            {" of "}
            <span className="font-semibold text-ink">{totalJobs}</span>
            {" results"}
          </p>
        </div>

        <nav className="flex items-center gap-1" aria-label="Pagination">
          {/* First page */}
          <Button
            aria-label="First page"
            onClick={() => onPageChange(1)}
            disabled={currentPage === 1}
            variant="ghost"
            size="sm"
            className="h-9 w-9 p-0 text-ink-soft hover:bg-brand-50 hover:text-ink disabled:opacity-50"
          >
            <ChevronsLeft className="size-4" />
          </Button>

          {/* Previous page */}
          <Button
            aria-label="Previous page"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            variant="ghost"
            size="sm"
            className="h-9 w-9 p-0 text-ink-soft hover:bg-brand-50 hover:text-ink disabled:opacity-50"
          >
            <ChevronLeft className="size-4" />
          </Button>

          {/* Page numbers */}
          <div className="flex items-center gap-1">
            {pageNumbers.map((page, index) => (
              <Button
                key={index}
                aria-label={page === -1 ? "More pages" : `Page ${page}`}
                aria-current={currentPage === page ? "page" : undefined}
                onClick={() => page > 0 && onPageChange(page)}
                disabled={page === -1}
                variant={currentPage === page ? "default" : "ghost"}
                size="sm"
                className={`h-9 min-w-[36px] px-3 font-medium transition-all duration-200 ${
                  currentPage === page
                    ?" bg-button text-white hover:bg-button-hover"
                    : page === -1
                    ?"cursor-default hover:bg-transparent"
                    :" text-ink-soft hover:bg-brand-50 hover:text-ink"
                }`}
              >
                {page === -1 ? <MoreHorizontal className="size-4" /> : page}
              </Button>
            ))}
          </div>

          {/* Next page */}
          <Button
            aria-label="Next page"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            variant="ghost"
            size="sm"
            className="h-9 w-9 p-0 text-ink-soft hover:bg-brand-50 hover:text-ink disabled:opacity-50"
          >
            <ChevronRight className="size-4" />
          </Button>

          {/* Last page */}
          <Button
            aria-label="Last page"
            onClick={() => onPageChange(totalPages)}
            disabled={currentPage === totalPages}
            variant="ghost"
            size="sm"
            className="h-9 w-9 p-0 text-ink-soft hover:bg-brand-50 hover:text-ink disabled:opacity-50"
          >
            <ChevronsRight className="size-4" />
          </Button>
        </nav>
      </div>
    </div>
  );
};

export default Pagination;
