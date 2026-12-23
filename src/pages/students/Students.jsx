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
import { studentService } from '../../services/studentService'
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
import {
  COMMON_DEPARTMENTS,
  EMAIL_REGEX,
  getApiErrorMessage,
  getInitials,
} from '../../utils/helpers'

const EMPTY_FORM = {
  full_name: '',
  roll_number: '',
  email: '',
  department: '',
  semester: '1',
  is_active: true,
}

function StudentsContent() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [students, setStudents] = useState([])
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

  // Form Modal
  const [formOpen, setFormOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  // Detail Modal
  const [detailStudent, setDetailStudent] = useState(null)
  const [detailCourses, setDetailCourses] = useState([])
  const [detailLoading, setDetailLoading] = useState(false)

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchStudents = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await studentService.getAll()
      setStudents(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load students.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      fetchStudents()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchStudents])

  const departments = useMemo(() => {
    const set = new Set(students.map((s) => s.department).filter(Boolean))
    return Array.from(set).sort()
  }, [students])

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase()
    return students.filter((s) => {
      const matchesSearch =
        !q ||
        s.full_name?.toLowerCase().includes(q) ||
        s.roll_number?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q) ||
        s.department?.toLowerCase().includes(q)
      const matchesDept = !departmentFilter || s.department === departmentFilter
      const matchesStatus =
        !statusFilter || (statusFilter === 'active' ? s.is_active : !s.is_active)
      return matchesSearch && matchesDept && matchesStatus
    })
  }, [students, search, departmentFilter, statusFilter])

  const pagination = usePagination(filteredStudents, 8)

  const openCreateModal = () => {
    setEditingStudent(null)
    setForm(EMPTY_FORM)
    setFormErrors({})
    setSubmitError('')
    setFormOpen(true)
  }

  const openEditModal = (student) => {
    setEditingStudent(student)
    setForm({
      full_name: student.full_name || '',
      roll_number: student.roll_number || '',
      email: student.email || '',
      department: student.department || '',
      semester: String(student.semester ?? 1),
      is_active: Boolean(student.is_active),
    })
    setFormErrors({})
    setSubmitError('')
    setFormOpen(true)
  }

  const openDetailModal = async (student) => {
    setDetailStudent(student)
    setDetailCourses([])
    setDetailLoading(true)
    try {
      const data = await enrollmentService.getByStudent(student.id)
      setDetailCourses(data?.enrolled_courses || [])
    } catch {
      setDetailCourses([])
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
    const fullName = form.full_name.trim()
    const rollNumber = form.roll_number.trim()
    const email = form.email.trim()
    const department = form.department.trim()
    const semester = Number(form.semester)

    if (fullName.length < 3 || fullName.length > 100) {
      errors.full_name = 'Full name must be between 3 and 100 characters.'
    }
    if (rollNumber.length < 3 || rollNumber.length > 30) {
      errors.roll_number = 'Roll number must be between 3 and 30 characters.'
    }
    if (!EMAIL_REGEX.test(email)) {
      errors.email = 'Please enter a valid email address.'
    }
    if (department.length < 2 || department.length > 100) {
      errors.department = 'Department must be between 2 and 100 characters.'
    }
    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      errors.semester = 'Semester must be a number between 1 and 8.'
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
      const basePayload = {
        full_name: form.full_name.trim(),
        roll_number: form.roll_number.trim(),
        email: form.email.trim(),
        department: form.department.trim(),
        semester: Number(form.semester),
      }

      if (editingStudent) {
        await studentService.update(editingStudent.id, {
          ...basePayload,
          is_active: Boolean(form.is_active),
        })
        toast.success('Student updated successfully.')
      } else {
        await studentService.create(basePayload)
        toast.success('Student added successfully.')
      }

      setFormOpen(false)
      await fetchStudents()
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Failed to save student.'))
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await studentService.remove(deleteTarget.id)
      toast.success(`Student "${deleteTarget.full_name}" deleted.`)
      setDeleteTarget(null)
      await fetchStudents()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete student.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'full_name',
      header: 'Student',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 text-xs font-bold">
            {getInitials(row.full_name)}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{row.full_name}</p>
            <p className="text-xs text-slate-500 truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'roll_number',
      header: 'Roll Number',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
          {row.roll_number}
        </span>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      render: (row) => <span className="text-slate-700">{row.department}</span>,
    },
    {
      key: 'semester',
      header: 'Semester',
      align: 'center',
      render: (row) => (
        <span className="inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          Sem {row.semester}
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
            title="Edit student"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEdit size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete student"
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
        title="Students Management"
        description="View, add, update, and manage all registered students."
        badge={
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20">
            {students.length} total
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer"
          >
            <FaPlus size={12} />
            Add Student
          </button>
        }
      />

      {error && (
        <ErrorMessage
          title="Could not load students"
          message={error}
          onRetry={fetchStudents}
        />
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            pagination.resetPage()
          }}
          placeholder="Search by name, roll number, email, or department..."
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

      {/* Table */}
      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        loading={loading}
        emptyIcon={FaUserGraduate}
        emptyTitle="No students found"
        emptyDescription={
          search || departmentFilter || statusFilter
            ? 'No student records match your current filters.'
            : 'Get started by adding your first student to the university.'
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
              <FaPlus size={12} /> Add Student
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
        title={editingStudent ? 'Edit Student' : 'Add New Student'}
        subtitle={
          editingStudent
            ? `Update details for ${editingStudent.full_name}`
            : 'Fill in the student information below.'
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
              form="student-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            >
              {saving && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              {editingStudent ? 'Save Changes' : 'Create Student'}
            </button>
          </>
        }
      >
        <form id="student-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {submitError && <ErrorMessage title="Save failed" message={submitError} />}

          <FormInput
            label="Full Name"
            name="full_name"
            value={form.full_name}
            onChange={handleFormChange}
            placeholder="e.g. Ali Ahmed"
            error={formErrors.full_name}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Roll Number"
              name="roll_number"
              value={form.roll_number}
              onChange={handleFormChange}
              placeholder="e.g. BSCS-2026-001"
              error={formErrors.roll_number}
              required
            />
            <SelectInput
              label="Semester"
              name="semester"
              value={form.semester}
              onChange={handleFormChange}
              includeEmpty={false}
              options={[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
                value: String(n),
                label: `Semester ${n}`,
              }))}
              error={formErrors.semester}
              required
            />
          </div>

          <FormInput
            label="Email Address"
            name="email"
            type="email"
            value={form.email}
            onChange={handleFormChange}
            placeholder="ali.ahmed@university.com"
            error={formErrors.email}
            required
          />

          <FormInput
            label="Department"
            name="department"
            value={form.department}
            onChange={handleFormChange}
            placeholder="e.g. Computer Science"
            list="student-dept-suggestions"
            error={formErrors.department}
            required
          />
          <datalist id="student-dept-suggestions">
            {COMMON_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept} />
            ))}
          </datalist>

          {editingStudent && (
            <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={handleFormChange}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              Student is active
            </label>
          )}
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        isOpen={Boolean(detailStudent)}
        onClose={() => setDetailStudent(null)}
        title="Student Details"
        subtitle={detailStudent?.roll_number}
        footer={
          detailStudent && (
            <>
              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailStudent
                  setDetailStudent(null)
                  openEditModal(target)
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer"
              >
                <FaEdit size={13} /> Edit Student
              </button>
            </>
          )
        }
      >
        {detailStudent && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0f2342] text-white text-lg font-bold">
                {getInitials(detailStudent.full_name)}
              </div>
              <div className="min-w-0">
                <h4 className="text-lg font-bold text-slate-900">
                  {detailStudent.full_name}
                </h4>
                <p className="text-sm text-slate-500">{detailStudent.email}</p>
                <div className="mt-1.5">
                  <StatusBadge active={detailStudent.is_active} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Student ID</p>
                <p className="mt-0.5 font-semibold text-slate-900">#{detailStudent.id}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Roll Number</p>
                <p className="mt-0.5 font-semibold font-mono text-slate-900">
                  {detailStudent.roll_number}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Department</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {detailStudent.department}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Semester</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  Semester {detailStudent.semester}
                </p>
              </div>
            </div>

            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Enrolled Courses ({detailCourses.length})
              </h5>
              {detailLoading ? (
                <LoadingSpinner size="sm" label="Loading enrollments..." />
              ) : detailCourses.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">
                  Not enrolled in any courses yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {detailCourses.map((course) => (
                    <div
                      key={course.course_id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FaBook className="text-blue-600 shrink-0" size={14} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {course.course_name}
                          </p>
                          <p className="text-xs text-slate-500">{course.course_code}</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                        {course.credit_hours} Cr
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Student"
        message={`Are you sure you want to delete "${deleteTarget?.full_name}" (${deleteTarget?.roll_number})? This action cannot be undone.`}
      />
    </div>
  )
}

function Students() {
  return (
    <AdminGuard pageName="Students Management">
      <StudentsContent />
    </AdminGuard>
  )
}

export default Students
