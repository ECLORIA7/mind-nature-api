'use client'

import { useEffect, useState, useCallback } from 'react'
import { apiFetch } from '@/lib/auth-client'

const INSTRUCTION = `制御刺激のやり方

あなたの制御刺激

私は今　　（手のひらを胸に当てる）

お酒を　　（胸の前で親指を出して拳（こぶし）を握る）

飲めない　（拳の中に親指を入れる）

大丈夫　　（拳の中に親指を入れたまま再度握りしめる）


制御刺激の期間中は１日に２０回行います。

制御刺激の感覚は２０分以上開けてください。

制御刺激をしたら２０分間はお酒に関する情報になるべく触れないように気をつけてください。`

const DESCRIPTION = `制御刺激に関する説明

１、嗜癖（しへき）行動を抑制（よくせい）する制御刺激は事実の反復

あなたは、過去に日常の中で、お酒を見たり、それに関して聞いたりした後に、飲酒をしました。その事実を反復しました。その一連の行動を反復したのでお酒を飲みたいのです。
この訓練では目を開けて前にある風景や物を見て、自分用の刺激を出して、その後にお酒を飲まない事実を反復します。
その事実の反復により、自分用の刺激とお酒を飲めない神経活動が結びつきます。また、日常生活からの刺激もお酒を飲めない神経活動が結びつきます。
つまり、この訓練の目的の一つは、自分用の制御刺激をお酒を飲めない神経活動が始まる信号にすることなのです。社会内でお酒が飲みたくなっても、自分用の刺激をするだけで欲求は治ります。また、生活の中の見えるものが、お酒を飲む反射を刺激しないものになるので、生活環境が平安なものになります。

２、制御刺激の言葉と動作
制御刺激にする自分用の刺激は動作と言葉で、例えば次のように、自分には特殊で、しかし簡単で、他人にとっては目立たず、数秒で終わるものにします。

「私は今」でいずれかの手のひらを胸に当てる。
「○○は」で、その手を胸から外して、親指を外にして拳（こぶし）にする。
「飲めない（やれない・吸えない）、大丈夫」で、その手で親指を中にして拳（こぶし）にする。

自分用の制御刺激を担当のカウンセラーと決めてください。

３、頻度、回数、欲求との関係
制御刺激をしたら、次の制御刺激まで20分以上は開けてください。
回数は制御刺激ステージでは一日に20回以上を目標に行ってください。
制御刺激は、欲求があっても、なくても、してください。

４、制御刺激の直後に遭遇した刺激や生じた欲求への対応
制御刺激を行い、その後、20分以内に欲求が出たり、関連する情報に触れたりした時は、制御刺激はせずに、今は飲めない・やれないということを確認します。

５、制御刺激をする場所あるいは状況
制御刺激は通常生活するすべての空間で、及びすべての状況で行うようにしてください。場所は、寝室、トイレ、風呂、居間、廊下、台所などです。状況としては、誰かと雑談している時、歩いている時、食事をしている時、横になっている時、などです。

６、作業回数の記載と累積
制御刺激の実施回数を数えるために、作業回数をプログラムに入力してください。1回1回入力しなくてもよいです。入力するのは、例えば、起床時、毎食後、消灯時などにして一日に4回ほどにまとめるのがよいでしょう。`

type Stats = {
  enabled: boolean
  stimulus_phrase: string
  today: number
  week: number
  month: number
  total: number
  calendar: { record_date: string; count: number }[]
}

type Addiction = { addiction_id: number; addictions: { name: string } }

export default function ControlStimulusPage() {
  const [addictions, setAddictions] = useState<Addiction[]>([])
  const [selectedAddicId, setSelectedAddicId] = useState<number | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [addCount, setAddCount] = useState(1)
  const [saving, setSaving] = useState(false)
  const [instructionOpen, setInstructionOpen] = useState(false)
  const [descOpen, setDescOpen] = useState(false)
  const [calYear, setCalYear] = useState(new Date().getFullYear())
  const [calMonth, setCalMonth] = useState(new Date().getMonth() + 1)

  const loadAddictions = async () => {
    const r = await apiFetch('/patient/info')
    const d = await r.json()
    const list: Addiction[] = d.addictions ?? []
    setAddictions(list)
    if (list.length > 0 && selectedAddicId === null) {
      setSelectedAddicId(list[0].addiction_id)
    }
  }

  const loadStats = useCallback(async (addictionId: number) => {
    setLoading(true)
    const r = await apiFetch(`/patient/control-stimulus?addiction_id=${addictionId}`)
    const d = await r.json()
    setStats(d)
    setLoading(false)
  }, [])

  useEffect(() => { loadAddictions() }, [])

  useEffect(() => {
    if (selectedAddicId !== null) {
      loadStats(selectedAddicId)
    }
  }, [selectedAddicId, loadStats])

  const handleAdd = async () => {
    if (!selectedAddicId || saving) return
    setSaving(true)
    await apiFetch('/patient/control-stimulus', {
      method: 'POST',
      body: JSON.stringify({ addiction_id: selectedAddicId, add: addCount }),
    })
    await loadStats(selectedAddicId)
    setSaving(false)
  }

  // カレンダー表示用データ生成
  const buildCalendar = () => {
    const countMap: Record<string, number> = {}
    if (stats?.calendar) {
      stats.calendar.forEach((r) => { countMap[r.record_date] = r.count })
    }
    const firstDay = new Date(calYear, calMonth - 1, 1).getDay()
    const daysInMonth = new Date(calYear, calMonth, 0).getDate()
    const today = new Date().toLocaleDateString('sv-SE')
    const cells: { date: string | null; count: number; isToday: boolean }[] = []
    for (let i = 0; i < firstDay; i++) cells.push({ date: null, count: 0, isToday: false })
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      cells.push({ date: dateStr, count: countMap[dateStr] ?? 0, isToday: dateStr === today })
    }
    return cells
  }

  const prevMonth = () => {
    if (calMonth === 1) { setCalYear(calYear - 1); setCalMonth(12) }
    else setCalMonth(calMonth - 1)
  }
  const nextMonth = () => {
    const now = new Date()
    if (calYear > now.getFullYear() || (calYear === now.getFullYear() && calMonth >= now.getMonth() + 1)) return
    if (calMonth === 12) { setCalYear(calYear + 1); setCalMonth(1) }
    else setCalMonth(calMonth + 1)
  }

  if (loading && !stats) return <p style={{ padding: 16 }}>読み込み中...</p>

  if (!stats?.enabled) {
    return (
      <div style={{ maxWidth: 600, padding: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1e293b', marginBottom: 16 }}>制御刺激ステージ</h1>
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '20px 24px', color: '#64748b', fontSize: 15 }}>
          制御刺激ステージはまだ開始されていません。<br />
          カウンセラーがステージを開始すると表示されます。
        </div>
      </div>
    )
  }

  const calCells = buildCalendar()
  const target = 20
  const todayPct = Math.min(100, Math.round((stats.today / target) * 100))

  return (
    <div style={{ maxWidth: 640, paddingBottom: 48 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1e293b', marginBottom: 4 }}>制御刺激ステージ</h1>
      <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>1日の目標：{target}回</p>

      {/* 症状カテゴリー選択（複数ある場合） */}
      {addictions.length > 1 && (
        <div style={{ marginBottom: 16, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {addictions.map((a) => (
            <button
              key={a.addiction_id}
              onClick={() => setSelectedAddicId(a.addiction_id)}
              style={{
                padding: '6px 16px', borderRadius: 20, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600,
                background: selectedAddicId === a.addiction_id ? '#1e40af' : '#e2e8f0',
                color: selectedAddicId === a.addiction_id ? 'white' : '#374151',
              }}
            >{a.addictions.name}</button>
          ))}
        </div>
      )}

      {/* 制御刺激フレーズ */}
      <div style={{ background: '#eff6ff', border: '2px solid #3b82f6', borderRadius: 14, padding: '18px 24px', marginBottom: 16, textAlign: 'center' }}>
        <p style={{ fontSize: 11, color: '#3b82f6', marginBottom: 8, fontWeight: 600, letterSpacing: 1 }}>あなたの制御刺激</p>
        <p style={{ fontSize: 22, fontWeight: 700, color: '#1e3a8a', margin: 0, letterSpacing: 2, lineHeight: 1.6 }}>
          {stats.stimulus_phrase}
        </p>
      </div>

      {/* やり方・説明文トグル */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <button
          onClick={() => setInstructionOpen((o) => !o)}
          style={{ background: 'none', border: '1px solid #d1d5db', borderRadius: 8, padding: '6px 14px', fontSize: 13, cursor: 'pointer', color: '#374151' }}
        >{instructionOpen ? '▲ やり方を閉じる' : '▼ やり方を表示'}</button>
        <button
          onClick={() => setDescOpen((o) => !o)}
          style={{ background: 'none', border: '1px solid #d1d5db', borderRadius: 8, padding: '6px 14px', fontSize: 13, cursor: 'pointer', color: '#374151' }}
        >{descOpen ? '▲ 説明文を閉じる' : '▼ 説明文を表示'}</button>
      </div>

      {instructionOpen && (
        <div style={{ background: '#f8fafc', borderRadius: 10, padding: '16px 20px', fontSize: 14, color: '#374151', lineHeight: 1.9, whiteSpace: 'pre-wrap', border: '1px solid #e2e8f0', marginBottom: 16 }}>
          {INSTRUCTION}
        </div>
      )}
      {descOpen && (
        <div style={{ background: '#f8fafc', borderRadius: 10, padding: '16px 20px', fontSize: 14, color: '#374151', lineHeight: 1.9, whiteSpace: 'pre-wrap', border: '1px solid #e2e8f0', marginBottom: 16 }}>
          {DESCRIPTION}
        </div>
      )}

      {/* 今日の記録（入力） */}
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: '20px 24px', marginBottom: 20 }}>
        <p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, marginBottom: 12 }}>今日の記録を追加</p>
        <p style={{ fontSize: 11, color: '#94a3b8', marginBottom: 12 }}>
          朝・昼・夕・夜など、数回に分けて入力できます。今日の累計に加算されます。
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => setAddCount((c) => Math.max(1, c - 1))}
              style={{ width: 36, height: 36, borderRadius: '50%', border: '1px solid #d1d5db', background: 'white', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >－</button>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#1e293b', minWidth: 40, textAlign: 'center' }}>{addCount}</span>
            <button
              onClick={() => setAddCount((c) => c + 1)}
              style={{ width: 36, height: 36, borderRadius: '50%', border: '1px solid #d1d5db', background: 'white', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >＋</button>
          </div>
          <span style={{ fontSize: 14, color: '#64748b' }}>回を追加</span>
          <button
            onClick={handleAdd}
            disabled={saving}
            style={{ background: '#1e40af', color: 'white', border: 'none', borderRadius: 10, padding: '10px 24px', fontSize: 14, fontWeight: 600, cursor: 'pointer', opacity: saving ? 0.6 : 1 }}
          >{saving ? '保存中...' : '記録する'}</button>
        </div>
      </div>

      {/* 今日の進捗バー */}
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: '18px 24px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 }}>
          <p style={{ fontSize: 13, color: '#64748b', fontWeight: 600, margin: 0 }}>今日の進捗</p>
          <p style={{ fontSize: 28, fontWeight: 700, color: stats.today >= target ? '#15803d' : '#1e40af', margin: 0 }}>
            {stats.today}<span style={{ fontSize: 14, fontWeight: 400, color: '#94a3b8' }}> / {target}回</span>
          </p>
        </div>
        <div style={{ background: '#e2e8f0', borderRadius: 6, height: 10, overflow: 'hidden' }}>
          <div style={{ width: `${todayPct}%`, height: '100%', background: stats.today >= target ? '#15803d' : '#3b82f6', borderRadius: 6, transition: 'width 0.4s' }} />
        </div>
        {stats.today >= target && (
          <p style={{ fontSize: 13, color: '#15803d', fontWeight: 600, marginTop: 8, margin: '8px 0 0' }}>
            今日の目標達成！お疲れ様でした。
          </p>
        )}
      </div>

      {/* 集計 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 24 }}>
        {[
          { label: '今日', value: stats.today, unit: '回' },
          { label: '今週', value: stats.week, unit: '回' },
          { label: '今月', value: stats.month, unit: '回' },
          { label: '累計', value: stats.total, unit: '回' },
        ].map(({ label, value, unit }) => (
          <div key={label} style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 18px' }}>
            <p style={{ fontSize: 11, color: '#94a3b8', margin: '0 0 4px' }}>{label}</p>
            <p style={{ fontSize: 26, fontWeight: 700, color: '#1e293b', margin: 0 }}>
              {value}<span style={{ fontSize: 13, fontWeight: 400, color: '#94a3b8' }}>{unit}</span>
            </p>
          </div>
        ))}
      </div>

      {/* カレンダー */}
      <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 14, padding: '18px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <button onClick={prevMonth} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#64748b' }}>‹</button>
          <span style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>{calYear}年{calMonth}月</span>
          <button onClick={nextMonth} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#64748b' }}>›</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 4 }}>
          {['日', '月', '火', '水', '木', '金', '土'].map((d) => (
            <div key={d} style={{ textAlign: 'center', fontSize: 11, color: '#94a3b8', padding: '2px 0', fontWeight: 600 }}>{d}</div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
          {calCells.map((cell, i) => (
            <div
              key={i}
              style={{
                minHeight: 44, borderRadius: 6, background: !cell.date ? 'transparent' : cell.isToday ? '#eff6ff' : cell.count > 0 ? '#f0fdf4' : '#f8fafc',
                border: cell.isToday ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 2,
                visibility: cell.date ? 'visible' : 'hidden',
              }}
            >
              {cell.date && (
                <>
                  <span style={{ fontSize: 10, color: cell.isToday ? '#1e40af' : '#64748b', fontWeight: cell.isToday ? 700 : 400 }}>
                    {parseInt(cell.date.split('-')[2])}
                  </span>
                  {cell.count > 0 && (
                    <span style={{ fontSize: 13, fontWeight: 700, color: cell.count >= target ? '#15803d' : '#1e40af' }}>
                      {cell.count}
                    </span>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 10, margin: '10px 0 0' }}>
          緑色：{target}回以上達成　青色：記録あり
        </p>
      </div>
    </div>
  )
}
