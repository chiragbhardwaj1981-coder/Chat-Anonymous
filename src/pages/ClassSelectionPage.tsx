import { useEffect, useState } from 'react'
import {
  ArrowRight,
  LoaderCircle,
  Plus,
  ShieldCheck,
  UsersRound,
} from 'lucide-react'
import { LogOut } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { getAuthErrorMessage } from '../features/auth/utils/authErrors'
import {
  classService,
  type JoinedClass,
} from '../features/classes/services/classService'

export function ClassSelectionPage() {
  const navigate = useNavigate()
  const [classes, setClasses] = useState<JoinedClass[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [leavingId, setLeavingId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    classService
      .getMyClasses()
      .then((data) => {
        if (active) {
          setClasses(data)
          setLoading(false)
        }
      })
      .catch((caughtError: unknown) => {
        if (active) {
          setError(getAuthErrorMessage(caughtError))
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle
          className="animate-spin text-blue-400"
          aria-label="Loading classes"
        />
      </div>
    )
  }

  async function leaveClass(classId: string, className: string) {
    if (
      !window.confirm(
        `Leave "${className}"? You will need the invite code to join again.`,
      )
    ) {
      return
    }
    setLeavingId(classId)
    setError(null)
    try {
      await classService.leaveClass(classId)
      setClasses((current) =>
        current.filter((item) => item.class_id !== classId),
      )
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setLeavingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
            Your classes
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Choose a class
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
            Select a joined class to enter its community feed, or join another
            class with an invite code.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link to="/join">
            <Button variant="secondary" className="w-full sm:w-auto">
              <Plus size={17} aria-hidden="true" />
              Join class
            </Button>
          </Link>
          <Link to="/admin/classes">
            <Button className="w-full sm:w-auto">
              <ShieldCheck size={17} aria-hidden="true" />
              Manage classes
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-500/[0.08] px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {classes.length === 0 ? (
        <Card className="mt-8 p-6 text-center sm:p-10">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-500/10 text-blue-300">
            <UsersRound size={26} aria-hidden="true" />
          </div>
          <h2 className="mt-5 text-xl font-semibold text-white">
            No classes joined yet
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
            Enter your class invite code to join, or create a class if you are
            setting up a community.
          </p>
          <Link to="/join">
            <Button className="mt-6">
              <Plus size={17} aria-hidden="true" />
              Join with invite code
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {classes.map((item) => (
            <div
              key={item.class_id}
              className="group rounded-2xl border border-white/[0.08] bg-white/[0.045] p-5 shadow-xl shadow-black/20"
            >
              <button
                type="button"
                onClick={() =>
                  navigate('/feed', {
                    state: { classId: item.class_id, className: item.name },
                  })
                }
                className="w-full text-left transition hover:text-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
              <div className="flex items-start justify-between gap-4">
                <div className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-violet-500/30 to-blue-500/30 text-blue-200">
                  <UsersRound size={21} aria-hidden="true" />
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider ${
                  item.role === 'admin'
                    ? 'border-violet-400/30 bg-violet-500/[0.1] text-violet-200'
                    : 'border-white/[0.08] text-slate-400'
                }`}>
                  {item.role === 'admin' ? 'Admin' : 'Member'}
                </span>
              </div>
              <h2 className="mt-5 text-lg font-semibold text-white group-hover:text-blue-200">
                {item.name}
              </h2>
              <p className="mt-2 text-xs text-slate-500">
                {item.status === 'archived' ? 'Archived class' : 'Active class'}
              </p>
              <div className="mt-5 flex items-center gap-2 text-sm font-medium text-blue-300">
                Enter class
                <ArrowRight size={16} aria-hidden="true" />
              </div>
              </button>
              {item.role === 'member' && (
                <button
                  type="button"
                  onClick={() => void leaveClass(item.class_id, item.name)}
                  disabled={leavingId === item.class_id}
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs text-red-300 hover:bg-red-500/[0.08] disabled:opacity-50"
                >
                  <LogOut size={15} aria-hidden="true" />
                  {leavingId === item.class_id ? 'Leaving...' : 'Leave class'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
