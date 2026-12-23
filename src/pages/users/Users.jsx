import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  FaEdit,
  FaEye,
  FaEyeSlash,
  FaInfoCircle,
  FaPlus,
  FaTrash,
  FaUsers,
} from 'react-icons/fa'
import { userService } from '../../services/userService'
import { useAuth } from '../../context/AuthContext'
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
import { RoleBadge, StatusBadge } from '../../components/Badge'
import { EMAIL_REGEX, getApiErrorMessage, getInitials } from '../../utils/helpers'

const EMPTY_CREATE_FORM = {
  username: '',
  email: '',
  password: '',
}

const EMPTY_EDIT_FORM = {
  username: '',
  email: '',
  is_active: true,
}

function UsersContent() {
  const { user: currentUser } = useAuth()
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [users, setUsers] = useState([])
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
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState(EMPTY_CREATE_FORM)
  const [showPassword, setShowPassword] = useState(false)
  const [createErrors, setCreateErrors] = useState({})
  const [createSubmitError, setCreateSubmitError] = useState('')
  const [creating, setCreating] = useState(false)

  // Edit Modal
  const [editingUser, setEditingUser] = useState(null)
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM)
  const [editErrors, setEditErrors] = useState({})
  const [editSubmitError, setEditSubmitError] = useState('')
  const [updating, setUpdating] = useState(false)

  // Details & Delete
  const [detailUser, setDetailUser] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await userService.getAll()
      setUsers(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load users.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = setTimeout(() => {
      fetchUsers()
    }, 0)
    return () => clearTimeout(id)
  }, [fetchUsers])

  const roles = useMemo(() => {
    const set = new Set(users.map((u) => u.role).filter(Boolean))
    return Array.from(set).sort()
  }, [users])

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q)
      const matchesRole = !roleFilter || u.role === roleFilter
      const matchesStatus =
        !statusFilter || (statusFilter === 'active' ? u.is_active : !u.is_active)
      return matchesSearch && matchesRole && matchesStatus
    })
  }, [users, search, roleFilter, statusFilter])

  const pagination = usePagination(filteredUsers, 8)

  const openCreateModal = () => {
    setCreateForm(EMPTY_CREATE_FORM)
    setCreateErrors({})
    setCreateSubmitError('')
    setShowPassword(false)
    setCreateOpen(true)
  }

  const openEditModal = (user) => {
    setEditingUser(user)
    setEditForm({
      username: user.username || '',
      email: user.email || '',
      is_active: Boolean(user.is_active),
    })
    setEditErrors({})
    setEditSubmitError('')
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setCreateSubmitError('')
    const errors = {}
    if (createForm.username.trim().length < 3 || createForm.username.trim().length > 50) {
      errors.username = 'Username must be between 3 and 50 characters.'
    }
    if (!EMAIL_REGEX.test(createForm.email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }
    if (createForm.password.length < 8 || createForm.password.length > 100) {
      errors.password = 'Password must be between 8 and 100 characters.'
    }
    setCreateErrors(errors)
    if (Object.keys(errors).length > 0) return

    setCreating(true)
    try {
      await userService.create({
        username: createForm.username.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
      })
      toast.success('User account created (default role: student).')
      setCreateOpen(false)
      await fetchUsers()
    } catch (err) {
      setCreateSubmitError(getApiErrorMessage(err, 'Failed to create user.'))
    } finally {
      setCreating(false)
    }
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!editingUser) return
    setEditSubmitError('')
    const errors = {}
    if (editForm.username.trim().length < 3 || editForm.username.trim().length > 50) {
      errors.username = 'Username must be between 3 and 50 characters.'
    }
    if (!EMAIL_REGEX.test(editForm.email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }
    setEditErrors(errors)
    if (Object.keys(errors).length > 0) return

    setUpdating(true)
    try {
      await userService.update(editingUser.id, {
        username: editForm.username.trim(),
        email: editForm.email.trim(),
        is_active: Boolean(editForm.is_active),
      })
      toast.success('User updated successfully.')
      setEditingUser(null)
      await fetchUsers()
    } catch (err) {
      setEditSubmitError(getApiErrorMessage(err, 'Failed to update user.'))
    } finally {
      setUpdating(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await userService.remove(deleteTarget.id)
      toast.success(`User "${deleteTarget.username}" deleted.`)
      setDeleteTarget(null)
      await fetchUsers()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to delete user.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns = [
    {
      key: 'username',
      header: 'User',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f2342] text-white text-xs font-bold">
            {getInitials(row.username)}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">
              {row.username}
              {row.id === currentUser?.id && (
                <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                  You
                </span>
              )}
            </p>
            <p className="text-xs text-slate-500 truncate">{row.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'id',
      header: 'User ID',
      render: (row) => <span className="font-mono text-xs text-slate-600">#{row.id}</span>,
    },
    {
      key: 'role',
      header: 'Role',
      align: 'center',
      render: (row) => <RoleBadge role={row.role} />,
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
            onClick={() => setDetailUser(row)}
            title="View details"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEye size={14} />
          </button>
          <button
            type="button"
            onClick={() => openEditModal(row)}
            title="Edit user"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
          >
            <FaEdit size={14} />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Delete user"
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
        title="User Management"
        description="Manage registered accounts, view assigned roles, and control account status."
        badge={
          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {users.length} users
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition cursor-pointer"
          >
            <FaPlus size={12} />
            Create User
          </button>
        }
      />

      {error && (
        <ErrorMessage
          title="Could not load users"
          message={error}
          onRetry={fetchUsers}
        />
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 flex flex-col md:flex-row gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val)
            pagination.resetPage()
          }}
          placeholder="Search by username, email, or role..."
          className="flex-1"
        />
        <div className="flex flex-col sm:flex-row gap-3 md:w-auto">
          <SelectInput
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value)
              pagination.resetPage()
            }}
            placeholder="All Roles"
            options={roles.map((r) => ({
              value: r,
              label: r.charAt(0).toUpperCase() + r.slice(1),
            }))}
            className="sm:w-40"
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
        emptyIcon={FaUsers}
        emptyTitle="No users found"
        emptyDescription="No accounts match the current search or filter criteria."
        pagination={{
          currentPage: pagination.currentPage,
          totalPages: pagination.totalPages,
          totalItems: pagination.totalItems,
          pageSize: pagination.pageSize,
          onPageChange: pagination.setCurrentPage,
        }}
      />

      {/* Create User Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        title="Create New User"
        subtitle="Calls POST /users/register"
        footer={
          <>
            <button
              type="button"
              disabled={creating}
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-user-form"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition cursor-pointer disabled:opacity-60"
            >
              {creating && (
                <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              )}
              Create User
            </button>
          </>
        }
      >
        <form id="create-user-form" onSubmit={handleCreate} className="space-y-4" noValidate>
          <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 text-xs text-blue-800">
            <FaInfoCircle className="shrink-0 mt-0.5" size={14} />
            <p>
              The backend registration schema accepts username, email, and password
              and automatically assigns the default <span className="font-semibold">student</span> role.
            </p>
          </div>

          {createSubmitError && (
            <ErrorMessage title="Creation failed" message={createSubmitError} />
          )}

          <FormInput
            label="Username"
            name="username"
            value={createForm.username}
            onChange={(e) => {
              setCreateForm((prev) => ({ ...prev, username: e.target.value }))
              setCreateErrors((prev) => ({ ...prev, username: '' }))
            }}
            placeholder="e.g. sara_ali"
            error={createErrors.username}
            required
          />

          <FormInput
            label="Email Address"
            name="email"
            type="email"
            value={createForm.email}
            onChange={(e) => {
              setCreateForm((prev) => ({ ...prev, email: e.target.value }))
              setCreateErrors((prev) => ({ ...prev, email: '' }))
            }}
            placeholder="sara@university.edu"
            error={createErrors.email}
            required
          />

          <FormInput
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            value={createForm.password}
            onChange={(e) => {
              setCreateForm((prev) => ({ ...prev, password: e.target.value }))
              setCreateErrors((prev) => ({ ...prev, password: '' }))
            }}
            placeholder="Minimum 8 characters"
            error={createErrors.password}
            required
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
              </button>
            }
          />
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        isOpen={Boolean(editingUser)}
        onClose={() => !updating && setEditingUser(null)}
        title="Edit User"
        subtitle={editingUser ? `Updating ${editingUser.username}` : ''}
        footer={
          <>
            <button
              type="button"
              disabled={updating}
              onClick={() => setEditingUser(null)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-user-form"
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
        <form id="edit-user-form" onSubmit={handleUpdate} className="space-y-4" noValidate>
          {editSubmitError && (
            <ErrorMessage title="Update failed" message={editSubmitError} />
          )}

          <FormInput
            label="Username"
            name="username"
            value={editForm.username}
            onChange={(e) => {
              setEditForm((prev) => ({ ...prev, username: e.target.value }))
              setEditErrors((prev) => ({ ...prev, username: '' }))
            }}
            error={editErrors.username}
            required
          />

          <FormInput
            label="Email Address"
            name="email"
            type="email"
            value={editForm.email}
            onChange={(e) => {
              setEditForm((prev) => ({ ...prev, email: e.target.value }))
              setEditErrors((prev) => ({ ...prev, email: '' }))
            }}
            error={editErrors.email}
            required
          />

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Assigned Role</p>
              <p className="text-[11px] text-slate-400">
                Not editable via backend UserUpdate schema
              </p>
            </div>
            <RoleBadge role={editingUser?.role} />
          </div>

          <label className="flex items-center gap-2.5 pt-1 text-sm font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={editForm.is_active}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, is_active: e.target.checked }))
              }
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
            Account is active
          </label>
        </form>
      </Modal>

      {/* Details Modal */}
      <Modal
        isOpen={Boolean(detailUser)}
        onClose={() => setDetailUser(null)}
        title="User Profile"
        subtitle={`Account #${detailUser?.id}`}
        footer={
          <button
            type="button"
            onClick={() => setDetailUser(null)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            Close
          </button>
        }
      >
        {detailUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0f2342] text-white text-lg font-bold">
                {getInitials(detailUser.username)}
              </div>
              <div>
                <h4 className="text-lg font-bold text-slate-900">{detailUser.username}</h4>
                <p className="text-sm text-slate-500">{detailUser.email}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <RoleBadge role={detailUser.role} />
                  <StatusBadge active={detailUser.is_active} />
                </div>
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
        title="Delete User"
        message={
          deleteTarget?.id === currentUser?.id
            ? `Warning: You are deleting your own active account ("${deleteTarget?.username}"). You will lose access once your session ends or refreshes.`
            : `Are you sure you want to delete user "${deleteTarget?.username}" (${deleteTarget?.email})? This action cannot be undone.`
        }
      />
    </div>
  )
}

function Users() {
  return (
    <AdminGuard pageName="User Management">
      <UsersContent />
    </AdminGuard>
  )
}

export default Users
