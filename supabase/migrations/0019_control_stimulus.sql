-- 制御刺激ステージ

-- 制御刺激設定（患者ごと・嗜癖ごと）
CREATE TABLE IF NOT EXISTS control_stimulus_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  addiction_id INTEGER NOT NULL REFERENCES addictions(id),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  stimulus_phrase TEXT NOT NULL DEFAULT '私は今、お酒は、飲めない、大丈夫',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(patient_id, addiction_id)
);

-- 制御刺激記録（日次）
CREATE TABLE IF NOT EXISTS control_stimulus_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  addiction_id INTEGER NOT NULL REFERENCES addictions(id),
  record_date DATE NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(patient_id, addiction_id, record_date)
);

-- RLS有効化
ALTER TABLE control_stimulus_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE control_stimulus_records ENABLE ROW LEVEL SECURITY;

-- ポリシー：患者は自分のデータのみ参照・更新可
CREATE POLICY "patients_read_own_cs_settings"
  ON control_stimulus_settings FOR SELECT
  USING (patient_id = auth.uid());

CREATE POLICY "patients_read_own_cs_records"
  ON control_stimulus_records FOR SELECT
  USING (patient_id = auth.uid());

CREATE POLICY "patients_upsert_own_cs_records"
  ON control_stimulus_records FOR ALL
  USING (patient_id = auth.uid());
