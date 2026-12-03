import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getAuthUser, requireAuth } from '@/lib/auth'

// GET: 設定・今日の記録・集計を返す
export async function GET(req: NextRequest) {
  const user = await getAuthUser(req)
  const authError = requireAuth(user)
  if (authError) return authError

  if (user!.role !== 'patient') {
    return Response.json({ error: 'クライアントのみアクセスできます' }, { status: 403 })
  }

  const patientId = user!.id
  const { searchParams } = new URL(req.url)
  const addictionId = searchParams.get('addiction_id')

  if (!addictionId) {
    return Response.json({ error: 'addiction_id は必須です' }, { status: 400 })
  }

  // 設定（有効かどうか・フレーズ）
  const { data: settings } = await supabaseAdmin
    .from('control_stimulus_settings')
    .select('enabled, stimulus_phrase')
    .eq('patient_id', patientId)
    .eq('addiction_id', addictionId)
    .maybeSingle()

  if (!settings?.enabled) {
    return Response.json({ enabled: false })
  }

  const today = new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD

  // 今日の記録
  const { data: todayRecord } = await supabaseAdmin
    .from('control_stimulus_records')
    .select('count')
    .eq('patient_id', patientId)
    .eq('addiction_id', addictionId)
    .eq('record_date', today)
    .maybeSingle()

  const todayCount = todayRecord?.count ?? 0

  // 今週（月曜起点）
  const now = new Date()
  const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() - dayOfWeek)
  const weekStartStr = weekStart.toLocaleDateString('sv-SE')

  const { data: weekRecords } = await supabaseAdmin
    .from('control_stimulus_records')
    .select('count')
    .eq('patient_id', patientId)
    .eq('addiction_id', addictionId)
    .gte('record_date', weekStartStr)

  const weekCount = (weekRecords ?? []).reduce((s, r) => s + r.count, 0)

  // 今月
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`

  const { data: monthRecords } = await supabaseAdmin
    .from('control_stimulus_records')
    .select('count')
    .eq('patient_id', patientId)
    .eq('addiction_id', addictionId)
    .gte('record_date', monthStart)

  const monthCount = (monthRecords ?? []).reduce((s, r) => s + r.count, 0)

  // 累計
  const { data: allRecords } = await supabaseAdmin
    .from('control_stimulus_records')
    .select('count')
    .eq('patient_id', patientId)
    .eq('addiction_id', addictionId)

  const totalCount = (allRecords ?? []).reduce((s, r) => s + r.count, 0)

  // カレンダー用（今月の日付ごとの記録）
  const { data: calendarRecords } = await supabaseAdmin
    .from('control_stimulus_records')
    .select('record_date, count')
    .eq('patient_id', patientId)
    .eq('addiction_id', addictionId)
    .gte('record_date', monthStart)
    .order('record_date', { ascending: true })

  return Response.json({
    enabled: true,
    stimulus_phrase: settings.stimulus_phrase,
    today: todayCount,
    week: weekCount,
    month: monthCount,
    total: totalCount,
    calendar: calendarRecords ?? [],
  })
}

// POST: 今日の回数を加算する
export async function POST(req: NextRequest) {
  const user = await getAuthUser(req)
  const authError = requireAuth(user)
  if (authError) return authError

  if (user!.role !== 'patient') {
    return Response.json({ error: 'クライアントのみ記録できます' }, { status: 403 })
  }

  const patientId = user!.id
  const body = await req.json().catch(() => ({}))
  const { addiction_id, add } = body

  if (!addiction_id || typeof add !== 'number' || add <= 0) {
    return Response.json({ error: 'addiction_id と add（正の整数）は必須です' }, { status: 400 })
  }

  // 有効か確認
  const { data: settings } = await supabaseAdmin
    .from('control_stimulus_settings')
    .select('enabled')
    .eq('patient_id', patientId)
    .eq('addiction_id', addiction_id)
    .maybeSingle()

  if (!settings?.enabled) {
    return Response.json({ error: '制御刺激ステージが有効になっていません' }, { status: 403 })
  }

  const today = new Date().toLocaleDateString('sv-SE')

  // 今日の記録があればUPDATE、なければINSERT
  const { data: existing } = await supabaseAdmin
    .from('control_stimulus_records')
    .select('id, count')
    .eq('patient_id', patientId)
    .eq('addiction_id', addiction_id)
    .eq('record_date', today)
    .maybeSingle()

  if (existing) {
    const { error } = await supabaseAdmin
      .from('control_stimulus_records')
      .update({ count: existing.count + add, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
    if (error) return Response.json({ error: error.message }, { status: 500 })
    return Response.json({ count: existing.count + add })
  } else {
    const { error } = await supabaseAdmin
      .from('control_stimulus_records')
      .insert({ patient_id: patientId, addiction_id, record_date: today, count: add })
    if (error) return Response.json({ error: error.message }, { status: 500 })
    return Response.json({ count: add })
  }
}
