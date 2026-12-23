import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FaBook,
  FaClipboardList,
  FaEye,
  FaPlus,
  FaTrash,
  FaUserGraduate,
} from 'react-icons/fa'
import { studentService } from '../../services/studentService'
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
import SelectInput from '../../components/SelectInput'
import ErrorMessage from '../../components/ErrorMessage'
import { getApiErrorMessage, getInitials } from '../../utils/helpers'

function EnrollmentsContent() {
  const toast = useToast()

  const [students, setStudents] = useState([])
  const [courses, setCourses] = useState([])
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [viewMode, setViewMode] = useState('all') // 'all' | 'student' | 'course'
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [search, setSearch] = useState('')

  // Filtered view records
  const [modeLoading, setModeLoading] = useState(false)
  const [modeRecords, setModeRecords] = useState([])

  // Enroll Modal
  const [enrollOpen, setEnrollOpen] = useState(false)
  const [formStudentId, setFormStudentId] = useState('')
  const [formCourseId, setFormCourseId] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Detail & Delete
  const [detailRow, setDetailRow] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadBaseAndAllEnrollments = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [studentsData, coursesData] = await Promise.all([
        studentService.getAll(),
        courseService.getAll(),
      ])
      const sList = Array.isArray(studentsData) ? studentsData : []
      const cList = Array.isArray(coursesData) ? coursesData : []
      setStudents(sList)
      setCourses(cList)

      const studentMap = new Map(sList.map((s) => [s.id, s]))
      const courseMap = new Map(cList.map((c) => [c.id, c]))

      if (sList.length > 0) {
        const results = await Promise.allSettled(
          sList.map((s) => enrollmentService.getByStudent(s.id))
        )
        const combined = []
        results.forEach((res) => {
          if (res.status === 'fulfilled' && res.value) {
            const { student_id, student_name, enrolled_courses = [] } = res.value
            const sObj = studentMap.get(student_id)
            enrolled_courses.forEach((c) => {
              const cObj = courseMap.get(c.course_id)
              combined.push({
                key: `${student_id}-${c.course_id}`,
                student_id,
                student_name,
                roll_number: sObj?.roll_number || '—',
                student_department: sObj?.department || '—',
                course_id: c.course_id,
                course_code: c.course_code,
                course_name: c.course_name,
                credit_hours: c.credit_hours,
                course_department: cObj?.department || '—',
              })
            })
          }
        })
        setEnrollments(combined)
      } else {
        setEnrollments([])
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load enrollments.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      loadBaseAndAllEnrollments()
    }, 0)
    return () => clearTimeout(id)
  }, [loadBaseAndAllEnrollments])

  const loadByMode = useCallback(async () => {
    if (viewMode === 'student' && selectedStudentId) {
      setModeLoading(true)
      try {
        const data = await enrollmentService.getByStudent(selectedStudentId)
        const sObj = students.find((s) => s.id === Number(selectedStudentId))
        const rows = (data?.enrolled_courses || []).map((c) => ({
          key: `${data.student_id}-${c.course_id}`,
          student_id: data.student_id,
          student_name: data.student_name,
          roll_number: sObj?.roll_number || '—',
          student_department: sObj?.department || '—',
          course_id: c.course_id,
          course_code: c.course_code,
          course_name: c.course_name,
          credit_hours: c.credit_hours,
          course_department:
            courses.find((item) => item.id === c.course_id)?.department || '—',
        }))
        setModeRecords(rows)
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load student enrollments.'))
        setModeRecords([])
      } finally {
        setModeLoading(false)
      }
    } else if (viewMode === 'course' && selectedCourseId) {
      setModeLoading(true)
      try {
        const data = await enrollmentService.getByCourse(selectedCourseId)
        const cObj = courses.find((c) => c.id === Number(selectedCourseId))
        const rows = (data?.enrolled_students || []).map((s) => ({
          key: `${s.student_id}-${data.course_id}`,
          student_id: s.student_id,
          student_name: s.student_name,
          roll_number: s.roll_number,
          student_department: s.department,
          course_id: data.course_id,
          course_code: data.course_code,
          course_name: data.course_name,
          credit_hours: cObj?.credit_hours ?? '—',
          course_department: cObj?.department || '—',
        }))
        setModeRecords(rows)
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load course roster.'))
        setModeRecords([])
      } finally {
        setModeLoading(false)
      }
    } else {
      setModeRecords([])
    }
  }, [viewMode, selectedStudentId, selectedCourseId, students, courses, toast])

  useEffect(() => {
    const id = setTimeout(() => {
      loadByMode()
    }, 0)
    return () => clearTimeout(id)
  }, [loadByMode])

  const activeRows = useMemo(() => {
    const base = viewMode === 'all' ? enrollments : modeRecords
    const q = search.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (r) =>
        r.student_name?.toLowerCase().includes(q) ||
        r.roll_number?.toLowerCase().includes(q) ||
        r.course_code?.toLowerCase().includes(q) ||
        r.course_name?.toLowerCase().includes(q)
    )
  }, [viewMode, enrollments, modeRecords, search])

  const pagination = usePagination(activeRows, 10)

  const openEnrollModal = () => {
    setFormStudentId(selectedStudentId || '')
    setFormCourseId(selectedCourseId || '')
    setFormError('')
    setEnrollOpen(true)
  }

  const handleEnroll = async (e) => {
    e.preventDefault()
    setFormError('')

    if (!formStudentId || !formCourseId) {
      setFormError('Please select both a student and a course.')
      return
    }

    setSaving(true)
    try {
      await enrollmentService.enroll(formStudentId, formCourseId)
      toast.success('Student enrolled successfully.')
      setEnrollOpen(false)
      await loadBaseAndAllEnrollments()
      await loadByMode()
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Failed to enroll student.'))
    } finally {
      setSaving(false)
    }
  }

  const handleUnenroll = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await enrollmentService.unenroll(deleteTarget.student_id, deleteTarget.course_id)
      toast.success(
        `Unenrolled ${deleteTarget.student_name} from ${deleteTarget.course_code}.`
      )
      setDeleteTarget(null)
      await loadBaseAndAllEnrollments()
      await loadByMode()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to remove enrollment.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'student_name',
      header: 'Student',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[190px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 text-xs font-bold">
            {getInitials(row.student_name)}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{row.student_name}</p>
            <p className="text-xs font-mono text-slate-500">{row.roll_number}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'course_name',
      header: 'Course',
      render: (row) => (
        <div className="min-w-[200px]">
          <p className="font-semibold text-slate-800">{row.course_name}</p>
          <p className="text-xs font-mono text-indigo-600">{row.course_code}</p>
        </div>
      ),
    },
    {
      key: 'student_department',
      header: 'Department',
      render: (row) => <span className="text-slate-600">{row.student_department}</span>,
    },
    {
      key: 'credit_hours',
      header: 'Credit Hours',
      align: 'center',
      render: (row) => (
        <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          {row.credit_hours} Cr
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setDetailRow(row)}
            title="View details"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEye size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Unenroll student"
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
        title="Enrollment Management"
        description="Enroll students in courses and manage active course rosters."
        badge={
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-600/20">
            {enrollments.length} enrollments
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openEnrollModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer"
          >
            <FaPlus size={12} />
            Enroll Student
          </button>
        }
      />

      {error && (
        <ErrorMessage
          title="Could not load enrollments"
          message={error}
          onRetry={loadBaseAndAllEnrollments}
        />
      )}

      {/* Mode Tabs + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Enrollments', icon: FaClipboardList },
            { id: 'student', label: 'By Student', icon: FaUserGraduate },
            { id: 'course', label: 'By Course', icon: FaBook },
          ].map((tab) => {
            const Icon = tab.icon
            const active = viewMode === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setViewMode(tab.id)
                  pagination.resetPage()
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#0f2342] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <Icon size={13} />
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          {viewMode === 'student' && (
            <SelectInput
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value)
                pagination.resetPage()
              }}
              placeholder="Select a student..."
              options={students.map((s) => ({
                value: String(s.id),
                label: `${s.full_name} (${s.roll_number})`,
              }))}
              className="md:w-72"
            />
          )}

          {viewMode === 'course' && (
            <SelectInput
              value={selectedCourseId}
              onChange={(e) => {
                setSelectedCourseId(e.target.value)
                pagination.resetPage()
              }}
              placeholder="Select a course..."
              options={courses.map((c) => ({
                value: String(c.id),
                label: `${c.course_code} — ${c.course_name}`,
              }))}
              className="md:w-80"
            />
          )}

          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val)
              pagination.resetPage()
            }}
            placeholder="Search by student name, roll number, or course..."
            className="flex-1"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        rowKey="key"
        loading={loading || modeLoading}
        emptyIcon={FaClipboardList}
        emptyTitle={
          viewMode === 'student' && !selectedStudentId
            ? 'Select a student'
            : viewMode === 'course' && !selectedCourseId
            ? 'Select a course'
            : 'No enrollments found'
        }
        emptyDescription={
          viewMode === 'student' && !selectedStudentId
            ? 'Choose a student from the dropdown above to view their enrolled courses.'
            : viewMode === 'course' && !selectedCourseId
            ? 'Choose a course from the dropdown above to view its enrolled students.'
            : 'Enroll a student in a course to get started.'
        }
        pagination={{
          currentPage: pagination.currentPage,
          totalPages: pagination.totalPages,
          totalItems: pagination.totalItems,
          pageSize: pagination.pageSize,
          onPageChange: pagination.setCurrentPage,
        }}
      />

      {/* Enroll Modal */}
      <Modal
        isOpen={enrollOpen}
        onClose={() => !saving && setEnrollOpen(false)}
        title="Enroll Student in Course"
        subtitle="Creates a new student-course enrollment record."
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setEnrollOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="enroll-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            >
              {saving && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              Enroll Student
            </button>
          </>
        }
      >
        <form id="enroll-form" onSubmit={handleEnroll} className="space-y-4">
          {formError && <ErrorMessage title="Enrollment failed" message={formError} />}

          <SelectInput
            label="Student"
            name="student_id"
            value={formStudentId}
            onChange={(e) => setFormStudentId(e.target.value)}
            placeholder="Choose a student"
            options={students.map((s) => ({
              value: String(s.id),
              label: `${s.full_name} (${s.roll_number})`,
            }))}
            required
          />

          <SelectInput
            label="Course"
            name="course_id"
            value={formCourseId}
            onChange={(e) => setFormCourseId(e.target.value)}
            placeholder="Choose a course"
            options={courses.map((c) => ({
              value: String(c.id),
              label: `${c.course_code} — ${c.course_name} (${c.credit_hours} Cr)`,
            }))}
            required
          />
        </form>
      </Modal>

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(detailRow)}
        onClose={() => setDetailRow(null)}
        title="Enrollment Details"
        footer={
          <button
            type="button"
            onClick={() => setDetailRow(null)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            Close
          </button>
        }
      >
        {detailRow && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
              <p className="text-xs font-medium text-slate-500">Student</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {detailRow.student_name}
              </p>
              <p className="text-xs font-mono text-slate-500">{detailRow.roll_number}</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
              <p className="text-xs font-medium text-slate-500">Course</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {detailRow.course_name}
              </p>
              <p className="text-xs font-mono text-indigo-600">
                {detailRow.course_code}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
              <p className="text-xs font-medium text-slate-500">Student Department</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {detailRow.student_department}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
              <p className="text-xs font-medium text-slate-500">Credit Hours</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {detailRow.credit_hours} Credit Hours
              </p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleUnenroll}
        loading={deleting}
        title="Remove Enrollment"
        confirmLabel="Unenroll"
        message={`Remove "${deleteTarget?.student_name}" from "${deleteTarget?.course_code} — ${deleteTarget?.course_name}"?`}
      />
    </div>
  )
}

function Enrollments() {
  return (
    <AdminGuard pageName="Enrollment Management">
      <EnrollmentsContent />
    </AdminGuard>
  )
}

export default Enrollments
