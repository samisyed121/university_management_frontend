import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FaBook,
  FaCalendarCheck,
  FaEdit,
  FaPlus,
  FaTrash,
  FaUserGraduate,
} from 'react-icons/fa'
import { studentService } from '../../services/studentService'
import { courseService } from '../../services/courseService'
import { enrollmentService } from '../../services/enrollmentService'
import { attendanceService } from '../../services/attendanceService'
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
import {
  formatDate,
  getApiErrorMessage,
  getStatusBadgeClass,
  getTodayISO,
} from '../../utils/helpers'

const STATUS_OPTIONS = ['Present', 'Absent', 'Late']

function AttendanceContent() {
  const toast = useToast()

  const [students, setStudents] = useState([])
  const [courses, setCourses] = useState([])
  const [allRecords, setAllRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [viewMode, setViewMode] = useState('all') // 'all' | 'student' | 'course'
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [search, setSearch] = useState('')

  const [modeLoading, setModeLoading] = useState(false)
  const [modeRecords, setModeRecords] = useState([])
  const [studentReport, setStudentReport] = useState(null)

  // Mark attendance modal
  const [markOpen, setMarkOpen] = useState(false)
  const [markForm, setMarkForm] = useState({
    student_id: '',
    course_id: '',
    attendance_date: getTodayISO(),
    status: 'Present',
    remarks: '',
  })
  const [enrolledCoursesForMark, setEnrolledCoursesForMark] = useState([])
  const [loadingEnrolled, setLoadingEnrolled] = useState(false)
  const [markError, setMarkError] = useState('')
  const [saving, setSaving] = useState(false)

  // Edit modal
  const [editingRecord, setEditingRecord] = useState(null)
  const [editForm, setEditForm] = useState({ status: 'Present', remarks: '' })
  const [editError, setEditError] = useState('')
  const [updating, setUpdating] = useState(false)

  // Delete dialog
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const courseMap = useMemo(
    () => new Map(courses.map((c) => [c.id, c])),
    [courses]
  )

  const studentMap = useMemo(
    () => new Map(students.map((s) => [s.id, s])),
    [students]
  )

  const loadAll = useCallback(async () => {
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

      const sMap = new Map(sList.map((s) => [s.id, s]))

      if (cList.length > 0) {
        const res = await Promise.allSettled(
          cList.map((c) => attendanceService.getByCourse(c.id))
        )
        const rows = []
        res.forEach((item) => {
          if (item.status === 'fulfilled' && item.value) {
            const { course_id, course_code, course_name, attendance = [] } = item.value
            attendance.forEach((a) => {
              const sObj = sMap.get(a.student_id)
              rows.push({
                id: a.attendance_id,
                student_id: a.student_id,
                student_name: a.student_name || sObj?.full_name || `Student #${a.student_id}`,
                roll_number: sObj?.roll_number || '—',
                course_id,
                course_code,
                course_name,
                attendance_date: a.attendance_date,
                status: a.status,
                remarks: a.remarks || '',
              })
            })
          }
        })
        rows.sort((a, b) => (b.attendance_date || '').localeCompare(a.attendance_date || ''))
        setAllRecords(rows)
      } else {
        setAllRecords([])
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load attendance records.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      loadAll()
    }, 0)
    return () => clearTimeout(id)
  }, [loadAll])

  const loadByMode = useCallback(async () => {
    if (viewMode === 'student' && selectedStudentId) {
      setModeLoading(true)
      try {
        const [attData, reportData] = await Promise.all([
          attendanceService.getByStudent(selectedStudentId),
          attendanceService.getStudentReport(selectedStudentId),
        ])
        setStudentReport(reportData)
        const sObj = studentMap.get(Number(selectedStudentId))
        const rows = (attData?.attendance || []).map((a) => {
          const cObj = courseMap.get(a.course_id)
          return {
            id: a.attendance_id,
            student_id: attData.student_id,
            student_name: attData.student_name,
            roll_number: sObj?.roll_number || '—',
            course_id: a.course_id,
            course_code: cObj?.course_code || `C#${a.course_id}`,
            course_name: cObj?.course_name || 'Unknown Course',
            attendance_date: a.attendance_date,
            status: a.status,
            remarks: a.remarks || '',
          }
        })
        rows.sort((a, b) => (b.attendance_date || '').localeCompare(a.attendance_date || ''))
        setModeRecords(rows)
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load student attendance.'))
        setModeRecords([])
        setStudentReport(null)
      } finally {
        setModeLoading(false)
      }
    } else if (viewMode === 'course' && selectedCourseId) {
      setStudentReport(null)
      setModeLoading(true)
      try {
        const data = await attendanceService.getByCourse(selectedCourseId)
        const rows = (data?.attendance || []).map((a) => {
          const sObj = studentMap.get(a.student_id)
          return {
            id: a.attendance_id,
            student_id: a.student_id,
            student_name: a.student_name,
            roll_number: sObj?.roll_number || '—',
            course_id: data.course_id,
            course_code: data.course_code,
            course_name: data.course_name,
            attendance_date: a.attendance_date,
            status: a.status,
            remarks: a.remarks || '',
          }
        })
        rows.sort((a, b) => (b.attendance_date || '').localeCompare(a.attendance_date || ''))
        setModeRecords(rows)
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load course attendance.'))
        setModeRecords([])
      } finally {
        setModeLoading(false)
      }
    } else {
      setStudentReport(null)
      setModeRecords([])
    }
  }, [viewMode, selectedStudentId, selectedCourseId, studentMap, courseMap, toast])

  useEffect(() => {
    const id = setTimeout(() => {
      loadByMode()
    }, 0)
    return () => clearTimeout(id)
  }, [loadByMode])

  // Load enrolled courses when student changes inside Mark Attendance modal
  useEffect(() => {
    if (!markOpen || !markForm.student_id) {
      return
    }
    let cancelled = false
    const id = setTimeout(() => {
      if (!cancelled) setLoadingEnrolled(true)
    }, 0)
    enrollmentService
      .getByStudent(markForm.student_id)
      .then((data) => {
        if (!cancelled) {
          setEnrolledCoursesForMark(data?.enrolled_courses || [])
        }
      })
      .catch(() => {
        if (!cancelled) setEnrolledCoursesForMark([])
      })
      .finally(() => {
        if (!cancelled) setLoadingEnrolled(false)
      })
    return () => {
      cancelled = true
      clearTimeout(id)
    }
  }, [markOpen, markForm.student_id])

  const filteredRecords = useMemo(() => {
    const base = viewMode === 'all' ? allRecords : modeRecords
    const q = search.trim().toLowerCase()
    return base.filter((r) => {
      const matchesSearch =
        !q ||
        r.student_name?.toLowerCase().includes(q) ||
        r.roll_number?.toLowerCase().includes(q) ||
        r.course_code?.toLowerCase().includes(q) ||
        r.course_name?.toLowerCase().includes(q) ||
        r.remarks?.toLowerCase().includes(q)
      const matchesStatus = !statusFilter || r.status === statusFilter
      const matchesDate = !dateFilter || r.attendance_date === dateFilter
      return matchesSearch && matchesStatus && matchesDate
    })
  }, [viewMode, allRecords, modeRecords, search, statusFilter, dateFilter])

  const pagination = usePagination(filteredRecords, 10)

  const openMarkModal = () => {
    setMarkForm({
      student_id: selectedStudentId || '',
      course_id: '',
      attendance_date: dateFilter || getTodayISO(),
      status: 'Present',
      remarks: '',
    })
    setEnrolledCoursesForMark([])
    setMarkError('')
    setMarkOpen(true)
  }

  const handleMarkSubmit = async (e) => {
    e.preventDefault()
    setMarkError('')
    if (!markForm.student_id || !markForm.course_id || !markForm.attendance_date) {
      setMarkError('Student, course, and date are required.')
      return
    }
    setSaving(true)
    try {
      await attendanceService.mark({
        student_id: Number(markForm.student_id),
        course_id: Number(markForm.course_id),
        attendance_date: markForm.attendance_date,
        status: markForm.status,
        remarks: markForm.remarks.trim() || null,
      })
      toast.success('Attendance marked successfully.')
      setMarkOpen(false)
      await loadAll()
      await loadByMode()
    } catch (err) {
      setMarkError(getApiErrorMessage(err, 'Failed to mark attendance.'))
    } finally {
      setSaving(false)
    }
  }

  const openEditModal = (record) => {
    setEditingRecord(record)
    setEditForm({
      status: record.status,
      remarks: record.remarks || '',
    })
    setEditError('')
  }

  const handleUpdateSubmit = async (e) => {
    e.preventDefault()
    if (!editingRecord) return
    setEditError('')
    setUpdating(true)
    try {
      await attendanceService.update(editingRecord.id, {
        status: editForm.status,
        remarks: editForm.remarks.trim() || null,
      })
      toast.success('Attendance record updated.')
      setEditingRecord(null)
      await loadAll()
      await loadByMode()
    } catch (err) {
      setEditError(getApiErrorMessage(err, 'Failed to update attendance.'))
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await attendanceService.remove(deleteTarget.id)
      toast.success('Attendance record deleted.')
      setDeleteTarget(null)
      await loadAll()
      await loadByMode()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete attendance.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'student_name',
      header: 'Student',
      render: (row) => (
        <div className="min-w-[160px]">
          <p className="font-semibold text-slate-900">{row.student_name}</p>
          <p className="text-xs font-mono text-slate-500">{row.roll_number}</p>
        </div>
      ),
    },
    {
      key: 'course_code',
      header: 'Course',
      render: (row) => (
        <div className="min-w-[170px]">
          <p className="font-semibold text-slate-800 truncate">{row.course_name}</p>
          <p className="text-xs font-mono text-indigo-600">{row.course_code}</p>
        </div>
      ),
    },
    {
      key: 'attendance_date',
      header: 'Date',
      render: (row) => (
        <span className="whitespace-nowrap text-slate-700">
          {formatDate(row.attendance_date)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (row) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClass(
            row.status
          )}`}
        >
          {row.status}
        </span>
      ),
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (row) => (
        <span className="text-xs text-slate-500 max-w-[200px] block truncate">
          {row.remarks || '—'}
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
            onClick={() => openEditModal(row)}
            title="Edit attendance"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEdit size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete attendance"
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
        title="Attendance Management"
        description="Mark daily attendance, update records, and inspect student attendance reports."
        badge={
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            {allRecords.length} records
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openMarkModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer"
          >
            <FaPlus size={12} />
            Mark Attendance
          </button>
        }
      />

      {error && (
        <ErrorMessage
          title="Could not load attendance"
          message={error}
          onRetry={loadAll}
        />
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Records', icon: FaCalendarCheck },
            { id: 'student', label: 'By Student + Report', icon: FaUserGraduate },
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

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {viewMode === 'student' && (
            <SelectInput
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value)
                pagination.resetPage()
              }}
              placeholder="Select student..."
              options={students.map((s) => ({
                value: String(s.id),
                label: `${s.full_name} (${s.roll_number})`,
              }))}
            />
          )}

          {viewMode === 'course' && (
            <SelectInput
              value={selectedCourseId}
              onChange={(e) => {
                setSelectedCourseId(e.target.value)
                pagination.resetPage()
              }}
              placeholder="Select course..."
              options={courses.map((c) => ({
                value: String(c.id),
                label: `${c.course_code} — ${c.course_name}`,
              }))}
            />
          )}

          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val)
              pagination.resetPage()
            }}
            placeholder="Search student, course, or remarks..."
            className={viewMode === 'all' ? 'xl:col-span-3' : 'xl:col-span-2'}
          />

          <SelectInput
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              pagination.resetPage()
            }}
            placeholder="All Statuses"
            options={STATUS_OPTIONS}
          />

          <div className="flex gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value)
                pagination.resetPage()
              }}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-xs outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Student Attendance Report */}
      {viewMode === 'student' && studentReport && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 animate-fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center shadow-xs">
            <p className="text-xs font-medium text-slate-500">Total Classes</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {studentReport.total_classes}
            </p>
          </div>
          <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 text-center">
            <p className="text-xs font-medium text-emerald-700">Present</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {studentReport.present_classes}
            </p>
          </div>
          <div className="bg-rose-50 rounded-2xl border border-rose-200 p-4 text-center">
            <p className="text-xs font-medium text-rose-700">Absent</p>
            <p className="mt-1 text-2xl font-extrabold text-rose-700">
              {studentReport.absent_classes}
            </p>
          </div>
          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 text-center">
            <p className="text-xs font-medium text-amber-700">Late</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700">
              {studentReport.late_classes}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-[#0f2342] rounded-2xl p-4 text-center text-white shadow-xs">
            <p className="text-xs font-medium text-blue-200">Attendance %</p>
            <p className="mt-1 text-2xl font-extrabold">
              {studentReport.attendance_percentage}%
            </p>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        loading={loading || modeLoading}
        emptyIcon={FaCalendarCheck}
        emptyTitle={
          viewMode === 'student' && !selectedStudentId
            ? 'Select a student'
            : viewMode === 'course' && !selectedCourseId
            ? 'Select a course'
            : 'No attendance records found'
        }
        emptyDescription={
          viewMode === 'student' && !selectedStudentId
            ? 'Select a student to inspect their attendance history and percentage report.'
            : viewMode === 'course' && !selectedCourseId
            ? 'Select a course to inspect attendance entries for that course.'
            : 'Mark attendance for enrolled students to populate this table.'
        }
        pagination={{
          currentPage: pagination.currentPage,
          totalPages: pagination.totalPages,
          totalItems: pagination.totalItems,
          pageSize: pagination.pageSize,
          onPageChange: pagination.setCurrentPage,
        }}
      />

      {/* Mark Attendance Modal */}
      <Modal
        isOpen={markOpen}
        onClose={() => !saving && setMarkOpen(false)}
        title="Mark Student Attendance"
        subtitle="Only enrolled courses are eligible for attendance."
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setMarkOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="mark-attendance-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            >
              {saving && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              Save Attendance
            </button>
          </>
        }
      >
        <form id="mark-attendance-form" onSubmit={handleMarkSubmit} className="space-y-4">
          {markError && <ErrorMessage title="Could not mark attendance" message={markError} />}

          <SelectInput
            label="Student"
            name="student_id"
            value={markForm.student_id}
            onChange={(e) => {
              const nextStudentId = e.target.value
              setEnrolledCoursesForMark([])
              setMarkForm((prev) => ({
                ...prev,
                student_id: nextStudentId,
                course_id: '',
              }))
            }}
            placeholder="Select a student"
            options={students.map((s) => ({
              value: String(s.id),
              label: `${s.full_name} (${s.roll_number})`,
            }))}
            required
          />

          <SelectInput
            label="Enrolled Course"
            name="course_id"
            value={markForm.course_id}
            onChange={(e) =>
              setMarkForm((prev) => ({ ...prev, course_id: e.target.value }))
            }
            disabled={!markForm.student_id || loadingEnrolled}
            placeholder={
              !markForm.student_id
                ? 'Select a student first'
                : loadingEnrolled
                ? 'Loading enrolled courses...'
                : enrolledCoursesForMark.length === 0
                ? 'No enrolled courses found'
                : 'Select an enrolled course'
            }
            options={enrolledCoursesForMark.map((c) => ({
              value: String(c.course_id),
              label: `${c.course_code} — ${c.course_name}`,
            }))}
            helperText={
              markForm.student_id && !loadingEnrolled && enrolledCoursesForMark.length === 0
                ? 'Enroll this student in a course first from the Enrollment page.'
                : undefined
            }
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Date"
              name="attendance_date"
              type="date"
              value={markForm.attendance_date}
              onChange={(e) =>
                setMarkForm((prev) => ({ ...prev, attendance_date: e.target.value }))
              }
              required
            />
            <SelectInput
              label="Status"
              name="status"
              value={markForm.status}
              onChange={(e) =>
                setMarkForm((prev) => ({ ...prev, status: e.target.value }))
              }
              includeEmpty={false}
              options={STATUS_OPTIONS}
              required
            />
          </div>

          <FormInput
            label="Remarks (Optional)"
            name="remarks"
            value={markForm.remarks}
            onChange={(e) =>
              setMarkForm((prev) => ({ ...prev, remarks: e.target.value }))
            }
            placeholder="e.g. Arrived 10 minutes late"
            maxLength={255}
          />
        </form>
      </Modal>

      {/* Edit Attendance Modal */}
      <Modal
        isOpen={Boolean(editingRecord)}
        onClose={() => !updating && setEditingRecord(null)}
        title="Update Attendance"
        subtitle={
          editingRecord
            ? `${editingRecord.student_name} • ${editingRecord.course_code} • ${formatDate(
                editingRecord.attendance_date
              )}`
            : ''
        }
        footer={
          <>
            <button
              type="button"
              disabled={updating}
              onClick={() => setEditingRecord(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-attendance-form"
              disabled={updating}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            >
              {updating && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              Save Changes
            </button>
          </>
        }
      >
        <form id="edit-attendance-form" onSubmit={handleUpdateSubmit} className="space-y-4">
          {editError && <ErrorMessage title="Update failed" message={editError} />}

          <SelectInput
            label="Status"
            name="status"
            value={editForm.status}
            onChange={(e) =>
              setEditForm((prev) => ({ ...prev, status: e.target.value }))
            }
            includeEmpty={false}
            options={STATUS_OPTIONS}
            required
          />

          <FormInput
            label="Remarks (Optional)"
            name="remarks"
            value={editForm.remarks}
            onChange={(e) =>
              setEditForm((prev) => ({ ...prev, remarks: e.target.value }))
            }
            maxLength={255}
            placeholder="Optional note"
          />
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Attendance Record"
        message={`Delete attendance for "${deleteTarget?.student_name}" in "${deleteTarget?.course_code}" on ${formatDate(
          deleteTarget?.attendance_date
        )}?`}
      />
    </div>
  )
}

function Attendance() {
  return (
    <AdminGuard pageName="Attendance Management">
      <AttendanceContent />
    </AdminGuard>
  )
}

export default Attendance
