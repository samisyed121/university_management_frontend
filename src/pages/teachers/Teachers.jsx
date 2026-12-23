import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  FaChalkboardTeacher,
  FaEdit,
  FaEye,
  FaPlus,
  FaTrash,
} from 'react-icons/fa'
import { teacherService } from '../../services/teacherService'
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
import { StatusBadge } from '../../components/Badge'
import {
  COMMON_DEPARTMENTS,
  EMAIL_REGEX,
  getApiErrorMessage,
  getInitials,
} from '../../utils/helpers'

const DESIGNATIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Senior Lecturer',
  'Lecturer',
  'Visiting Faculty',
  'Lab Instructor',
]

const EMPTY_FORM = {
  full_name: '',
  employee_id: '',
  email: '',
  department: '',
  designation: '',
  is_active: true,
}

function TeachersContent() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [teachers, setTeachers] = useState([])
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
  const [editingTeacher, setEditingTeacher] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const [detailTeacher, setDetailTeacher] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchTeachers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await teacherService.getAll()
      setTeachers(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load teachers.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      fetchTeachers()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchTeachers])

  const departments = useMemo(() => {
    const set = new Set(teachers.map((t) => t.department).filter(Boolean))
    return Array.from(set).sort()
  }, [teachers])

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return teachers.filter((t) => {
      const matchesSearch =
        !q ||
        t.full_name?.toLowerCase().includes(q) ||
        t.employee_id?.toLowerCase().includes(q) ||
        t.email?.toLowerCase().includes(q) ||
        t.department?.toLowerCase().includes(q) ||
        t.designation?.toLowerCase().includes(q)
      const matchesDept = !departmentFilter || t.department === departmentFilter
      const matchesStatus =
        !statusFilter || (statusFilter === 'active' ? t.is_active : !t.is_active)
      return matchesSearch && matchesDept && matchesStatus
    })
  }, [teachers, search, departmentFilter, statusFilter])

  const pagination = usePagination(filteredTeachers, 8)

  const openCreateModal = () => {
    setEditingTeacher(null)
    setForm(EMPTY_FORM)
    setFormErrors({})
    setSubmitError('')
    setFormOpen(true)
  }

  const openEditModal = (teacher) => {
    setEditingTeacher(teacher)
    setForm({
      full_name: teacher.full_name || '',
      employee_id: teacher.employee_id || '',
      email: teacher.email || '',
      department: teacher.department || '',
      designation: teacher.designation || '',
      is_active: Boolean(teacher.is_active),
    })
    setFormErrors({})
    setSubmitError('')
    setFormOpen(true)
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
    if (form.full_name.trim().length < 3 || form.full_name.trim().length > 100) {
      errors.full_name = 'Full name must be between 3 and 100 characters.'
    }
    if (form.employee_id.trim().length < 3 || form.employee_id.trim().length > 30) {
      errors.employee_id = 'Employee ID must be between 3 and 30 characters.'
    }
    if (!EMAIL_REGEX.test(form.email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }
    if (form.department.trim().length < 2 || form.department.trim().length > 100) {
      errors.department = 'Department must be between 2 and 100 characters.'
    }
    if (form.designation.trim().length < 2 || form.designation.trim().length > 100) {
      errors.designation = 'Designation must be between 2 and 100 characters.'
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
        full_name: form.full_name.trim(),
        employee_id: form.employee_id.trim(),
        email: form.email.trim(),
        department: form.department.trim(),
        designation: form.designation.trim(),
      }
      if (editingTeacher) {
        await teacherService.update(editingTeacher.id, {
          ...payload,
          is_active: Boolean(form.is_active),
        })
        toast.success('Teacher updated successfully.')
      } else {
        await teacherService.create(payload)
        toast.success('Teacher added successfully.')
      }
      setFormOpen(false)
      await fetchTeachers()
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Failed to save teacher.'))
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await teacherService.remove(deleteTarget.id)
      toast.success(`Teacher "${deleteTarget.full_name}" deleted.`)
      setDeleteTarget(null)
      await fetchTeachers()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete teacher.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'full_name',
      header: 'Faculty Member',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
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
      key: 'employee_id',
      header: 'Employee ID',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
          {row.employee_id}
        </span>
      ),
    },
    {
      key: 'department',
      header: 'Department',
    },
    {
      key: 'designation',
      header: 'Designation',
      render: (row) => (
        <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
          {row.designation}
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
            onClick={() => setDetailTeacher(row)}
            title="View details"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEye size={14} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit teacher"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEdit size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete teacher"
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
        title="Teachers Management"
        description="Manage faculty records, employee IDs, departments, and designations."
        badge={
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            {teachers.length} total
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer"
          >
            <FaPlus size={12} />
            Add Teacher
          </button>
        }
      />

      {error && (
        <ErrorMessage
          title="Could not load teachers"
          message={error}
          onRetry={fetchTeachers}
        />
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            pagination.resetPage()
          }}
          placeholder="Search by name, employee ID, designation, or department..."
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
        emptyIcon={FaChalkboardTeacher}
        emptyTitle="No teachers found"
        emptyDescription={
          search || departmentFilter || statusFilter
            ? 'No faculty records match your current filters.'
            : 'Add your first faculty member to build the directory.'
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
              <FaPlus size={12} /> Add Teacher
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
        title={editingTeacher ? 'Edit Teacher' : 'Add New Teacher'}
        subtitle={
          editingTeacher
            ? `Update profile for ${editingTeacher.full_name}`
            : 'Register a new faculty member.'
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
              form="teacher-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            >
              {saving && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              {editingTeacher ? 'Save Changes' : 'Create Teacher'}
            </button>
          </>
        }
      >
        <form id="teacher-form" onSubmit={handleSave} className="space-y-4" noValidate>
          {submitError && <ErrorMessage title="Save failed" message={submitError} />}

          <FormInput
            label="Full Name"
            name="full_name"
            value={form.full_name}
            onChange={handleFormChange}
            placeholder="e.g. Dr. Ayesha Khan"
            error={formErrors.full_name}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Employee ID"
              name="employee_id"
              value={form.employee_id}
              onChange={handleFormChange}
              placeholder="e.g. EMP-2026-001"
              error={formErrors.employee_id}
              required
            />
            <FormInput
              label="Designation"
              name="designation"
              value={form.designation}
              onChange={handleFormChange}
              placeholder="e.g. Associate Professor"
              list="designation-suggestions"
              error={formErrors.designation}
              required
            />
            <datalist id="designation-suggestions">
              {DESIGNATIONS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>

          <FormInput
            label="Email Address"
            name="email"
            type="email"
            value={form.email}
            onChange={handleFormChange}
            placeholder="ayesha.khan@university.com"
            error={formErrors.email}
            required
          />

          <FormInput
            label="Department"
            name="department"
            value={form.department}
            onChange={handleFormChange}
            placeholder="e.g. Computer Science"
            list="teacher-dept-suggestions"
            error={formErrors.department}
            required
          />
          <datalist id="teacher-dept-suggestions">
            {COMMON_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept} />
            ))}
          </datalist>

          {editingTeacher && (
            <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={handleFormChange}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              Teacher is active
            </label>
          )}
        </form>
      </Modal>

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(detailTeacher)}
        onClose={() => setDetailTeacher(null)}
        title="Teacher Details"
        subtitle={detailTeacher?.employee_id}
        footer={
          detailTeacher && (
            <>
              <button
                type="button"
                onClick={() => setDetailTeacher(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailTeacher
                  setDetailTeacher(null)
                  openEditModal(target)
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer"
              >
                <FaEdit size={13} /> Edit Teacher
              </button>
            </>
          )
        }
      >
        {detailTeacher && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white text-lg font-bold">
                {getInitials(detailTeacher.full_name)}
              </div>
              <div className="min-w-0">
                <h4 className="text-lg font-bold text-slate-900">
                  {detailTeacher.full_name}
                </h4>
                <p className="text-sm text-slate-500">{detailTeacher.email}</p>
                <div className="mt-1.5">
                  <StatusBadge active={detailTeacher.is_active} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Teacher ID</p>
                <p className="mt-0.5 font-semibold text-slate-900">#{detailTeacher.id}</p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Employee ID</p>
                <p className="mt-0.5 font-semibold font-mono text-slate-900">
                  {detailTeacher.employee_id}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Department</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {detailTeacher.department}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
                <p className="text-xs font-medium text-slate-500">Designation</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {detailTeacher.designation}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete Teacher"
        message={`Are you sure you want to delete "${deleteTarget?.full_name}" (${deleteTarget?.employee_id})? This action cannot be undone.`}
      />
    </div>
  )
}

function Teachers() {
  return (
    <AdminGuard pageName="Teachers Management">
      <TeachersContent />
    </AdminGuard>
  )
}

export default Teachers
