'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { getUser, clearSession } from '@/lib/auth-client'
import styles from './patient.module.css'

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [controlStimulusEnabled, setControlStimulusEnabled] = useState(false)

  useEffect(() => {
    const user = getUser()
    if (!user) {
      router.replace('/login')
    } else if (user.role !== 'patient') {
      router.replace('/counselor/patients')
    } else {
      fetch('/api/patient/info', { headers: { 'x-user-id': user.id, 'x-user-role': user.role } })
        .then((r) => r.json())
        .then((d) => { if (d.controlStimulusEnabled) setControlStimulusEnabled(true) })
        .catch(() => {})
    }
  }, [router])

  useEffect(() => { setMenuOpen(false) }, [pathname])

  const handleLogout = () => {
    clearSession()
    router.replace('/login')
  }

  const links = [
    { href: '/patient/good-things', label: '良かったこと', active: pathname === '/patient/good-things' },
    ...(controlStimulusEnabled ? [{ href: '/patient/control-stimulus', label: '制御刺激', active: pathname === '/patient/control-stimulus' }] : []),
    { href: '/patient/behavior', label: '行動の記録', active: pathname.startsWith('/patient/behavior') },
    { href: '/patient/tests', label: 'テスト', active: pathname.startsWith('/patient/tests') },
    { href: '/patient/chat', label: 'チャット', active: pathname === '/patient/chat' },
    { href: '/patient/groups', label: 'グループ', active: pathname.startsWith('/patient/groups') || pathname.startsWith('/patient/group-chat') },
    { href: '/patient/mypage', label: 'マイページ', active: pathname === '/patient/mypage' },
  ]

  return (
    <div className={styles.wrapper}>
      <nav className={styles.nav}>
        <Link href="/patient/todo" className={styles.brand}>MindNature</Link>
        <div className={styles.links}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={l.active ? styles.active : styles.link}>{l.label}</Link>
          ))}
        </div>
        <button onClick={handleLogout} className={styles.logout}>ログアウト</button>
        <button className={styles.hamburger} onClick={() => setMenuOpen((o) => !o)} aria-label="メニュー">
          <span /><span /><span />
        </button>
      </nav>

      <div className={`${styles.mobileMenu} ${menuOpen ? styles.open : ''}`}>
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={l.active ? styles.active : ''}>{l.label}</Link>
        ))}
        <button onClick={handleLogout} className={styles.mobileLogout}>ログアウト</button>
      </div>

      <main className={styles.main}>{children}</main>
    </div>
  )
}
