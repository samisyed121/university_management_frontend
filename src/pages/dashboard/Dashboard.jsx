import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  FaArrowRight,
  FaBook,
  FaCalendarCheck,
  FaChalkboardTeacher,
  FaChartLine,
  FaClipboardList,
  FaRedo,
  FaShieldAlt,
  FaUserGraduate,
  FaUsers,
} from 'react-icons/fa'
import { useAuth } from '../../context/AuthContext'
import { dashboardService } from '../../services/dashboardService'
import { studentService } from '../../services/studentService'
import { enrollmentService } from '../../services/enrollmentService'
import StatCard from '../../components/StatCard'
import PageHeader from '../../components/PageHeader'
import ErrorMessage from '../../components/ErrorMessage'
import EmptyState from '../../components/EmptyState'
import LoadingSpinner from '../../components/LoadingSpinner'
import { RoleBadge, StatusBadge } from '../../components/Badge'
import { formatNumber, getApiErrorMessage, getInitials } from '../../utils/helpers'

function AttendanceDonutChart({ present = 0, absent = 0, late = 0, percentage = 0 }) {
  const total = present + absent + late
  const radius = 58
  const strokeWidth = 14
  const circumference = 2 * Math.PI * radius

  const segments = [
    { label: 'Present', value: present, color: '#10b981', dot: 'bg-emerald-500' },
    { label: 'Absent', value: absent, color: '#f43f5e', dot: 'bg-rose-500' },
    { label: 'Late', value: late, color: '#f59e0b', dot: 'bg-amber-500' },
  ]

  let cumulativeOffset = 0

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.value === 0) return null
              const segLen = (seg.value / total) * circumference
              const offset = -cumulativeOffset
              cumulativeOffset += segLen
              return (
                <circle
                  key={seg.label}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${segLen} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="butt"
                  className="transition-all duration-500"
                />
              )
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-slate-900">
            {total > 0 ? `${percentage}%` : '—'}
          </span>
          <span className="text-[11px] font-medium text-slate-500">Present Rate</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-3">
        {segments.map((seg) => {
          const share = total > 0 ? Math.round((seg.value / total) * 100) : 0
          return (
            <div key={seg.label}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="inline-flex items-center gap-2 font-medium text-slate-700">
                  <span className={`h-2.5 w-2.5 rounded-full ${seg.dot}`} />
                  {seg.label}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatNumber(seg.value)}{' '}
                  <span className="text-xs font-normal text-slate-400">({share}%)</span>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${share}%`, backgroundColor: seg.color }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Dashboard() {
  const { user, isAdmin } = useAuth()
  const [stats, setStats] = useState(null)
  const [recentStudents, setRecentStudents] = useState([])
  const [recentEnrollments, setRecentEnrollments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboard = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const [statsData, studentsData] = await Promise.all([
        dashboardService.getStatistics(),
        studentService.getAll(),
      ])

      setStats(statsData)

      const sortedStudents = [...(studentsData || [])].sort((a, b) => b.id - a.id)
      const latestStudents = sortedStudents.slice(0, 5)
      setRecentStudents(latestStudents)

      if (sortedStudents.length > 0) {
        const sample = sortedStudents.slice(0, 8)
        const enrollmentResponses = await Promise.allSettled(
          sample.map((student) => enrollmentService.getByStudent(student.id))
        )

        const links = []
        enrollmentResponses.forEach((result) => {
          if (result.status === 'fulfilled' && result.value) {
            const { student_id, student_name, enrolled_courses = [] } = result.value
            enrolled_courses.forEach((course) => {
              links.push({
                key: `${student_id}-${course.course_id}`,
                student_id,
                student_name,
                course_id: course.course_id,
                course_code: course.course_code,
                course_name: course.course_name,
                credit_hours: course.credit_hours,
              })
            })
          }
        })
        setRecentEnrollments(links.slice(0, 6))
      } else {
        setRecentEnrollments([])
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard statistics.'))
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    const id = setTimeout(() => {
      fetchDashboard()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchDashboard])

  if (!isAdmin) {
    return (
      <div className="max-w-3xl animate-fade-in">
        <PageHeader
          title={`Welcome, ${user?.username || 'User'}`}
          description="Your account profile retrieved from the University Management System."
        />
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0f2342] text-white text-lg font-bold">
              {getInitials(user?.username)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-xl font-bold text-slate-900">{user?.username}</h3>
                <RoleBadge role={user?.role} />
                <StatusBadge active={user?.is_active} />
              </div>
              <p className="text-sm text-slate-500 mt-1">{user?.email}</p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
            <FaShieldAlt className="text-amber-600 mt-0.5 shrink-0" size={16} />
            <div className="text-sm text-amber-900">
              <p className="font-semibold">Limited Access Account</p>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                Dashboard statistics and management modules are restricted to
                administrator accounts by the backend API. Contact an administrator
                to request elevated access.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const totalExams = stats?.total_marks_records || 0
  const passedExams = stats?.passed_exams || 0
  const failedExams = stats?.failed_exams || 0
  const passRate = totalExams > 0 ? Math.round((passedExams / totalExams) * 100) : 0

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Dashboard Overview"
        description={`Welcome back, ${user?.username}. Here is the live summary from your FastAPI backend.`}
        actions={
          <button
            type="button"
            onClick={fetchDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
          >
            <FaRedo size={12} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        }
      />

      {error && (
        <ErrorMessage
          title="Unable to load dashboard data"
          message={error}
          onRetry={fetchDashboard}
        />
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="Total Students"
          value={formatNumber(stats?.total_students)}
          subtitle="Registered in database"
          icon={FaUserGraduate}
          iconBg="bg-blue-50 text-blue-600"
          accentBar="bg-blue-600"
          loading={loading}
        />
        <StatCard
          title="Total Teachers"
          value={formatNumber(stats?.total_teachers)}
          subtitle="Active faculty profiles"
          icon={FaChalkboardTeacher}
          iconBg="bg-emerald-50 text-emerald-600"
          accentBar="bg-emerald-600"
          loading={loading}
        />
        <StatCard
          title="Total Courses"
          value={formatNumber(stats?.total_courses)}
          subtitle="Available course catalog"
          icon={FaBook}
          iconBg="bg-indigo-50 text-indigo-600"
          accentBar="bg-indigo-600"
          loading={loading}
        />
        <StatCard
          title="Total Enrollments"
          value={formatNumber(stats?.total_enrollments)}
          subtitle="Student-course pairings"
          icon={FaClipboardList}
          iconBg="bg-amber-50 text-amber-600"
          accentBar="bg-amber-500"
          loading={loading}
        />
      </div>

      {/* Secondary KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0f2342]">
            <FaUsers size={18} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              System Users
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">
              {loading ? '—' : formatNumber(stats?.total_users)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <FaCalendarCheck size={18} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Attendance Rate
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">
              {loading
                ? '—'
                : stats?.total_attendance_records > 0
                ? `${stats.attendance_percentage}%`
                : '0%'}
            </p>
            <p className="text-xs text-slate-400">
              {formatNumber(stats?.total_attendance_records)} total records
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <FaChartLine size={18} />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Average Marks
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">
              {loading
                ? '—'
                : stats?.total_marks_records > 0
                ? `${stats.average_marks_percentage}%`
                : '0%'}
            </p>
            <p className="text-xs text-slate-400">
              {formatNumber(stats?.total_marks_records)} exam records
            </p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Overview */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Attendance Overview
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribution across Present, Absent, and Late records
              </p>
            </div>
            <Link
              to="/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Manage <FaArrowRight size={10} />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading attendance chart..." />
          ) : (stats?.total_attendance_records || 0) === 0 ? (
            <EmptyState
              icon={FaCalendarCheck}
              title="No attendance records yet"
              description="Mark student attendance to see live distribution metrics here."
              className="py-8"
            />
          ) : (
            <AttendanceDonutChart
              present={stats.total_present}
              absent={stats.total_absent}
              late={stats.total_late}
              percentage={stats.attendance_percentage}
            />
          )}
        </section>

        {/* Academic Results Summary */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Exam Results Summary
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pass/fail breakdown (pass threshold: 50%)
              </p>
            </div>
            <Link
              to="/marks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View Marks <FaArrowRight size={10} />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading exam analytics..." />
          ) : totalExams === 0 ? (
            <EmptyState
              icon={FaChartLine}
              title="No marks recorded yet"
              description="Add examination marks to view pass rates and overall performance."
              className="py-8"
            />
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5 text-center">
                  <p className="text-xs font-medium text-slate-500">Total Marks</p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {formatNumber(stats.total_obtained_marks)}
                    <span className="text-xs font-normal text-slate-400">
                      /{formatNumber(stats.total_maximum_marks)}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 text-center">
                  <p className="text-xs font-medium text-emerald-700">Passed</p>
                  <p className="mt-1 text-lg font-bold text-emerald-700">
                    {formatNumber(passedExams)}
                  </p>
                </div>
                <div className="rounded-xl bg-rose-50 border border-rose-100 p-3.5 text-center">
                  <p className="text-xs font-medium text-rose-700">Failed</p>
                  <p className="mt-1 text-lg font-bold text-rose-700">
                    {formatNumber(failedExams)}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                  <span className="text-slate-600">Overall Pass Rate</span>
                  <span className="text-slate-900">{passRate}%</span>
                </div>
                <div className="flex h-3.5 w-full rounded-full overflow-hidden bg-slate-100">
                  <div
                    className="bg-emerald-500 transition-all duration-500"
                    style={{ width: `${passRate}%` }}
                  />
                  <div
                    className="bg-rose-500 transition-all duration-500"
                    style={{ width: `${100 - passRate}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Passed: {passRate}%</span>
                  <span>Failed: {100 - passRate}%</span>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Recent Students & Recent Enrollments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Students */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Recent Students</h3>
              <p className="text-xs text-slate-500">Latest added student records</p>
            </div>
            <Link
              to="/students"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View All <FaArrowRight size={10} />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading students..." />
          ) : recentStudents.length === 0 ? (
            <EmptyState
              icon={FaUserGraduate}
              title="No students registered"
              description="Add students from the Students module to see them listed here."
              className="py-10"
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentStudents.map((student) => (
                <div
                  key={student.id}
                  className="flex items-center gap-3.5 px-6 py-3.5 hover:bg-slate-50/70 transition"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 text-xs font-bold">
                    {getInitials(student.full_name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {student.full_name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {student.roll_number} • {student.department} (Sem {student.semester})
                    </p>
                  </div>
                  <StatusBadge active={student.is_active} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Enrollments */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Active Enrollments
              </h3>
              <p className="text-xs text-slate-500">
                Enrolled courses for the latest students
              </p>
            </div>
            <Link
              to="/enrollments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Manage <FaArrowRight size={10} />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading enrollments..." />
          ) : recentEnrollments.length === 0 ? (
            <EmptyState
              icon={FaClipboardList}
              title="No enrollments found"
              description="Enroll students into courses to inspect active registrations here."
              className="py-10"
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentEnrollments.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-3.5 px-6 py-3.5 hover:bg-slate-50/70 transition"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                    <FaBook size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.student_name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {item.course_code} — {item.course_name}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {item.credit_hours} Cr
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default Dashboard
