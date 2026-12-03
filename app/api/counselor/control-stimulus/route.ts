import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getAuthUser, requireCounselor } from '@/lib/auth'

// GET: 患者の制御刺激設定・記録一覧を返す
export async function GET(req: NextRequest) {
  const user = await getAuthUser(req)
  const authError = requireCounselor(user)
  if (authError) return authError

  const { searchParams } = new URL(req.url)
  const patientId = searchParams.get('patient_id')
  const addictionId = searchParams.get('addiction_id')

  if (!patientId) return Response.json({ error: 'patient_id は必須です' }, { status: 400 })

  const settingsQuery = supabaseAdmin
    .from('control_stimulus_settings')
    .select('addiction_id, enabled, stimulus_phrase')
    .eq('patient_id', patientId)

  if (addictionId) {
    settingsQuery.eq('addiction_id', addictionId)
  }

  const { data: settings } = await settingsQuery

  // 記録の集計（addiction_idが指定された場合のみ）
  let records = null
  if (addictionId) {
    const { data } = await supabaseAdmin
      .from('control_stimulus_records')
      .select('record_date, count')
      .eq('patient_id', patientId)
      .eq('addiction_id', addictionId)
      .order('record_date', { ascending: false })
      .limit(90)
    records = data
  }

  return Response.json({ settings: settings ?? [], records })
}

// PATCH: 有効/無効の切り替え・フレーズの変更
export async function PATCH(req: NextRequest) {
  const user = await getAuthUser(req)
  const authError = requireCounselor(user)
  if (authError) return authError

  const body = await req.json().catch(() => ({}))
  const { patient_id, addiction_id, enabled, stimulus_phrase } = body

  if (!patient_id || !addiction_id) {
    return Response.json({ error: 'patient_id と addiction_id は必須です' }, { status: 400 })
  }

  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (enabled !== undefined) updateData.enabled = enabled
  if (stimulus_phrase !== undefined) updateData.stimulus_phrase = stimulus_phrase

  // UPSERTで設定を保存
  const { error } = await supabaseAdmin
    .from('control_stimulus_settings')
    .upsert(
      { patient_id, addiction_id, ...updateData },
      { onConflict: 'patient_id,addiction_id' }
    )

  if (error) return Response.json({ error: error.message }, { status: 500 })

  return Response.json({ ok: true })
}
