import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  FaBook,
  FaEdit,
  FaEye,
  FaPlus,
  FaTrash,
  FaUserGraduate,
} from 'react-icons/fa'
import { courseService } from '../../services/courseService'
import { enrollmentService } from '../../services/enrollmentService'
import { useToast } from '../../context/ToastContext'
import { usePagination } from '../../hooks/usePagination'
import AdminGuard from '../../components/AdminGuard'
import PageHeader from '../../components/PageHeader'
import SearchBar from '../../components/SearchBar'
import DataTable from '../../components/DataTable'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import FormInput from '../../components/FormInput'
import SelectInput from '../../components/SelectInput'
import ErrorMessage from '../../components/ErrorMessage'
import LoadingSpinner from '../../components/LoadingSpinner'
import { StatusBadge } from '../../components/Badge'
import { COMMON_DEPARTMENTS, getApiErrorMessage } from '../../utils/helpers'

const EMPTY_FORM = {
  course_code: '',
  course_name: '',
  credit_hours: '3',
  department: '',
  is_active: true,
}

function CoursesContent() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const search = searchParams.get('q') || ''
  const setSearch = (val) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (val) next.set('q', val)
      else next.delete('q')
      return next
    }, { replace: true })
  }
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingCourse, setEditingCourse] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const [detailCourse, setDetailCourse] = useState(null)
  const [enrolledStudents, setEnrolledStudents] = useState([])
  const [detailLoading, setDetailLoading] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchCourses = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await courseService.getAll()
      setCourses(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load courses.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      fetchCourses()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchCourses])

  const departments = useMemo(() => {
    const set = new Set(courses.map((c) => c.department).filter(Boolean))
    return Array.from(set).sort()
  }, [courses])

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase()
    return courses.filter((c) => {
      const matchesSearch =
        !q ||
        c.course_code?.toLowerCase().includes(q) ||
        c.course_name?.toLowerCase().includes(q) ||
        c.department?.toLowerCase().includes(q)
      const matchesDept = !departmentFilter || c.department === departmentFilter
      const matchesStatus =
        !statusFilter || (statusFilter === 'active' ? c.is_active : !c.is_active)
      return matchesSearch && matchesDept && matchesStatus
    })
  }, [courses, search, departmentFilter, statusFilter])

  const pagination = usePagination(filteredCourses, 8)

  const openCreateModal = () => {
    setEditingCourse(null)
    setForm(EMPTY_FORM)
    setFormErrors({})
    setSubmitError('')
    setFormOpen(true)
  }

  const openEditModal = (course) => {
    setEditingCourse(course)
    setForm({
      course_code: course.course_code || '',
      course_name: course.course_name || '',
      credit_hours: String(course.credit_hours ?? 3),
      department: course.department || '',
      is_active: Boolean(course.is_active),
    })
    setFormErrors({})
    setSubmitError('')
    setFormOpen(true)
  }

  const openDetailModal = async (course) => {
    setDetailCourse(course)
    setEnrolledStudents([])
    setDetailLoading(true)
    try {
      const data = await enrollmentService.getByCourse(course.id)
      setEnrolledStudents(data?.enrolled_students || [])
    } catch {
      setEnrolledStudents([])
    } finally {
      setDetailLoading(false)
    }
  }

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const validate = () => {
    const errors = {}
    if (form.course_code.trim().length < 3 || form.course_code.trim().length > 30) {
      errors.course_code = 'Course code must be between 3 and 30 characters.'
    }
    if (form.course_name.trim().length < 3 || form.course_name.trim().length > 100) {
      errors.course_name = 'Course name must be between 3 and 100 characters.'
    }
    const creditHours = Number(form.credit_hours)
    if (!Number.isInteger(creditHours) || creditHours < 1 || creditHours > 6) {
      errors.credit_hours = 'Credit hours must be an integer between 1 and 6.'
    }
    if (form.department.trim().length < 2 || form.department.trim().length > 100) {
      errors.department = 'Department must be between 2 and 100 characters.'
    }
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSubmitError('')
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        course_code: form.course_code.trim().toUpperCase(),
        course_name: form.course_name.trim(),
        credit_hours: Number(form.credit_hours),
        department: form.department.trim(),
      }
      if (editingCourse) {
        await courseService.update(editingCourse.id, {
          ...payload,
          is_active: Boolean(form.is_active),
        })
        toast.success('Course updated successfully.')
      } else {
        await courseService.create(payload)
        toast.success('Course created successfully.')
      }
      setFormOpen(false)
      await fetchCourses()
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Failed to save course.'))
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await courseService.remove(deleteTarget.id)
      toast.success(`Course "${deleteTarget.course_code}" deleted.`)
      setDeleteTarget(null)
      await fetchCourses()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete course.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'course_code',
      header: 'Code',
      render: (row) => (
        <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg ring-1 ring-indigo-600/15">
          {row.course_code}
        </span>
      ),
    },
    {
      key: 'course_name',
      header: 'Course Title',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <FaBook size={15} />
          </div>
          <span className="font-semibold text-slate-900">{row.course_name}</span>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
    },
    {
      key: 'credit_hours',
      header: 'Credits',
      align: 'center',
      render: (row) => (
        <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          {row.credit_hours} Cr Hr
        </span>
      ),
    },
    {
      key: 'is_active',
      header: 'Status',
      align: 'center',
      render: (row) => <StatusBadge active={row.is_active} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => openDetailModal(row)}
            title="View details"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEye size={14} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit course"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEdit size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete course"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
          >
            <FaTrash size={13} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Courses Management"
        description="Manage the university course catalog, credit hours, and departments."
        badge={
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
            {courses.length} total
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer"
          >
            <FaPlus size={12} />
            Add Course
          </button>
        }
      />

      {error && (
        <ErrorMessage
          title="Could not load courses"
          message={error}
          onRetry={fetchCourses}
        />
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            pagination.resetPage()
          }}
          placeholder="Search by course code, title, or department..."
          className="flex-1"
        />
        <div className="flex flex-col sm:flex-row gap-3 md:w-auto">
          <SelectInput
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value)
              pagination.resetPage()
            }}
            placeholder="All Departments"
            options={departments}
            className="sm:w-48"
          />
          <SelectInput
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              pagination.resetPage()
            }}
            placeholder="All Statuses"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ]}
            className="sm:w-40"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        loading={loading}
        emptyIcon={FaBook}
        emptyTitle="No courses found"
        emptyDescription={
          search || departmentFilter || statusFilter
            ? 'No courses match your current search filters.'
            : 'Create your first course to start enrolling students.'
        }
        emptyAction={
          !search &&
          !departmentFilter &&
          !statusFilter && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer"
            >
              <FaPlus size={12} /> Add Course
            </button>
          )
        }
        pagination={{
          currentPage: pagination.currentPage,
          totalPages: pagination.totalPages,
          totalItems: pagination.totalItems,
          pageSize: pagination.pageSize,
          onPageChange: pagination.setCurrentPage,
        }}
      />

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        title={editingCourse ? 'Edit Course' : 'Add New Course'}
        subtitle={
          editingCourse
            ? `Update details for ${editingCourse.course_code}`
            : 'Add a new course to the catalog.'
        }
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="course-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            >
              {saving && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              {editingCourse ? 'Save Changes' : 'Create Course'}
            </button>
          </>
        }
      >
        <form id="course-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {submitError && <ErrorMessage title="Save failed" message={submitError} />}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Course Code"
              name="course_code"
              value={form.course_code}
              onChange={handleFormChange}
              placeholder="e.g. CS-101"
              error={formErrors.course_code}
              required
            />
            <SelectInput
              label="Credit Hours"
              name="credit_hours"
              value={form.credit_hours}
              onChange={handleFormChange}
              includeEmpty={false}
              options={[1, 2, 3, 4, 5, 6].map((n) => ({
                value: String(n),
                label: `${n} Credit Hour${n > 1 ? 's' : ''}`,
              }))}
              error={formErrors.credit_hours}
              required
            />
          </div>

          <FormInput
            label="Course Name"
            name="course_name"
            value={form.course_name}
            onChange={handleFormChange}
            placeholder="e.g. Introduction to Computer Science"
            error={formErrors.course_name}
            required
          />

          <FormInput
            label="Department"
            name="department"
            value={form.department}
            onChange={handleFormChange}
            placeholder="e.g. Computer Science"
            list="course-dept-suggestions"
            error={formErrors.department}
            required
          />
          <datalist id="course-dept-suggestions">
            {COMMON_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept} />
            ))}
          </datalist>

          {editingCourse && (
            <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={handleFormChange}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              Course is active
            </label>
          )}
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailCourse)}
        onClose={() => setDetailCourse(null)}
        title="Course Details"
        subtitle={detailCourse?.course_code}
        footer={
          detailCourse && (
            <>
              <button
                type="button"
                onClick={() => setDetailCourse(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailCourse
                  setDetailCourse(null)
                  openEditModal(target)
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer"
              >
                <FaEdit size={13} /> Edit Course
              </button>
            </>
          )
        }
      >
        {detailCourse && (
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                <FaBook size={22} />
              </div>
              <div className="min-w-0">
                <h4 className="text-lg font-bold text-slate-900">
                  {detailCourse.course_name}
                </h4>
                <p className="text-sm font-mono text-slate-500">
                  {detailCourse.course_code}
                </p>
                <div className="mt-1.5">
                  <StatusBadge active={detailCourse.is_active} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Course ID</p>
                <p className="mt-0.5 font-semibold text-slate-900">#{detailCourse.id}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Credit Hours</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {detailCourse.credit_hours}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Department</p>
                <p className="mt-0.5 font-semibold text-slate-900 truncate">
                  {detailCourse.department}
                </p>
              </div>
            </div>

            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Enrolled Students ({enrolledStudents.length})
              </h5>
              {detailLoading ? (
                <LoadingSpinner size="sm" label="Loading roster..." />
              ) : enrolledStudents.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
                  No students enrolled in this course yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {enrolledStudents.map((s) => (
                    <div
                      key={s.student_id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FaUserGraduate className="text-blue-600 shrink-0" size={14} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {s.student_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {s.roll_number} • {s.department}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Course"
        message={`Are you sure you want to delete "${deleteTarget?.course_code} — ${deleteTarget?.course_name}"? This action cannot be undone.`}
      />
    </div>
  )
}

function Courses() {
  return (
    <AdminGuard pageName="Courses Management">
      <CoursesContent />
    </AdminGuard>
  )
}

export default Courses
