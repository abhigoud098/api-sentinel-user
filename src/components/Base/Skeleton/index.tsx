export function PageSkeleton() {
  return (
    <div
      className="space-y-4 animate-pulse"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="h-8 w-48 rounded bg-gray-200 dark:bg-gray-800" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-lg bg-gray-200 dark:bg-gray-800"
          />
        ))}
      </div>
      <div className="h-64 rounded-lg bg-gray-200 dark:bg-gray-800" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="space-y-2 animate-pulse"
      aria-busy="true"
      aria-label="Loading table"
    >
      <div className="h-10 rounded bg-gray-200 dark:bg-gray-800" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-12 rounded bg-gray-100 dark:bg-gray-900"
        />
      ))}
    </div>
  );
}
