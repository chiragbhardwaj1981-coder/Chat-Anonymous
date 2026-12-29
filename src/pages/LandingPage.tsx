import {
  ArrowRight,
  EyeOff,
  MessageCircleHeart,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { PrivacyNotice } from '../components/ui/PrivacyNotice'

const features = [
  {
    icon: EyeOff,
    title: 'Anonymous by design',
    text: 'Use an anonymous username instead of your real name.',
  },
  {
    icon: UsersRound,
    title: 'Class-centered',
    text: 'Join through a class invite code and stay with your classmates.',
  },
  {
    icon: MessageCircleHeart,
    title: 'Speak and respond',
    text: 'Share messages, suggestions, and replies in one common feed.',
  },
]

export function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-20 size-72 rounded-full bg-violet-600/20 blur-[90px]" />
          <div className="absolute right-0 top-0 size-80 rounded-full bg-blue-600/15 blur-[100px]" />
        </div>
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:px-8 lg:py-28">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-3 py-1.5 text-xs font-medium text-violet-200">
              <Sparkles size={14} aria-hidden="true" />
              A calmer space for class conversations
            </div>
            <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Say what matters.
              <span className="block bg-gradient-to-r from-violet-300 via-blue-300 to-cyan-300 bg-clip-text text-transparent">
                Stay anonymous.
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
              Anonymous Class gives classmates a focused, respectful place to share
              ideas, ask questions, and suggest improvements without putting real
              names on every post.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/feed">
                <Button className="w-full sm:w-auto">
                  Start chatting anonymously
                  <ArrowRight size={18} aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/classes">
                <Button variant="secondary" className="w-full sm:w-auto">
                  Choose a class
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              No real name required. Use an anonymous username.
            </p>
          </div>
          <Card className="relative p-5 sm:p-7">
            <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent" />
            <div className="flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-xl bg-violet-500/15 text-violet-300">
                <ShieldCheck size={23} aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Class community preview</p>
                <p className="text-xs text-slate-500">Designed for mobile and desktop</p>
              </div>
            </div>
            <div className="mt-6 space-y-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="rounded-xl border border-white/[0.06] bg-slate-950/40 p-4">
                  <div className="flex items-center gap-3">
                    <div className="size-8 rounded-full bg-gradient-to-br from-violet-500/40 to-blue-500/40" />
                    <div className="space-y-1.5">
                      <div className="h-2 w-24 rounded bg-slate-700/70" />
                      <div className="h-1.5 w-16 rounded bg-slate-800" />
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="h-2 w-full rounded bg-slate-800/80" />
                    <div className="h-2 w-4/5 rounded bg-slate-800/80" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>
      <footer className="border-t border-white/[0.06] px-4 py-7 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>Anonymous Class — anonymous usernames for class communities.</p>
        </div>
      </footer>
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <Card key={title} className="p-5 sm:p-6">
              <div className="grid size-10 place-items-center rounded-xl bg-blue-500/10 text-blue-300">
                <Icon size={21} aria-hidden="true" />
              </div>
              <h2 className="mt-5 text-lg font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
            </Card>
          ))}
        </div>
        <div className="mt-8">
          <PrivacyNotice />
        </div>
      </section>
    </>
  )
}
