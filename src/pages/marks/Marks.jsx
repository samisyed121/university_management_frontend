import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  FaBook,
  FaChartBar,
  FaEdit,
  FaPlus,
  FaTrash,
  FaUserGraduate,
} from 'react-icons/fa'
import { studentService } from '../../services/studentService'
import { courseService } from '../../services/courseService'
import { enrollmentService } from '../../services/enrollmentService'
import { marksService } from '../../services/marksService'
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
  EXAM_TYPES,
  formatDate,
  getApiErrorMessage,
  getGradeBadgeClass,
  getTodayISO,
} from '../../utils/helpers'

function previewGrade(obtained, total) {
  const o = Number(obtained)
  const t = Number(total)
  if (!t || t <= 0 || Number.isNaN(o) || o < 0 || o > t) return null
  const pct = (o / t) * 100
  let grade = 'F'
  if (pct >= 90) grade = 'A+'
  else if (pct >= 80) grade = 'A'
  else if (pct >= 70) grade = 'B'
  else if (pct >= 60) grade = 'C'
  else if (pct >= 50) grade = 'D'
  return { percentage: pct.toFixed(2), grade }
}

function MarksContent() {
  const toast = useToast()

  const [students, setStudents] = useState([])
  const [courses, setCourses] = useState([])
  const [allRecords, setAllRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [viewMode, setViewMode] = useState('all') // 'all' | 'student' | 'course'
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [examTypeFilter, setExamTypeFilter] = useState('')
  const [search, setSearch] = useState('')

  const [modeLoading, setModeLoading] = useState(false)
  const [modeRecords, setModeRecords] = useState([])

  // Add Marks Modal
  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({
    student_id: '',
    course_id: '',
    exam_type: '',
    total_marks: '100',
    obtained_marks: '',
    exam_date: getTodayISO(),
  })
  const [enrolledCourses, setEnrolledCourses] = useState([])
  const [loadingEnrolled, setLoadingEnrolled] = useState(false)
  const [addError, setAddError] = useState('')
  const [saving, setSaving] = useState(false)

  // Edit Marks Modal
  const [editingRecord, setEditingRecord] = useState(null)
  const [editForm, setEditForm] = useState({
    total_marks: '',
    obtained_marks: '',
    exam_date: '',
  })
  const [editError, setEditError] = useState('')
  const [updating, setUpdating] = useState(false)

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students])
  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses])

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
          cList.map((c) => marksService.getByCourse(c.id))
        )
        const rows = []
        res.forEach((item) => {
          if (item.status === 'fulfilled' && item.value) {
            const { course_id, course_code, course_name, results = [] } = item.value
            results.forEach((r) => {
              const sObj = sMap.get(r.student_id)
              rows.push({
                id: r.marks_id,
                student_id: r.student_id,
                student_name: r.student_name || sObj?.full_name || `Student #${r.student_id}`,
                roll_number: sObj?.roll_number || '—',
                course_id,
                course_code,
                course_name,
                exam_type: r.exam_type,
                total_marks: r.total_marks,
                obtained_marks: r.obtained_marks,
                percentage: r.percentage,
                grade: r.grade,
                exam_date: r.exam_date,
              })
            })
          }
        })
        rows.sort((a, b) => (b.exam_date || '').localeCompare(a.exam_date || ''))
        setAllRecords(rows)
      } else {
        setAllRecords([])
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load marks records.'))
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
        const data = await marksService.getByStudent(selectedStudentId)
        const sObj = studentMap.get(Number(selectedStudentId))
        const rows = (data?.results || []).map((r) => {
          const cObj = courseMap.get(r.course_id)
          return {
            id: r.marks_id,
            student_id: data.student_id,
            student_name: data.student_name,
            roll_number: sObj?.roll_number || '—',
            course_id: r.course_id,
            course_code: cObj?.course_code || `C#${r.course_id}`,
            course_name: cObj?.course_name || 'Unknown Course',
            exam_type: r.exam_type,
            total_marks: r.total_marks,
            obtained_marks: r.obtained_marks,
            percentage: r.percentage,
            grade: r.grade,
            exam_date: r.exam_date,
          }
        })
        rows.sort((a, b) => (b.exam_date || '').localeCompare(a.exam_date || ''))
        setModeRecords(rows)
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load student results.'))
        setModeRecords([])
      } finally {
        setModeLoading(false)
      }
    } else if (viewMode === 'course' && selectedCourseId) {
      setModeLoading(true)
      try {
        const data = await marksService.getByCourse(selectedCourseId)
        const rows = (data?.results || []).map((r) => {
          const sObj = studentMap.get(r.student_id)
          return {
            id: r.marks_id,
            student_id: r.student_id,
            student_name: r.student_name,
            roll_number: sObj?.roll_number || '—',
            course_id: data.course_id,
            course_code: data.course_code,
            course_name: data.course_name,
            exam_type: r.exam_type,
            total_marks: r.total_marks,
            obtained_marks: r.obtained_marks,
            percentage: r.percentage,
            grade: r.grade,
            exam_date: r.exam_date,
          }
        })
        rows.sort((a, b) => (b.exam_date || '').localeCompare(a.exam_date || ''))
        setModeRecords(rows)
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Failed to load course results.'))
        setModeRecords([])
      } finally {
        setModeLoading(false)
      }
    } else {
      setModeRecords([])
    }
  }, [viewMode, selectedStudentId, selectedCourseId, studentMap, courseMap, toast])

  useEffect(() => {
    const id = setTimeout(() => {
      loadByMode()
    }, 0)
    return () => clearTimeout(id)
  }, [loadByMode])

  useEffect(() => {
    if (!addOpen || !addForm.student_id) {
      return
    }
    let cancelled = false
    const id = setTimeout(() => {
      if (!cancelled) setLoadingEnrolled(true)
    }, 0)
    enrollmentService
      .getByStudent(addForm.student_id)
      .then((data) => {
        if (!cancelled) setEnrolledCourses(data?.enrolled_courses || [])
      })
      .catch(() => {
        if (!cancelled) setEnrolledCourses([])
      })
      .finally(() => {
        if (!cancelled) setLoadingEnrolled(false)
      })
    return () => {
      cancelled = true
      clearTimeout(id)
    }
  }, [addOpen, addForm.student_id])

  const examTypes = useMemo(() => {
    const base = viewMode === 'all' ? allRecords : modeRecords
    return Array.from(new Set(base.map((r) => r.exam_type).filter(Boolean))).sort()
  }, [viewMode, allRecords, modeRecords])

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
        r.exam_type?.toLowerCase().includes(q)
      const matchesGrade = !gradeFilter || r.grade === gradeFilter
      const matchesExam = !examTypeFilter || r.exam_type === examTypeFilter
      return matchesSearch && matchesGrade && matchesExam
    })
  }, [viewMode, allRecords, modeRecords, search, gradeFilter, examTypeFilter])

  const pagination = usePagination(filteredRecords, 10)

  const openAddModal = () => {
    setAddForm({
      student_id: selectedStudentId || '',
      course_id: '',
      exam_type: '',
      total_marks: '100',
      obtained_marks: '',
      exam_date: getTodayISO(),
    })
    setEnrolledCourses([])
    setAddError('')
    setAddOpen(true)
  }

  const handleAddSubmit = async (e) => {
    e.preventDefault()
    setAddError('')

    const total = Number(addForm.total_marks)
    const obtained = Number(addForm.obtained_marks)

    if (!addForm.student_id || !addForm.course_id) {
      setAddError('Please select both a student and an enrolled course.')
      return
    }
    if (addForm.exam_type.trim().length < 2 || addForm.exam_type.trim().length > 50) {
      setAddError('Exam type must be between 2 and 50 characters.')
      return
    }
    if (!Number.isInteger(total) || total <= 0) {
      setAddError('Total marks must be a positive whole number.')
      return
    }
    if (!Number.isInteger(obtained) || obtained < 0 || obtained > total) {
      setAddError('Obtained marks must be a whole number between 0 and total marks.')
      return
    }
    if (!addForm.exam_date) {
      setAddError('Exam date is required.')
      return
    }

    setSaving(true)
    try {
      await marksService.create({
        student_id: Number(addForm.student_id),
        course_id: Number(addForm.course_id),
        exam_type: addForm.exam_type.trim(),
        total_marks: total,
        obtained_marks: obtained,
        exam_date: addForm.exam_date,
      })
      toast.success('Marks added successfully.')
      setAddOpen(false)
      await loadAll()
      await loadByMode()
    } catch (err) {
      setAddError(getApiErrorMessage(err, 'Failed to add marks.'))
    } finally {
      setSaving(false)
    }
  }

  const openEditModal = (record) => {
    setEditingRecord(record)
    setEditForm({
      total_marks: String(record.total_marks),
      obtained_marks: String(record.obtained_marks),
      exam_date: record.exam_date,
    })
    setEditError('')
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    if (!editingRecord) return
    setEditError('')

    const total = Number(editForm.total_marks)
    const obtained = Number(editForm.obtained_marks)

    if (!Number.isInteger(total) || total <= 0) {
      setEditError('Total marks must be a positive whole number.')
      return
    }
    if (!Number.isInteger(obtained) || obtained < 0 || obtained > total) {
      setEditError('Obtained marks must be between 0 and total marks.')
      return
    }

    setUpdating(true)
    try {
      await marksService.update(editingRecord.id, {
        total_marks: total,
        obtained_marks: obtained,
        exam_date: editForm.exam_date,
      })
      toast.success('Marks updated successfully.')
      setEditingRecord(null)
      await loadAll()
      await loadByMode()
    } catch (err) {
      setEditError(getApiErrorMessage(err, 'Failed to update marks.'))
    } finally {
      setUpdating(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await marksService.remove(deleteTarget.id)
      toast.success('Marks record deleted.')
      setDeleteTarget(null)
      await loadAll()
      await loadByMode()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete marks record.'))
    } finally {
      setDeleting(false)
    }
  }

  const addPreview = previewGrade(addForm.obtained_marks, addForm.total_marks)
  const editPreview = previewGrade(editForm.obtained_marks, editForm.total_marks)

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
        <div className="min-w-[160px]">
          <p className="font-semibold text-slate-800 truncate">{row.course_name}</p>
          <p className="text-xs font-mono text-indigo-600">{row.course_code}</p>
        </div>
      ),
    },
    {
      key: 'exam_type',
      header: 'Exam Type',
      render: (row) => (
        <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
          {row.exam_type}
        </span>
      ),
    },
    {
      key: 'score',
      header: 'Score',
      align: 'center',
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {row.obtained_marks}{' '}
          <span className="font-normal text-slate-400">/ {row.total_marks}</span>
        </span>
      ),
    },
    {
      key: 'percentage',
      header: 'Percentage',
      align: 'center',
      render: (row) => (
        <span className="font-semibold text-slate-800">{row.percentage}%</span>
      ),
    },
    {
      key: 'grade',
      header: 'Grade',
      align: 'center',
      render: (row) => (
        <span
          className={`inline-flex items-center justify-center min-w-9 rounded-full px-2.5 py-0.5 text-xs font-bold ${getGradeBadgeClass(
            row.grade
          )}`}
        >
          {row.grade}
        </span>
      ),
    },
    {
      key: 'exam_date',
      header: 'Exam Date',
      render: (row) => (
        <span className="whitespace-nowrap text-slate-600">
          {formatDate(row.exam_date)}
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
            title="Edit marks"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEdit size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete marks"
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
        title="Marks & Results"
        description="Record examination marks with backend-calculated percentages and letter grades."
        badge={
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-blue-600/20">
            {allRecords.length} records
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer"
          >
            <FaPlus size={12} />
            Add Marks
          </button>
        }
      />

      {error && (
        <ErrorMessage
          title="Could not load marks"
          message={error}
          onRetry={loadAll}
        />
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Results', icon: FaChartBar },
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
            placeholder="Search student, course, or exam..."
            className={viewMode === 'all' ? 'xl:col-span-3' : 'xl:col-span-2'}
          />

          <SelectInput
            value={examTypeFilter}
            onChange={(e) => {
              setExamTypeFilter(e.target.value)
              pagination.resetPage()
            }}
            placeholder="All Exams"
            options={examTypes}
          />

          <SelectInput
            value={gradeFilter}
            onChange={(e) => {
              setGradeFilter(e.target.value)
              pagination.resetPage()
            }}
            placeholder="All Grades"
            options={['A+', 'A', 'B', 'C', 'D', 'F']}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={pagination.paginatedItems}
        loading={loading || modeLoading}
        emptyIcon={FaChartBar}
        emptyTitle={
          viewMode === 'student' && !selectedStudentId
            ? 'Select a student'
            : viewMode === 'course' && !selectedCourseId
            ? 'Select a course'
            : 'No exam results found'
        }
        emptyDescription={
          viewMode === 'student' && !selectedStudentId
            ? 'Choose a student to view all their recorded exam results.'
            : viewMode === 'course' && !selectedCourseId
            ? 'Choose a course to view all student results for that course.'
            : 'Add marks for enrolled students to display percentages and grades.'
        }
        pagination={{
          currentPage: pagination.currentPage,
          totalPages: pagination.totalPages,
          totalItems: pagination.totalItems,
          pageSize: pagination.pageSize,
          onPageChange: pagination.setCurrentPage,
        }}
      />

      {/* Add Marks Modal */}
      <Modal
        isOpen={addOpen}
        onClose={() => !saving && setAddOpen(false)}
        title="Add Examination Marks"
        subtitle="Only enrolled courses can receive marks."
        footer={
          <>
            <button
              type="button"
              disabled={saving}
              onClick={() => setAddOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-marks-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            >
              {saving && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              Save Marks
            </button>
          </>
        }
      >
        <form id="add-marks-form" onSubmit={handleAddSubmit} className="space-y-4">
          {addError && <ErrorMessage title="Could not save marks" message={addError} />}

          <SelectInput
            label="Student"
            name="student_id"
            value={addForm.student_id}
            onChange={(e) => {
              const nextStudentId = e.target.value
              setEnrolledCourses([])
              setAddForm((prev) => ({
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
            value={addForm.course_id}
            onChange={(e) =>
              setAddForm((prev) => ({ ...prev, course_id: e.target.value }))
            }
            disabled={!addForm.student_id || loadingEnrolled}
            placeholder={
              !addForm.student_id
                ? 'Select a student first'
                : loadingEnrolled
                ? 'Loading enrolled courses...'
                : enrolledCourses.length === 0
                ? 'No enrolled courses found'
                : 'Select an enrolled course'
            }
            options={enrolledCourses.map((c) => ({
              value: String(c.course_id),
              label: `${c.course_code} — ${c.course_name}`,
            }))}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Exam Type"
              name="exam_type"
              value={addForm.exam_type}
              onChange={(e) =>
                setAddForm((prev) => ({ ...prev, exam_type: e.target.value }))
              }
              placeholder="e.g. Midterm, Final"
              list="exam-type-suggestions"
              required
            />
            <datalist id="exam-type-suggestions">
              {EXAM_TYPES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>

            <FormInput
              label="Exam Date"
              name="exam_date"
              type="date"
              value={addForm.exam_date}
              onChange={(e) =>
                setAddForm((prev) => ({ ...prev, exam_date: e.target.value }))
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Total Marks"
              name="total_marks"
              type="number"
              min="1"
              step="1"
              value={addForm.total_marks}
              onChange={(e) =>
                setAddForm((prev) => ({ ...prev, total_marks: e.target.value }))
              }
              required
            />
            <FormInput
              label="Obtained Marks"
              name="obtained_marks"
              type="number"
              min="0"
              max={addForm.total_marks || undefined}
              step="1"
              value={addForm.obtained_marks}
              onChange={(e) =>
                setAddForm((prev) => ({ ...prev, obtained_marks: e.target.value }))
              }
              required
            />
          </div>

          {addPreview && (
            <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm">
              <span className="font-medium text-slate-600">Preview Result</span>
              <div className="flex items-center gap-2.5">
                <span className="font-bold text-slate-900">{addPreview.percentage}%</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getGradeBadgeClass(
                    addPreview.grade
                  )}`}
                >
                  {addPreview.grade}
                </span>
              </div>
            </div>
          )}
        </form>
      </Modal>

      {/* Edit Marks Modal */}
      <Modal
        isOpen={Boolean(editingRecord)}
        onClose={() => !updating && setEditingRecord(null)}
        title="Update Marks"
        subtitle={
          editingRecord
            ? `${editingRecord.student_name} • ${editingRecord.course_code} • ${editingRecord.exam_type}`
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
              form="edit-marks-form"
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
        <form id="edit-marks-form" onSubmit={handleEditSubmit} className="space-y-4">
          {editError && <ErrorMessage title="Update failed" message={editError} />}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormInput
              label="Total Marks"
              name="total_marks"
              type="number"
              min="1"
              step="1"
              value={editForm.total_marks}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, total_marks: e.target.value }))
              }
              required
            />
            <FormInput
              label="Obtained Marks"
              name="obtained_marks"
              type="number"
              min="0"
              max={editForm.total_marks || undefined}
              step="1"
              value={editForm.obtained_marks}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, obtained_marks: e.target.value }))
              }
              required
            />
          </div>

          <FormInput
            label="Exam Date"
            name="exam_date"
            type="date"
            value={editForm.exam_date}
            onChange={(e) =>
              setEditForm((prev) => ({ ...prev, exam_date: e.target.value }))
            }
            required
          />

          {editPreview && (
            <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm">
              <span className="font-medium text-slate-600">Updated Result</span>
              <div className="flex items-center gap-2.5">
                <span className="font-bold text-slate-900">{editPreview.percentage}%</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getGradeBadgeClass(
                    editPreview.grade
                  )}`}
                >
                  {editPreview.grade}
                </span>
              </div>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Marks Record"
        message={`Delete "${deleteTarget?.exam_type}" marks for "${deleteTarget?.student_name}" in "${deleteTarget?.course_code}"?`}
      />
    </div>
  )
}

function Marks() {
  return (
    <AdminGuard pageName="Marks & Results Management">
      <MarksContent />
    </AdminGuard>
  )
}

export default Marks
