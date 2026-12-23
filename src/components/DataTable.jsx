import LoadingSpinner from './LoadingSpinner'
import EmptyState from './EmptyState'
import Pagination from './Pagination'

function DataTable({
  columns,
  data,
  rowKey = 'id',
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or add a new record.',
  emptyIcon,
  emptyAction,
  pagination,
  className = '',
}) {
  if (loading) {
    return (
      <div className={`bg-white rounded-2xl border border-slate-200 shadow-xs ${className}`}>
        <LoadingSpinner label="Loading records..." />
      </div>
    )
  }

  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden ${className}`}
    >
      {data.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap ${
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                      } ${col.headerClassName || ''}`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((row, rowIndex) => {
                  const key =
                    typeof rowKey === 'function' ? rowKey(row, rowIndex) : row[rowKey] ?? rowIndex
                  return (
                    <tr
                      key={key}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-5 py-3.5 text-sm text-slate-700 align-middle ${
                            col.align === 'right'
                              ? 'text-right'
                              : col.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                          } ${col.className || ''}`}
                        >
                          {col.render ? col.render(row, rowIndex) : row[col.key] ?? '—'}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {pagination && (
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              pageSize={pagination.pageSize}
              onPageChange={pagination.onPageChange}
            />
          )}
        </>
      )}
    </div>
  )
}

export default DataTable
