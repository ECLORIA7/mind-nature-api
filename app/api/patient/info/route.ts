import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getAuthUser, requireAuth } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req)
  const authError = requireAuth(user)
  if (authError) return authError

  const { data: patient } = await supabaseAdmin
    .from('patients')
    .select(`
      id, age, sex,
      profiles ( full_name, hospital_id, hospitals ( name ) ),
      patient_addictions ( addiction_id, behavior_type, addictions ( name, short_name ) ),
      patient_counselors ( counselor_id, counselors ( profiles ( full_name ) ) )
    `)
    .eq('id', user!.id)
    .single()

  if (!patient) {
    return Response.json({ error: '患者情報が見つかりません' }, { status: 404 })
  }

  // 制御刺激が有効な嗜癖IDを取得
  const { data: csSettings } = await supabaseAdmin
    .from('control_stimulus_settings')
    .select('addiction_id, enabled')
    .eq('patient_id', user!.id)
    .eq('enabled', true)

  const controlStimulusEnabled = (csSettings ?? []).length > 0

  return Response.json({ patient, controlStimulusEnabled })
}
