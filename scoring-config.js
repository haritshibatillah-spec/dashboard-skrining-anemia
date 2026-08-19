/**
 * ============================================================
 * KONFIGURASI SKORING — Panduan Interpretasi & Skoring
 * Kuesioner Faktor Risiko Anemia Defisiensi Besi pada Remaja Putri
 * ============================================================
 * Seluruh skor dan batas kategori disimpan di file ini.
 * Nilai default mengikuti panduan resmi.
 */

const SCORING_CONFIG = {
  // ── Versi & metadata ──
  version: '1.0.0',
  lastUpdated: '2026-08-19',

  // ── Batas kategori risiko (skor absolut) ──
  riskCategories: {
    low:    { min: 0,  max: 8,  label: 'Risiko Rendah', color: '#22c55e', colorLight: 'rgba(34,197,94,0.15)' },
    medium: { min: 9,  max: 18, label: 'Risiko Sedang', color: '#f59e0b', colorLight: 'rgba(245,158,11,0.15)' },
    high:   { min: 19, max: 99, label: 'Risiko Tinggi', color: '#ef4444', colorLight: 'rgba(239,68,68,0.15)' },
  },

  // ── Interpretasi per kategori risiko ──
  riskInterpretations: {
    low:    'Faktor risiko yang teridentifikasi relatif minimal. Responden tetap memerlukan edukasi umum, kepatuhan konsumsi Tablet Tambah Darah, dan pemantauan berkala.',
    medium: 'Terdapat beberapa faktor risiko anemia yang bermakna. Pemeriksaan kadar Hb dianjurkan apabila belum tersedia, disertai edukasi dan evaluasi faktor risiko.',
    high:   'Terdapat faktor risiko multipel atau faktor risiko yang berat. Pemeriksaan kadar Hb perlu diprioritaskan dan responden memerlukan evaluasi intervensi lebih lanjut.',
  },

  // ── Threshold Hb (remaja putri >15 tahun, tidak hamil) ──
  hbCategories: {
    normal:  { min: 12,   max: 99,   label: 'Normal',         color: '#22c55e', colorLight: 'rgba(34,197,94,0.15)' },
    mild:    { min: 11,   max: 11.9, label: 'Anemia Ringan',  color: '#f59e0b', colorLight: 'rgba(245,158,11,0.15)' },
    moderate:{ min: 8,    max: 10.9, label: 'Anemia Sedang',  color: '#f97316', colorLight: 'rgba(249,115,22,0.15)' },
    severe:  { min: 0,    max: 7.9,  label: 'Anemia Berat',   color: '#ef4444', colorLight: 'rgba(239,68,68,0.15)' },
  },

  // ── Tindak lanjut berdasarkan status Hb ──
  hbFollowUp: {
    normal: [
      'Edukasi gizi seimbang.',
      'Lanjutkan TTD rutin mingguan.',
      'Pemantauan berkala.'
    ],
    mild: [
      'Edukasi dan konseling pola makan.',
      'Optimalkan kepatuhan TTD.',
      'Evaluasi ulang kadar Hb dalam 1–3 bulan sesuai arahan tenaga kesehatan.'
    ],
    moderate: [
      'Evaluasi oleh tenaga kesehatan.',
      'Cari dan tangani penyebab anemia.',
      'Terapi besi sesuai dosis dan indikasi dari tenaga kesehatan.',
      'Lakukan evaluasi berkala.'
    ],
    severe: [
      'Rujuk ke fasilitas kesehatan lanjutan.',
      'Lakukan evaluasi dan tata laksana lebih lanjut oleh tenaga kesehatan.'
    ],
  },

  // ── Skor maksimum per bagian ──
  maxScores: {
    menstrual: 6,
    diet: 10,
    ttd: 3,
    health: 7,
    symptom: 10,
    social: 2,
    total: 38,
  },

  // ── Skoring per pertanyaan ──

  // B. Riwayat menstruasi (No. 2–5)
  menstrualScoring: {
    q2_cycle: { 'teratur': 0, 'tidak_teratur': 1 },
    q3_duration: { 'kurang_7': 0, '7_atau_lebih': 2 },
    q4_pads: { '1_3': 0, '4_6': 1, 'lebih_6': 2 },
    q5_pain: { 'tidak': 0, 'ya': 1 },
  },

  // C. Pola konsumsi (No. 6–11)
  dietScoring: {
    q6_protein: { 'setiap_hari': 0, '3_5_minggu': 0, '1_2_minggu': 2, 'tidak_pernah': 3 },
    q7_vegetarian: { 'tidak': 0, 'ya': 1 },
    q8_vegetables: { 'sering': 0, 'kadang': 0, 'jarang': 1 },
    q9_tea_coffee: { 'tidak_pernah': 0, 'kadang': 1, 'sering': 2 },
    q10_diet: { 'tidak': 0, 'ya': 2 },
    q11_vitaminC: { 'ya': 0, 'kadang': 0, 'tidak': 1 },
  },

  // D. TTD (No. 12–13)
  ttdScoring: {
    q12_received: { 'ya': 0, 'tidak': 1, 'tidak_tahu': 1 },
    q13_compliance: { 'rutin': 0, 'kadang_lupa': 1, 'jarang': 2 },
  },

  // E. Kesehatan & infeksi (No. 15–18)
  healthScoring: {
    q15_worms: { 'ya': 2, 'tidak': 0, 'tidak_tahu': 0 },
    q16_sanitation: { 'ya': 1, 'tidak': 0 },
    q17_chronic: { 'ya': 2, 'tidak': 0 },
    q18_bleeding: { 'ya': 2, 'tidak': 0 },
  },

  // F. Gejala klinis — 1 poin per "Ya"
  symptomLabels: [
    'Lemah atau mudah lelah saat beraktivitas ringan',
    'Letih atau kurang bertenaga sepanjang hari',
    'Lesu atau kurang bersemangat',
    'Lelah setelah aktivitas ringan',
    'Lalai atau sulit berkonsentrasi belajar',
    'Pusing atau sakit kepala berulang',
    'Mata berkunang-kunang saat berdiri mendadak',
    'Wajah, kelopak mata, atau telapak tangan tampak pucat',
    'Jantung berdebar tanpa aktivitas berat',
    'Sesak napas saat naik tangga atau aktivitas ringan',
  ],

  // G. Sosial ekonomi (No. 19–20)
  socialScoring: {
    q19_access: { 'mudah': 0, 'terbatas': 1 },
    q20_education: { 'sekolah_nakes': 0, 'media': 0, 'belum_pernah': 1 },
  },

  // ── Tanda bahaya ──
  dangerSigns: [
    { id: 'danger_pallor',    label: 'Pucat berat' },
    { id: 'danger_dyspnea',   label: 'Sesak napas signifikan' },
    { id: 'danger_bleeding',  label: 'Perdarahan aktif di luar menstruasi' },
    { id: 'danger_weightloss',label: 'Penurunan berat badan drastis' },
  ],

  // ── Rekomendasi per faktor dominan ──
  dominantFactorRecommendations: {
    'protein_rendah': 'Berikan edukasi mengenai konsumsi sumber protein dan zat besi, terutama pangan hewani yang tersedia dan sesuai kondisi responden.',
    'sayuran_kurang': 'Berikan edukasi mengenai konsumsi sayuran hijau dan sumber vitamin C sebagai bagian dari pola makan bergizi seimbang.',
    'teh_kopi_saat_makan': 'Anjurkan memberi jeda antara konsumsi teh atau kopi dan waktu makan utama.',
    'diet_ketat': 'Evaluasi pola diet dan berikan konseling mengenai pola makan bergizi seimbang.',
    'ttd_tidak_rutin': 'Evaluasi akses, hambatan, efek samping, dan pemahaman responden mengenai konsumsi TTD.',
    'menstruasi_banyak': 'Anjurkan evaluasi oleh tenaga kesehatan untuk menilai kemungkinan kehilangan darah menstruasi yang berlebihan.',
    'cacingan_sanitasi': 'Anjurkan evaluasi di fasilitas kesehatan serta edukasi kebersihan dan sanitasi.',
    'penyakit_kronis': 'Anjurkan pemeriksaan lebih lanjut untuk menilai hubungan penyakit kronis dengan anemia.',
    'perdarahan_luar_menstruasi': 'Prioritaskan evaluasi oleh tenaga kesehatan untuk mencari sumber perdarahan.',
    'banyak_gejala': 'Anjurkan pemeriksaan Hb dan evaluasi tenaga kesehatan, terutama apabila gejala mengganggu aktivitas.',
    'akses_pangan_terbatas': 'Identifikasi dukungan program gizi sekolah, puskesmas, atau bantuan pangan yang tersedia.',
    'belum_edukasi': 'Berikan edukasi dasar mengenai anemia, sumber zat besi, pencegahan, dan pentingnya kepatuhan TTD.',
  },

  // ── Matriks tindak lanjut Risiko × Hb ──
  matrixFollowUp: {
    'low_normal': [
      'Edukasi gizi seimbang.',
      'Pastikan TTD mingguan tetap dikonsumsi.',
      'Pemantauan rutin setiap semester.'
    ],
    'low_mild': [
      'Edukasi dan konseling pola makan.',
      'Optimalkan kepatuhan TTD.',
      'Evaluasi ulang kadar Hb dalam 1–3 bulan sesuai arahan tenaga kesehatan.'
    ],
    'low_moderate': [
      'Evaluasi oleh tenaga kesehatan.',
      'Cari dan tangani penyebab anemia.',
      'Terapi besi sesuai dosis dan indikasi dari tenaga kesehatan.',
      'Lakukan evaluasi berkala.'
    ],
    'low_severe': [
      'Anemia berat memerlukan rujukan dan penanganan segera oleh tenaga kesehatan.',
      'Rujuk ke fasilitas kesehatan lanjutan.',
      'Lakukan evaluasi dan tata laksana lebih lanjut oleh tenaga kesehatan.'
    ],
    'medium_normal': [
      'Perkuat edukasi dan konseling pola makan.',
      'Evaluasi hambatan kepatuhan TTD.',
      'Pertimbangkan evaluasi Hb ulang dalam 1–3 bulan sesuai arahan tenaga kesehatan.'
    ],
    'medium_mild': [
      'Perkuat edukasi dan konseling pola makan.',
      'Evaluasi hambatan kepatuhan TTD.',
      'Anjurkan pemeriksaan Hb jika belum dilakukan.',
      'Pertimbangkan evaluasi Hb ulang dalam 1–3 bulan sesuai arahan tenaga kesehatan.'
    ],
    'medium_moderate': [
      'Prioritaskan pemeriksaan Hb jika belum tersedia.',
      'Telusuri penyebab spesifik.',
      'Evaluasi menstruasi berat.',
      'Evaluasi kemungkinan cacingan.',
      'Evaluasi penyakit kronis atau gangguan penyerapan.',
      'Terapi besi hanya sesuai dosis dan indikasi tenaga kesehatan.',
      'Rujuk jika kondisi tidak membaik dengan penanganan awal.'
    ],
    'medium_severe': [
      'Anemia berat memerlukan rujukan dan penanganan segera oleh tenaga kesehatan.',
      'Rujuk ke fasilitas kesehatan lanjutan.',
      'Lakukan evaluasi dan tata laksana lebih lanjut oleh tenaga kesehatan.'
    ],
    'medium_unchecked': [
      'Perkuat edukasi dan konseling pola makan.',
      'Evaluasi hambatan kepatuhan TTD.',
      'Anjurkan pemeriksaan Hb.',
    ],
    'high_normal': [
      'Perkuat edukasi dan konseling pola makan.',
      'Evaluasi hambatan kepatuhan TTD.',
      'Pertimbangkan evaluasi Hb ulang dalam 1–3 bulan sesuai arahan tenaga kesehatan.',
      'Faktor risiko tetap perlu ditangani meskipun Hb normal.'
    ],
    'high_mild': [
      'Prioritaskan pemeriksaan Hb jika belum tersedia.',
      'Telusuri penyebab spesifik.',
      'Evaluasi menstruasi berat.',
      'Evaluasi kemungkinan cacingan.',
      'Evaluasi penyakit kronis atau gangguan penyerapan.',
      'Terapi besi hanya sesuai dosis dan indikasi tenaga kesehatan.'
    ],
    'high_moderate': [
      'Prioritaskan pemeriksaan Hb jika belum tersedia.',
      'Telusuri penyebab spesifik.',
      'Evaluasi menstruasi berat.',
      'Evaluasi kemungkinan cacingan.',
      'Evaluasi penyakit kronis atau gangguan penyerapan.',
      'Terapi besi hanya sesuai dosis dan indikasi tenaga kesehatan.',
      'Rujuk jika anemia berat atau kondisi tidak membaik dengan penanganan awal.'
    ],
    'high_severe': [
      'Anemia berat memerlukan rujukan dan penanganan segera oleh tenaga kesehatan.',
      'Rujuk ke fasilitas kesehatan lanjutan.',
      'Lakukan evaluasi dan tata laksana lebih lanjut oleh tenaga kesehatan.'
    ],
    'high_unchecked': [
      'Prioritaskan pemeriksaan Hb.',
      'Telusuri penyebab spesifik.',
      'Evaluasi menstruasi berat.',
      'Evaluasi kemungkinan cacingan.',
      'Evaluasi penyakit kronis atau gangguan penyerapan.',
    ],
    'low_unchecked': [
      'Edukasi gizi seimbang.',
      'Pastikan TTD mingguan tetap dikonsumsi.',
      'Anjurkan pemeriksaan Hb.',
    ],
  },

  // ── Pesan ──
  messages: {
    disclaimer: 'Dashboard ini merupakan alat skrining awal faktor risiko anemia dan bukan alat diagnosis. Diagnosis anemia tetap memerlukan pemeriksaan kadar hemoglobin serta evaluasi tenaga kesehatan. Hasil skor digunakan untuk menentukan prioritas pemeriksaan dan intervensi, bukan untuk memberikan pengobatan mandiri.',
    dangerWarning: 'Terdapat tanda bahaya. Responden perlu segera dirujuk atau diperiksa oleh tenaga kesehatan tanpa menunggu interpretasi skor.',
    healthWarning: 'Ditemukan riwayat kesehatan yang memerlukan evaluasi lebih lanjut oleh tenaga kesehatan.',
    hbNotChecked: 'Kadar Hb belum diperiksa',
    hbNotCheckedNote: 'Hasil yang tersedia hanya menunjukkan tingkat faktor risiko. Status anemia belum dapat ditentukan.',
    severAnemiaWarning: 'Anemia berat memerlukan rujukan dan penanganan segera oleh tenaga kesehatan.',
    ageNote: 'Interpretasi Hb pada usia 12–14 tahun harus mengikuti acuan pediatrik dan pedoman terbaru yang berlaku di fasilitas kesehatan. Ambang anemia yang umum digunakan adalah Hb kurang dari 12 g/dL.',
    scoreVsHb: 'Skor risiko dan kadar Hb memberikan informasi yang berbeda. Skor digunakan untuk mengidentifikasi faktor risiko dan menentukan prioritas pemeriksaan, sedangkan kadar Hb digunakan untuk menentukan status anemia.',
    ferritinNote: 'Konfirmasi status defisiensi besi lebih lanjut dapat menggunakan pemeriksaan feritin serum sesuai indikasi tenaga kesehatan.',
    menstrualNA: 'Belum berlaku',
    ttdNA: 'Tidak berlaku',
  },
};
