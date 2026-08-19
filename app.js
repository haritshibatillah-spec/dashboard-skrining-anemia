/**
 * ============================================================
 * APP.JS — Dashboard Skrining Faktor Risiko Anemia Remaja Putri
 * Logika utama: skoring, interpretasi, tindak lanjut, ekspor
 * ============================================================
 */

// ── Data Store (localStorage) ──
const DataStore = {
  KEY: 'anemia_screening_data',

  getAll() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || [];
    } catch { return []; }
  },

  save(record) {
    const data = this.getAll();
    data.push(record);
    localStorage.setItem(this.KEY, JSON.stringify(data));
    return record;
  },

  getById(id) {
    return this.getAll().find(r => r.id === id);
  },

  deleteById(id) {
    const data = this.getAll().filter(r => r.id !== id);
    localStorage.setItem(this.KEY, JSON.stringify(data));
  },

  clearAll() {
    localStorage.removeItem(this.KEY);
  },

  generateId() {
    const data = this.getAll();
    const num = data.length + 1;
    return 'R' + String(num).padStart(4, '0');
  }
};

// ── Scoring Engine ──
const ScoringEngine = {
  calculateMenstrual(answers) {
    if (answers.q1 !== 'ya') {
      return { score: 0, applicable: false, details: {} };
    }
    const cfg = SCORING_CONFIG.menstrualScoring;
    const d = {};
    d.q2 = (cfg.q2_cycle[answers.q2] ?? 0);
    d.q3 = (cfg.q3_duration[answers.q3] ?? 0);
    d.q4 = (cfg.q4_pads[answers.q4] ?? 0);
    d.q5 = (cfg.q5_pain[answers.q5] ?? 0);
    const score = d.q2 + d.q3 + d.q4 + d.q5;
    return { score, applicable: true, details: d };
  },

  calculateDiet(answers) {
    const cfg = SCORING_CONFIG.dietScoring;
    const d = {};
    d.q6 = (cfg.q6_protein[answers.q6] ?? 0);
    d.q7 = (cfg.q7_vegetarian[answers.q7] ?? 0);
    d.q8 = (cfg.q8_vegetables[answers.q8] ?? 0);
    d.q9 = (cfg.q9_tea_coffee[answers.q9] ?? 0);
    d.q10 = (cfg.q10_diet[answers.q10] ?? 0);
    d.q11 = (cfg.q11_vitaminC[answers.q11] ?? 0);
    const score = d.q6 + d.q7 + d.q8 + d.q9 + d.q10 + d.q11;
    return { score, details: d };
  },

  calculateTTD(answers) {
    const cfg = SCORING_CONFIG.ttdScoring;
    const d = {};
    d.q12 = (cfg.q12_received[answers.q12] ?? 0);

    let q13Applicable = (answers.q12 === 'ya');
    if (q13Applicable) {
      d.q13 = (cfg.q13_compliance[answers.q13] ?? 0);
    } else {
      d.q13 = 0; // No additional score for q13
    }
    const score = d.q12 + d.q13;
    return { score, q13Applicable, details: d };
  },

  calculateHealth(answers) {
    const cfg = SCORING_CONFIG.healthScoring;
    const d = {};
    d.q15 = (cfg.q15_worms[answers.q15] ?? 0);
    d.q16 = (cfg.q16_sanitation[answers.q16] ?? 0);
    d.q17 = (cfg.q17_chronic[answers.q17] ?? 0);
    d.q18 = (cfg.q18_bleeding[answers.q18] ?? 0);
    const score = d.q15 + d.q16 + d.q17 + d.q18;
    const showWarning = (answers.q17 === 'ya' || answers.q18 === 'ya');
    return { score, showWarning, details: d };
  },

  calculateSymptoms(symptomAnswers) {
    // symptomAnswers is array of booleans (true=Ya)
    let score = 0;
    symptomAnswers.forEach(v => { if (v) score++; });
    return { score, count: score, total: SCORING_CONFIG.symptomLabels.length };
  },

  calculateSocial(answers) {
    const cfg = SCORING_CONFIG.socialScoring;
    const d = {};
    d.q19 = (cfg.q19_access[answers.q19] ?? 0);
    d.q20 = (cfg.q20_education[answers.q20] ?? 0);
    const score = d.q19 + d.q20;
    return { score, details: d };
  },

  calculateTotal(sections) {
    return sections.menstrual.score +
           sections.diet.score +
           sections.ttd.score +
           sections.health.score +
           sections.symptoms.score +
           sections.social.score;
  }
};

// ── Risk Classifier ──
const RiskClassifier = {
  classify(totalScore) {
    const cats = SCORING_CONFIG.riskCategories;
    if (totalScore <= cats.low.max) return 'low';
    if (totalScore <= cats.medium.max) return 'medium';
    return 'high';
  },

  getLabel(category) {
    return SCORING_CONFIG.riskCategories[category]?.label || '';
  },

  getColor(category) {
    return SCORING_CONFIG.riskCategories[category]?.color || '#888';
  },

  getColorLight(category) {
    return SCORING_CONFIG.riskCategories[category]?.colorLight || 'rgba(136,136,136,0.15)';
  },

  getInterpretation(category) {
    return SCORING_CONFIG.riskInterpretations[category] || '';
  }
};

// ── Hb Interpreter ──
const HbInterpreter = {
  classify(hb) {
    if (hb === null || hb === undefined || hb === '' || isNaN(hb)) return 'unchecked';
    hb = parseFloat(hb);
    if (hb >= 12) return 'normal';
    if (hb >= 11) return 'mild';
    if (hb >= 8) return 'moderate';
    return 'severe';
  },

  getLabel(category) {
    if (category === 'unchecked') return SCORING_CONFIG.messages.hbNotChecked;
    return SCORING_CONFIG.hbCategories[category]?.label || '';
  },

  getColor(category) {
    if (category === 'unchecked') return '#64748b';
    return SCORING_CONFIG.hbCategories[category]?.color || '#888';
  },

  getColorLight(category) {
    if (category === 'unchecked') return 'rgba(100,116,139,0.15)';
    return SCORING_CONFIG.hbCategories[category]?.colorLight || 'rgba(136,136,136,0.15)';
  },

  getFollowUp(category) {
    if (category === 'unchecked') return [];
    return SCORING_CONFIG.hbFollowUp[category] || [];
  }
};

// ── Danger Flag Checker ──
const DangerFlagChecker = {
  check(dangerFlags) {
    return dangerFlags.some(v => v === true);
  },

  getActiveFlags(dangerFlags) {
    const active = [];
    SCORING_CONFIG.dangerSigns.forEach((sign, i) => {
      if (dangerFlags[i]) active.push(sign.label);
    });
    return active;
  }
};

// ── Dominant Factor Analyzer ──
const DominantFactorAnalyzer = {
  analyze(answers, sections) {
    const factors = [];

    // Diet factors
    if (sections.diet.details.q6 > 0) {
      const labels = { 1: '1–2 kali per minggu', 2: '1–2 kali per minggu', 3: 'Tidak pernah' };
      factors.push({
        text: `Konsumsi protein hewani: ${answers.q6 === 'tidak_pernah' ? 'Tidak pernah' : '1–2 kali per minggu'}`,
        score: sections.diet.details.q6,
        key: 'protein_rendah'
      });
    }
    if (sections.diet.details.q7 > 0) {
      factors.push({ text: 'Vegetarian/vegan atau membatasi daging', score: sections.diet.details.q7, key: 'protein_rendah' });
    }
    if (sections.diet.details.q8 > 0) {
      factors.push({ text: 'Jarang/tidak pernah konsumsi sayuran hijau', score: sections.diet.details.q8, key: 'sayuran_kurang' });
    }
    if (sections.diet.details.q9 > 0) {
      factors.push({ text: `Minum teh/kopi saat makan: ${answers.q9 === 'sering' ? 'Sering' : 'Kadang-kadang'}`, score: sections.diet.details.q9, key: 'teh_kopi_saat_makan' });
    }
    if (sections.diet.details.q10 > 0) {
      factors.push({ text: 'Menjalani diet ketat/membatasi porsi makan', score: sections.diet.details.q10, key: 'diet_ketat' });
    }
    if (sections.diet.details.q11 > 0) {
      factors.push({ text: 'Tidak mengonsumsi vitamin C bersama sumber besi', score: sections.diet.details.q11, key: 'sayuran_kurang' });
    }

    // Menstrual factors
    if (sections.menstrual.applicable) {
      if ((sections.menstrual.details.q3 || 0) > 0) {
        factors.push({ text: 'Menstruasi berlangsung 7 hari atau lebih', score: sections.menstrual.details.q3, key: 'menstruasi_banyak' });
      }
      if ((sections.menstrual.details.q4 || 0) > 0) {
        factors.push({ text: `Pembalut hari terbanyak: ${answers.q4 === 'lebih_6' ? '>6 buah/sering rembes' : '4–6 buah'}`, score: sections.menstrual.details.q4, key: 'menstruasi_banyak' });
      }
      if ((sections.menstrual.details.q2 || 0) > 0) {
        factors.push({ text: 'Siklus menstruasi tidak teratur', score: sections.menstrual.details.q2, key: 'menstruasi_banyak' });
      }
      if ((sections.menstrual.details.q5 || 0) > 0) {
        factors.push({ text: 'Nyeri haid berat', score: sections.menstrual.details.q5, key: 'menstruasi_banyak' });
      }
    }

    // TTD factors
    if (sections.ttd.details.q12 > 0) {
      factors.push({ text: `Tidak mendapatkan TTD (${answers.q12 === 'tidak_tahu' ? 'tidak tahu' : 'tidak'})`, score: sections.ttd.details.q12, key: 'ttd_tidak_rutin' });
    }
    if (sections.ttd.q13Applicable && sections.ttd.details.q13 > 0) {
      factors.push({ text: `TTD: ${answers.q13 === 'jarang' ? 'Jarang/tidak pernah diminum' : 'Kadang-kadang lupa'}`, score: sections.ttd.details.q13, key: 'ttd_tidak_rutin' });
    }

    // Health factors
    if (sections.health.details.q15 > 0) {
      factors.push({ text: 'Riwayat/dugaan cacingan', score: sections.health.details.q15, key: 'cacingan_sanitasi' });
    }
    if (sections.health.details.q16 > 0) {
      factors.push({ text: 'Sanitasi lingkungan kurang baik', score: sections.health.details.q16, key: 'cacingan_sanitasi' });
    }
    if (sections.health.details.q17 > 0) {
      factors.push({ text: 'Memiliki penyakit kronis', score: sections.health.details.q17, key: 'penyakit_kronis' });
    }
    if (sections.health.details.q18 > 0) {
      factors.push({ text: 'Perdarahan di luar menstruasi', score: sections.health.details.q18, key: 'perdarahan_luar_menstruasi' });
    }

    // Symptoms (aggregate)
    if (sections.symptoms.score >= 3) {
      factors.push({ text: `${sections.symptoms.count} dari ${sections.symptoms.total} gejala klinis dilaporkan`, score: sections.symptoms.score, key: 'banyak_gejala' });
    }

    // Social factors
    if (sections.social.details.q19 > 0) {
      factors.push({ text: 'Akses pangan bergizi terbatas karena biaya', score: sections.social.details.q19, key: 'akses_pangan_terbatas' });
    }
    if (sections.social.details.q20 > 0) {
      factors.push({ text: 'Belum pernah mendapat edukasi tentang anemia', score: sections.social.details.q20, key: 'belum_edukasi' });
    }

    // Sort by score desc, take top 5
    factors.sort((a, b) => b.score - a.score);
    return factors.slice(0, 5);
  }
};

// ── Recommendation Engine ──
const RecommendationEngine = {
  generate(riskCategory, hbCategory, dominantFactors, hasDanger, activeFlags) {
    const result = {
      dangerReferral: null,
      riskRec: [],
      hbRec: [],
      matrixRec: [],
      factorRecs: [],
      priorityOrder: []
    };

    // 1. Check danger flags (highest priority)
    if (hasDanger) {
      result.dangerReferral = {
        message: SCORING_CONFIG.messages.dangerWarning,
        flags: activeFlags
      };
      result.priorityOrder.push('danger');
    }

    // 2. Hb status
    if (hbCategory !== 'unchecked') {
      result.hbRec = HbInterpreter.getFollowUp(hbCategory);
      result.priorityOrder.push('hb');
    }

    // 3. Risk category
    result.riskRec = [RiskClassifier.getInterpretation(riskCategory)];
    result.priorityOrder.push('risk');

    // 4. Matrix follow-up
    const matrixKey = `${riskCategory}_${hbCategory}`;
    result.matrixRec = SCORING_CONFIG.matrixFollowUp[matrixKey] || [];

    // 5. Factor-specific recs
    const seenKeys = new Set();
    dominantFactors.forEach(f => {
      if (!seenKeys.has(f.key)) {
        seenKeys.add(f.key);
        const rec = SCORING_CONFIG.dominantFactorRecommendations[f.key];
        if (rec) {
          result.factorRecs.push({ factor: f.text, recommendation: rec });
        }
      }
    });
    result.priorityOrder.push('factors');

    return result;
  }
};


// ══════════════════════════════════════
// UI CONTROLLER
// ══════════════════════════════════════

let currentRecord = null;
let chartInstances = {};

// ── Page Navigation ──
function switchPage(pageName) {
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-page').forEach(p => p.classList.remove('active'));
  document.querySelector(`.nav-tab[data-page="${pageName}"]`).classList.add('active');
  document.getElementById(`page-${pageName}`).classList.add('active');

  if (pageName === 'dashboard') refreshDashboard();
  if (pageName === 'data') refreshDataPage();
}

// ── Init ──
function init() {
  // Set respondent ID
  document.getElementById('respondent-id').value = DataStore.generateId();

  // Set today's date
  document.getElementById('respondent-date').valueAsDate = new Date();

  // Generate symptom checkboxes
  const symptomContainer = document.getElementById('symptom-container');
  SCORING_CONFIG.symptomLabels.forEach((label, i) => {
    symptomContainer.innerHTML += `
      <label class="checkbox-option">
        <input type="checkbox" id="symptom-${i}" onchange="updateSymptomCount()">
        <label for="symptom-${i}">${label}</label>
      </label>
    `;
  });

  // Generate danger sign checkboxes
  const dangerContainer = document.getElementById('danger-container');
  SCORING_CONFIG.dangerSigns.forEach((sign, i) => {
    dangerContainer.innerHTML += `
      <label class="danger-checkbox">
        <input type="checkbox" id="${sign.id}">
        <label for="${sign.id}">${sign.label}</label>
      </label>
    `;
  });

  // BMI auto-calculation
  document.getElementById('respondent-weight').addEventListener('input', updateBMI);
  document.getElementById('respondent-height').addEventListener('input', updateBMI);

  // Health warning
  document.querySelectorAll('input[name="q17"], input[name="q18"]').forEach(el => {
    el.addEventListener('change', updateHealthWarning);
  });

  // Live subtotal updates
  setupLiveScoring();
}

function setupLiveScoring() {
  // Menstrual
  document.querySelectorAll('input[name="q2"], input[name="q3"], input[name="q4"], input[name="q5"]').forEach(el => {
    el.addEventListener('change', () => updateSubtotal('menstrual'));
  });
  // Diet
  document.querySelectorAll('input[name="q6"], input[name="q7"], input[name="q8"], input[name="q9"], input[name="q10"], input[name="q11"]').forEach(el => {
    el.addEventListener('change', () => updateSubtotal('diet'));
  });
  // TTD
  document.querySelectorAll('input[name="q12"], input[name="q13"]').forEach(el => {
    el.addEventListener('change', () => updateSubtotal('ttd'));
  });
  // Health
  document.querySelectorAll('input[name="q15"], input[name="q16"], input[name="q17"], input[name="q18"]').forEach(el => {
    el.addEventListener('change', () => updateSubtotal('health'));
  });
  // Social
  document.querySelectorAll('input[name="q19"], input[name="q20"]').forEach(el => {
    el.addEventListener('change', () => updateSubtotal('social'));
  });
}

function updateSubtotal(section) {
  const answers = collectAnswers();
  let score = 0, max = 0;
  switch(section) {
    case 'menstrual':
      score = ScoringEngine.calculateMenstrual(answers).score;
      max = SCORING_CONFIG.maxScores.menstrual;
      break;
    case 'diet':
      score = ScoringEngine.calculateDiet(answers).score;
      max = SCORING_CONFIG.maxScores.diet;
      break;
    case 'ttd':
      score = ScoringEngine.calculateTTD(answers).score;
      max = SCORING_CONFIG.maxScores.ttd;
      break;
    case 'health':
      score = ScoringEngine.calculateHealth(answers).score;
      max = SCORING_CONFIG.maxScores.health;
      break;
    case 'social':
      score = ScoringEngine.calculateSocial(answers).score;
      max = SCORING_CONFIG.maxScores.social;
      break;
  }
  const el = document.getElementById(`${section}-subtotal`);
  if (el) el.textContent = `${score} / ${max}`;
}

function updateSymptomCount() {
  const count = SCORING_CONFIG.symptomLabels.reduce((sum, _, i) => {
    return sum + (document.getElementById(`symptom-${i}`).checked ? 1 : 0);
  }, 0);
  const total = SCORING_CONFIG.symptomLabels.length;
  document.getElementById('symptom-subtotal').textContent = `${count} / ${total}`;
  const summary = document.getElementById('symptom-summary');
  if (count > 0) {
    summary.classList.remove('hidden');
    summary.textContent = `${count} dari ${total} gejala dilaporkan.`;
  } else {
    summary.classList.add('hidden');
  }
}

function updateBMI() {
  const w = parseFloat(document.getElementById('respondent-weight').value);
  const h = parseFloat(document.getElementById('respondent-height').value);
  const display = document.getElementById('bmi-display');
  const val = document.getElementById('bmi-value');
  if (w > 0 && h > 0) {
    const hm = h / 100;
    const bmi = w / (hm * hm);
    val.textContent = bmi.toFixed(1);
    display.classList.remove('hidden');
  } else {
    display.classList.add('hidden');
  }
}

function updateHealthWarning() {
  const q17 = getRadioValue('q17');
  const q18 = getRadioValue('q18');
  const banner = document.getElementById('health-warning-banner');
  if (q17 === 'ya' || q18 === 'ya') {
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

// ── Menstrual Toggle ──
function handleMenstrualToggle() {
  const val = getRadioValue('q1');
  const questions = document.getElementById('menstrual-questions');
  const naBadge = document.getElementById('menstrual-na');

  if (val === 'belum') {
    questions.classList.add('disabled-block');
    naBadge.classList.remove('hidden');
    // Clear selections
    ['q2','q3','q4','q5'].forEach(q => {
      document.querySelectorAll(`input[name="${q}"]`).forEach(r => r.checked = false);
    });
  } else {
    questions.classList.remove('disabled-block');
    naBadge.classList.add('hidden');
  }
  updateSubtotal('menstrual');
}

// ── TTD Toggle ──
function handleTTDToggle() {
  const val = getRadioValue('q12');
  const wrapper = document.getElementById('q13-wrapper');
  const naBadge = document.getElementById('ttd-na');

  if (val === 'ya') {
    wrapper.classList.remove('disabled-block');
    naBadge.classList.add('hidden');
  } else {
    wrapper.classList.add('disabled-block');
    naBadge.classList.remove('hidden');
    document.querySelectorAll('input[name="q13"]').forEach(r => r.checked = false);
  }
  updateSubtotal('ttd');
}

// ── Chronic Disease Toggle ──
function handleChronicToggle() {
  const val = getRadioValue('q17');
  const detail = document.getElementById('q17-detail');
  if (val === 'ya') {
    detail.classList.remove('hidden');
  } else {
    detail.classList.add('hidden');
    document.getElementById('q17-disease-name').value = '';
  }
  updateHealthWarning();
  updateSubtotal('health');
}

// ── Collect Form Answers ──
function getRadioValue(name) {
  const el = document.querySelector(`input[name="${name}"]:checked`);
  return el ? el.value : '';
}

function collectAnswers() {
  return {
    q1: getRadioValue('q1'),
    q2: getRadioValue('q2'),
    q3: getRadioValue('q3'),
    q4: getRadioValue('q4'),
    q5: getRadioValue('q5'),
    q6: getRadioValue('q6'),
    q7: getRadioValue('q7'),
    q8: getRadioValue('q8'),
    q9: getRadioValue('q9'),
    q10: getRadioValue('q10'),
    q11: getRadioValue('q11'),
    q12: getRadioValue('q12'),
    q13: getRadioValue('q13'),
    q14: getRadioValue('q14'),
    q15: getRadioValue('q15'),
    q16: getRadioValue('q16'),
    q17: getRadioValue('q17'),
    q18: getRadioValue('q18'),
    q19: getRadioValue('q19'),
    q20: getRadioValue('q20'),
  };
}

function collectSymptoms() {
  return SCORING_CONFIG.symptomLabels.map((_, i) =>
    document.getElementById(`symptom-${i}`).checked
  );
}

function collectDangerFlags() {
  return SCORING_CONFIG.dangerSigns.map(sign =>
    document.getElementById(sign.id).checked
  );
}

// ── Validation ──
function validateForm() {
  const errors = [];
  const name = document.getElementById('respondent-name').value.trim();
  const age = document.getElementById('respondent-age').value;
  const cls = document.getElementById('respondent-class').value.trim();
  const school = document.getElementById('respondent-school').value.trim();
  const weight = document.getElementById('respondent-weight').value;
  const height = document.getElementById('respondent-height').value;

  if (!name) errors.push('Nama/inisial');
  if (!age) errors.push('Usia');
  if (!cls) errors.push('Kelas');
  if (!school) errors.push('Sekolah');
  if (!weight) errors.push('Berat badan');
  if (!height) errors.push('Tinggi badan');

  const answers = collectAnswers();

  // Required questions (unless branching makes them N/A)
  if (!answers.q1) errors.push('No.1 Status menstruasi');
  if (answers.q1 === 'ya') {
    if (!answers.q2) errors.push('No.2 Siklus menstruasi');
    if (!answers.q3) errors.push('No.3 Durasi menstruasi');
    if (!answers.q4) errors.push('No.4 Jumlah pembalut');
    if (!answers.q5) errors.push('No.5 Nyeri haid');
  }
  if (!answers.q6) errors.push('No.6 Protein hewani');
  if (!answers.q7) errors.push('No.7 Vegetarian');
  if (!answers.q8) errors.push('No.8 Sayuran hijau');
  if (!answers.q9) errors.push('No.9 Teh/kopi');
  if (!answers.q10) errors.push('No.10 Diet ketat');
  if (!answers.q11) errors.push('No.11 Vitamin C');
  if (!answers.q12) errors.push('No.12 TTD');
  if (answers.q12 === 'ya' && !answers.q13) errors.push('No.13 Kerutinan TTD');
  if (!answers.q15) errors.push('No.15 Cacingan');
  if (!answers.q16) errors.push('No.16 Sanitasi');
  if (!answers.q17) errors.push('No.17 Penyakit kronis');
  if (!answers.q18) errors.push('No.18 Perdarahan');
  if (!answers.q19) errors.push('No.19 Akses pangan');
  if (!answers.q20) errors.push('No.20 Edukasi anemia');

  return errors;
}

// ── Calculate & Save ──
function calculateAndSave() {
  const errors = validateForm();
  if (errors.length > 0) {
    alert('Data belum lengkap:\n• ' + errors.join('\n• '));
    return;
  }

  const answers = collectAnswers();
  const symptoms = collectSymptoms();
  const dangerFlags = collectDangerFlags();

  // Calculate all sections
  const sections = {
    menstrual: ScoringEngine.calculateMenstrual(answers),
    diet: ScoringEngine.calculateDiet(answers),
    ttd: ScoringEngine.calculateTTD(answers),
    health: ScoringEngine.calculateHealth(answers),
    symptoms: ScoringEngine.calculateSymptoms(symptoms),
    social: ScoringEngine.calculateSocial(answers),
  };

  const totalScore = ScoringEngine.calculateTotal(sections);
  const riskCategory = RiskClassifier.classify(totalScore);

  // Hb
  const hbRaw = document.getElementById('respondent-hb').value;
  const hbValue = hbRaw !== '' ? parseFloat(hbRaw) : null;
  const hbCategory = HbInterpreter.classify(hbValue);

  // Danger
  const hasDanger = DangerFlagChecker.check(dangerFlags);
  const activeFlags = DangerFlagChecker.getActiveFlags(dangerFlags);

  // Dominant factors
  const dominantFactors = DominantFactorAnalyzer.analyze(answers, sections);

  // Recommendations
  const recommendations = RecommendationEngine.generate(riskCategory, hbCategory, dominantFactors, hasDanger, activeFlags);

  // Identity
  const weight = parseFloat(document.getElementById('respondent-weight').value);
  const height = parseFloat(document.getElementById('respondent-height').value);
  const hm = height / 100;
  const bmi = weight / (hm * hm);

  const record = {
    id: document.getElementById('respondent-id').value,
    name: document.getElementById('respondent-name').value.trim(),
    age: parseInt(document.getElementById('respondent-age').value),
    class: document.getElementById('respondent-class').value.trim(),
    school: document.getElementById('respondent-school').value.trim(),
    weight,
    height,
    bmi: parseFloat(bmi.toFixed(1)),
    date: document.getElementById('respondent-date').value,
    hb: hbValue,
    answers,
    symptoms,
    dangerFlags,
    sections: {
      menstrual: { score: sections.menstrual.score, applicable: sections.menstrual.applicable },
      diet: { score: sections.diet.score },
      ttd: { score: sections.ttd.score, q13Applicable: sections.ttd.q13Applicable },
      health: { score: sections.health.score, showWarning: sections.health.showWarning },
      symptoms: { score: sections.symptoms.score, count: sections.symptoms.count, total: sections.symptoms.total },
      social: { score: sections.social.score },
    },
    totalScore,
    riskCategory,
    hbCategory,
    hasDanger,
    activeFlags,
    dominantFactors,
    recommendations,
    diseaseName: document.getElementById('q17-disease-name').value.trim(),
    q14Reason: answers.q14,
    timestamp: new Date().toISOString(),
  };

  // Save
  DataStore.save(record);
  currentRecord = record;

  // Show results
  renderIndividualResults(record);
  switchPage('individual');

  // Reset form for next entry
  setTimeout(() => {
    resetForm();
  }, 500);
}

// ── Reset Form ──
function resetForm() {
  // Clear all inputs
  document.querySelectorAll('#page-questionnaire input[type="text"], #page-questionnaire input[type="number"], #page-questionnaire input[type="date"]').forEach(el => {
    if (el.id === 'respondent-id') {
      el.value = DataStore.generateId();
    } else if (el.id === 'respondent-date') {
      el.valueAsDate = new Date();
    } else {
      el.value = '';
    }
  });

  // Clear radios
  document.querySelectorAll('#page-questionnaire input[type="radio"]').forEach(el => el.checked = false);

  // Clear checkboxes
  document.querySelectorAll('#page-questionnaire input[type="checkbox"]').forEach(el => el.checked = false);

  // Reset toggles
  const menstrualQuestions = document.getElementById('menstrual-questions');
  menstrualQuestions.classList.remove('disabled-block');
  document.getElementById('menstrual-na').classList.add('hidden');

  const q13Wrapper = document.getElementById('q13-wrapper');
  q13Wrapper.classList.remove('disabled-block');
  document.getElementById('ttd-na').classList.add('hidden');

  document.getElementById('q17-detail').classList.add('hidden');
  document.getElementById('health-warning-banner').classList.add('hidden');
  document.getElementById('bmi-display').classList.add('hidden');

  // Reset subtotals
  ['menstrual', 'diet', 'ttd', 'health', 'social'].forEach(s => {
    const el = document.getElementById(`${s}-subtotal`);
    if (el) el.textContent = `0 / ${SCORING_CONFIG.maxScores[s]}`;
  });
  document.getElementById('symptom-subtotal').textContent = `0 / ${SCORING_CONFIG.maxScores.symptom}`;
  document.getElementById('symptom-summary').classList.add('hidden');
}

// ══════════════════════════════════════
// RENDER INDIVIDUAL RESULTS
// ══════════════════════════════════════

function renderIndividualResults(record) {
  document.getElementById('individual-empty').classList.add('hidden');
  document.getElementById('individual-content').classList.remove('hidden');

  // Danger banner
  const dangerBanner = document.getElementById('result-danger-banner');
  if (record.hasDanger) {
    dangerBanner.classList.remove('hidden');
  } else {
    dangerBanner.classList.add('hidden');
  }

  // Header
  document.getElementById('result-name').textContent = record.name;
  document.getElementById('result-meta').textContent =
    `ID: ${record.id} | Usia: ${record.age} tahun | Kelas: ${record.class} | Sekolah: ${record.school} | Tanggal: ${formatDate(record.date)}`;
  document.getElementById('result-bmi-info').textContent =
    `BB: ${record.weight} kg | TB: ${record.height} cm | BMI: ${record.bmi} kg/m² (informasi saja)`;

  // Gauge
  renderGauge(record.totalScore, record.riskCategory);

  // Risk interpretation
  document.getElementById('result-risk-interpretation').textContent =
    RiskClassifier.getInterpretation(record.riskCategory);

  // Subscores
  renderSubscores(record);

  // Dominant factors
  renderDominantFactors(record.dominantFactors);

  // Hb card
  renderHbCard(record);

  // Age note
  const ageNote = document.getElementById('result-age-note');
  if (record.age >= 12 && record.age <= 14) {
    ageNote.classList.remove('hidden');
    ageNote.innerHTML = `<span class="material-icons-round" style="font-size:16px; vertical-align:middle">child_care</span> ${SCORING_CONFIG.messages.ageNote}`;
  } else {
    ageNote.classList.add('hidden');
  }

  // Recommendations
  renderRecommendations(record.recommendations, record.riskCategory, record.hbCategory);
}

function renderGauge(score, category) {
  const container = document.getElementById('result-gauge');
  const maxScore = SCORING_CONFIG.maxScores.total;
  const color = RiskClassifier.getColor(category);
  const label = RiskClassifier.getLabel(category);

  // Gauge angle: 0 to 180 degrees
  const angle = Math.min((score / maxScore) * 180, 180);

  container.innerHTML = `
    <svg class="gauge-svg" viewBox="0 0 280 160">
      <!-- Background arc -->
      <path d="M 30 140 A 110 110 0 0 1 250 140" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="20" stroke-linecap="round"/>
      <!-- Green zone (0-8): 0° to ~37.9° -->
      <path d="M 30 140 A 110 110 0 0 1 ${arcPoint(8, maxScore, 110)}" fill="none" stroke="${SCORING_CONFIG.riskCategories.low.color}" stroke-width="20" stroke-linecap="round" opacity="0.3"/>
      <!-- Orange zone (9-18): ~42.6° to ~85.3° -->
      <path d="${arcPath(9, 18, maxScore, 110)}" fill="none" stroke="${SCORING_CONFIG.riskCategories.medium.color}" stroke-width="20" opacity="0.3"/>
      <!-- Red zone (19-38): ~90° to 180° -->
      <path d="${arcPath(19, maxScore, maxScore, 110)}" fill="none" stroke="${SCORING_CONFIG.riskCategories.high.color}" stroke-width="20" stroke-linecap="round" opacity="0.3"/>
      <!-- Needle -->
      <line x1="140" y1="140" x2="${needleX(angle)}" y2="${needleY(angle)}" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="140" cy="140" r="6" fill="${color}"/>
      <circle cx="140" cy="140" r="3" fill="var(--bg-primary)"/>
    </svg>
    <div class="gauge-label">Skor Total</div>
    <div class="gauge-score" style="color:${color}">${score} <span style="font-size:1rem; font-weight:400; color:var(--text-muted)">/ ${maxScore}</span></div>
    <div class="gauge-category" style="background:${RiskClassifier.getColorLight(category)}; color:${color}">${label}</div>
  `;
}

function arcPoint(score, max, r) {
  const angle = (score / max) * Math.PI;
  const cx = 140, cy = 140;
  const x = cx - r * Math.cos(angle);
  const y = cy - r * Math.sin(angle);
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

function arcPath(startScore, endScore, max, r) {
  const cx = 140, cy = 140;
  const startAngle = (startScore / max) * Math.PI;
  const endAngle = (endScore / max) * Math.PI;
  const x1 = cx - r * Math.cos(startAngle);
  const y1 = cy - r * Math.sin(startAngle);
  const x2 = cx - r * Math.cos(endAngle);
  const y2 = cy - r * Math.sin(endAngle);
  const largeArc = (endAngle - startAngle) > Math.PI ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function needleX(angleDeg) {
  const rad = (180 - angleDeg) * Math.PI / 180;
  return (140 + 90 * Math.cos(rad)).toFixed(1);
}

function needleY(angleDeg) {
  const rad = (180 - angleDeg) * Math.PI / 180;
  return (140 - 90 * Math.sin(rad)).toFixed(1);
}

function renderSubscores(record) {
  const container = document.getElementById('result-subscores');
  const sections = [
    { label: 'Riwayat Menstruasi', score: record.sections.menstrual.score, max: SCORING_CONFIG.maxScores.menstrual, na: !record.sections.menstrual.applicable },
    { label: 'Pola Konsumsi', score: record.sections.diet.score, max: SCORING_CONFIG.maxScores.diet },
    { label: 'Tablet Tambah Darah', score: record.sections.ttd.score, max: SCORING_CONFIG.maxScores.ttd },
    { label: 'Kesehatan & Infeksi', score: record.sections.health.score, max: SCORING_CONFIG.maxScores.health },
    { label: 'Gejala Klinis', score: record.sections.symptoms.score, max: SCORING_CONFIG.maxScores.symptom },
    { label: 'Sosial & Pengetahuan', score: record.sections.social.score, max: SCORING_CONFIG.maxScores.social },
  ];

  container.innerHTML = sections.map(s => {
    const pct = s.max > 0 ? (s.score / s.max) * 100 : 0;
    const color = pct > 60 ? 'var(--danger)' : pct > 30 ? 'var(--warning)' : 'var(--success)';
    const naText = s.na ? ' <span class="badge badge-muted" style="font-size:0.65rem">N/A</span>' : '';
    return `
      <div class="subscore-item">
        <span class="subscore-label">${s.label}${naText}</span>
        <div class="subscore-bar-wrap">
          <div class="subscore-bar" style="width:${pct}%; background:${color}"></div>
        </div>
        <span class="subscore-value">${s.score} / ${s.max}</span>
      </div>
    `;
  }).join('');
}

function renderDominantFactors(factors) {
  const container = document.getElementById('result-dominant-factors');
  if (factors.length === 0) {
    container.innerHTML = '<p style="font-size:0.85rem; color:var(--text-muted); padding:var(--space-sm)">Tidak ada faktor risiko dominan yang teridentifikasi.</p>';
    return;
  }
  container.innerHTML = factors.map(f => `
    <div class="factor-item">
      <span class="factor-score">${f.score} poin</span>
      <span class="factor-text">${f.text}</span>
    </div>
  `).join('');
}

function renderHbCard(record) {
  const card = document.getElementById('result-hb-card');
  const cat = record.hbCategory;

  if (cat === 'unchecked') {
    card.innerHTML = `
      <div style="text-align:center; padding:var(--space-xl)">
        <span class="material-icons-round" style="font-size:48px; color:var(--text-muted); display:block; margin-bottom:var(--space-sm)">science</span>
        <h4 style="color:var(--text-muted); margin-bottom:var(--space-sm)">${SCORING_CONFIG.messages.hbNotChecked}</h4>
        <p style="font-size:0.82rem; color:var(--text-muted)">${SCORING_CONFIG.messages.hbNotCheckedNote}</p>
      </div>
    `;
    return;
  }

  const color = HbInterpreter.getColor(cat);
  const colorLight = HbInterpreter.getColorLight(cat);
  const label = HbInterpreter.getLabel(cat);
  const followUp = HbInterpreter.getFollowUp(cat);

  let severeWarning = '';
  if (cat === 'severe') {
    severeWarning = `
      <div class="banner banner-danger" style="margin-top:var(--space-md)">
        <span class="material-icons-round">emergency</span>
        <span class="banner-text">${SCORING_CONFIG.messages.severAnemiaWarning}</span>
      </div>
    `;
  }

  card.innerHTML = `
    <div style="text-align:center; padding:var(--space-md)">
      <div class="hb-value-display" style="color:${color}">${record.hb}<span class="hb-unit"> g/dL</span></div>
      <div class="gauge-category" style="background:${colorLight}; color:${color}; display:inline-block">${label}</div>
      ${severeWarning}
      <div style="text-align:left; margin-top:var(--space-lg)">
        <h4 style="margin-bottom:var(--space-sm); color:var(--text-primary)">Tindak Lanjut:</h4>
        <ul style="list-style:none; padding:0">
          ${followUp.map(f => `<li style="font-size:0.82rem; color:var(--text-secondary); padding:3px 0 3px 16px; position:relative"><span style="position:absolute;left:0;color:var(--text-muted)">•</span>${f}</li>`).join('')}
        </ul>
      </div>
    </div>
  `;
}

function renderRecommendations(recs, riskCat, hbCat) {
  const container = document.getElementById('result-recommendations');
  let html = '';

  // Danger referral
  if (recs.dangerReferral) {
    html += `
      <div class="rec-card rec-referral">
        <h4 style="color:var(--danger)"><span class="material-icons-round" style="font-size:18px">emergency</span> Rujukan Segera</h4>
        <p style="font-size:0.85rem; color:var(--danger); font-weight:500; margin-bottom:var(--space-sm)">${recs.dangerReferral.message}</p>
        <p style="font-size:0.8rem; color:var(--text-secondary)">Tanda bahaya: ${recs.dangerReferral.flags.join(', ')}</p>
      </div>
    `;
  }

  // Matrix recommendation
  if (recs.matrixRec.length > 0) {
    html += `
      <div class="rec-card rec-risk">
        <h4 style="color:var(--accent-secondary)"><span class="material-icons-round" style="font-size:18px">checklist</span> Rekomendasi Berdasarkan Kategori Risiko & Status Hb</h4>
        <ul>${recs.matrixRec.map(r => `<li>${r}</li>`).join('')}</ul>
      </div>
    `;
  }

  // Hb-specific
  if (recs.hbRec.length > 0) {
    html += `
      <div class="rec-card rec-hb">
        <h4 style="color:var(--info)"><span class="material-icons-round" style="font-size:18px">bloodtype</span> Tindak Lanjut Berdasarkan Status Hb</h4>
        <ul>${recs.hbRec.map(r => `<li>${r}</li>`).join('')}</ul>
      </div>
    `;
  }

  // Factor-specific
  if (recs.factorRecs.length > 0) {
    html += `
      <div class="rec-card rec-factor">
        <h4 style="color:var(--warning)"><span class="material-icons-round" style="font-size:18px">tips_and_updates</span> Rekomendasi Berdasarkan Faktor Dominan</h4>
        <ul>${recs.factorRecs.map(r => `<li><strong>${r.factor}:</strong> ${r.recommendation}</li>`).join('')}</ul>
      </div>
    `;
  }

  container.innerHTML = html;
}

// ══════════════════════════════════════
// DASHBOARD AGREGAT
// ══════════════════════════════════════

function refreshDashboard() {
  const allData = DataStore.getAll();
  if (allData.length === 0) {
    document.getElementById('dashboard-empty').classList.remove('hidden');
    document.getElementById('dashboard-content').classList.add('hidden');
    return;
  }
  document.getElementById('dashboard-empty').classList.add('hidden');
  document.getElementById('dashboard-content').classList.remove('hidden');

  // Populate filter options
  populateFilters(allData);

  // Apply filters
  const filtered = applyFilters(allData);

  // Render KPIs
  renderDashboardKPIs(filtered);

  // Render charts
  renderDashboardCharts(filtered);

  // Render table
  renderDashboardTable(filtered);
}

function populateFilters(data) {
  const schools = [...new Set(data.map(d => d.school))].sort();
  const classes = [...new Set(data.map(d => d.class))].sort();
  const ages = [...new Set(data.map(d => d.age))].sort((a,b) => a-b);

  populateSelect('filter-school', schools);
  populateSelect('filter-class', classes);
  populateSelect('filter-age', ages);
}

function populateSelect(id, options) {
  const el = document.getElementById(id);
  const currentVal = el.value;
  el.innerHTML = '<option value="">Semua</option>';
  options.forEach(o => {
    el.innerHTML += `<option value="${o}">${o}</option>`;
  });
  el.value = currentVal;
}

function applyFilters(data) {
  const school = document.getElementById('filter-school').value;
  const cls = document.getElementById('filter-class').value;
  const age = document.getElementById('filter-age').value;
  const risk = document.getElementById('filter-risk').value;
  const hb = document.getElementById('filter-hb').value;
  const ttd = document.getElementById('filter-ttd').value;
  const danger = document.getElementById('filter-danger').value;
  const period = document.getElementById('filter-period').value;

  return data.filter(d => {
    if (school && d.school !== school) return false;
    if (cls && d.class !== cls) return false;
    if (age && d.age !== parseInt(age)) return false;
    if (risk && d.riskCategory !== risk) return false;
    if (hb && d.hbCategory !== hb) return false;
    if (danger === 'yes' && !d.hasDanger) return false;
    if (danger === 'no' && d.hasDanger) return false;
    if (period && d.date && !d.date.startsWith(period)) return false;
    if (ttd) {
      const ans = d.answers;
      if (ttd === 'rutin' && !(ans.q12 === 'ya' && ans.q13 === 'rutin')) return false;
      if (ttd === 'tidak_rutin' && !(ans.q12 === 'ya' && ans.q13 !== 'rutin')) return false;
      if (ttd === 'tidak_dapat' && ans.q12 === 'ya') return false;
    }
    return true;
  });
}

// Attach filter change handlers
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#dashboard-filters select, #dashboard-filters input').forEach(el => {
    el.addEventListener('change', refreshDashboard);
  });
});

function renderDashboardKPIs(data) {
  const total = data.length;
  const lowCount = data.filter(d => d.riskCategory === 'low').length;
  const medCount = data.filter(d => d.riskCategory === 'medium').length;
  const highCount = data.filter(d => d.riskCategory === 'high').length;
  const uncheckedHb = data.filter(d => d.hbCategory === 'unchecked').length;
  const normalHb = data.filter(d => d.hbCategory === 'normal').length;
  const mildHb = data.filter(d => d.hbCategory === 'mild').length;
  const modHb = data.filter(d => d.hbCategory === 'moderate').length;
  const sevHb = data.filter(d => d.hbCategory === 'severe').length;
  const dangerCount = data.filter(d => d.hasDanger).length;
  const avgScore = total > 0 ? (data.reduce((s, d) => s + d.totalScore, 0) / total).toFixed(1) : 0;

  // TTD compliance
  const ttdRoutinCount = data.filter(d => d.answers.q12 === 'ya' && d.answers.q13 === 'rutin').length;
  const ttdPct = total > 0 ? ((ttdRoutinCount / total) * 100).toFixed(1) : 0;

  const pct = (n) => total > 0 ? ((n / total) * 100).toFixed(1) : 0;

  const kpis = [
    { icon: 'groups', label: 'Total Responden', value: total, bg: 'var(--accent-primary)' },
    { icon: 'check_circle', label: 'Risiko Rendah', value: `${lowCount} (${pct(lowCount)}%)`, bg: 'var(--success)' },
    { icon: 'warning', label: 'Risiko Sedang', value: `${medCount} (${pct(medCount)}%)`, bg: 'var(--warning)' },
    { icon: 'dangerous', label: 'Risiko Tinggi', value: `${highCount} (${pct(highCount)}%)`, bg: 'var(--danger)' },
    { icon: 'science', label: 'Hb Belum Diperiksa', value: uncheckedHb, bg: '#64748b' },
    { icon: 'bloodtype', label: 'Hb Normal', value: normalHb, bg: 'var(--success)' },
    { icon: 'monitor_heart', label: 'Anemia (R+S+B)', value: `${mildHb + modHb + sevHb}`, bg: 'var(--orange)', sub: `Ringan: ${mildHb} | Sedang: ${modHb} | Berat: ${sevHb}` },
    { icon: 'emergency', label: 'Tanda Bahaya', value: dangerCount, bg: dangerCount > 0 ? 'var(--danger)' : '#64748b' },
    { icon: 'medication', label: 'Rutin TTD', value: `${ttdPct}%`, bg: 'var(--info)', sub: `${ttdRoutinCount} dari ${total}` },
    { icon: 'analytics', label: 'Rata-rata Skor', value: avgScore, bg: 'var(--accent-secondary)' },
  ];

  document.getElementById('dashboard-kpis').innerHTML = kpis.map(k => `
    <div class="kpi-card">
      <div class="kpi-icon" style="background:${k.bg}"><span class="material-icons-round">${k.icon}</span></div>
      <div class="kpi-info">
        <span class="kpi-label">${k.label}</span>
        <span class="kpi-value" style="font-size:1.2rem">${k.value}</span>
        ${k.sub ? `<span class="kpi-sub">${k.sub}</span>` : ''}
      </div>
    </div>
  `).join('');
}

function renderDashboardCharts(data) {
  if (typeof Chart === 'undefined') return;

  // Destroy existing charts
  Object.values(chartInstances).forEach(c => c.destroy());
  chartInstances = {};

  const total = data.length;
  if (total === 0) return;

  // 1. Risk distribution (donut)
  const riskCounts = {
    low: data.filter(d => d.riskCategory === 'low').length,
    medium: data.filter(d => d.riskCategory === 'medium').length,
    high: data.filter(d => d.riskCategory === 'high').length,
  };

  chartInstances.risk = new Chart(document.getElementById('chart-risk-dist'), {
    type: 'doughnut',
    data: {
      labels: ['Risiko Rendah', 'Risiko Sedang', 'Risiko Tinggi'],
      datasets: [{
        data: [riskCounts.low, riskCounts.medium, riskCounts.high],
        backgroundColor: ['#22c55e', '#f59e0b', '#ef4444'],
        borderWidth: 0,
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#94a3b8', font: { family: 'Inter' } } }
      }
    }
  });

  // 2. Hb distribution (bar)
  const hbCounts = {
    normal: data.filter(d => d.hbCategory === 'normal').length,
    mild: data.filter(d => d.hbCategory === 'mild').length,
    moderate: data.filter(d => d.hbCategory === 'moderate').length,
    severe: data.filter(d => d.hbCategory === 'severe').length,
    unchecked: data.filter(d => d.hbCategory === 'unchecked').length,
  };

  chartInstances.hb = new Chart(document.getElementById('chart-hb-dist'), {
    type: 'bar',
    data: {
      labels: ['Normal', 'Ringan', 'Sedang', 'Berat', 'Belum Diperiksa'],
      datasets: [{
        data: [hbCounts.normal, hbCounts.mild, hbCounts.moderate, hbCounts.severe, hbCounts.unchecked],
        backgroundColor: ['#22c55e', '#f59e0b', '#f97316', '#ef4444', '#64748b'],
        borderWidth: 0,
        borderRadius: 6,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { color: '#94a3b8', font: { family: 'Inter' } }, grid: { color: 'rgba(255,255,255,0.05)' } },
        x: { ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } }, grid: { display: false } }
      }
    }
  });

  // 3. Top 5 risk factors (horizontal bar)
  const factorMap = {};
  data.forEach(d => {
    (d.dominantFactors || []).forEach(f => {
      factorMap[f.text] = (factorMap[f.text] || 0) + 1;
    });
  });
  const topFactors = Object.entries(factorMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  chartInstances.factors = new Chart(document.getElementById('chart-top-factors'), {
    type: 'bar',
    data: {
      labels: topFactors.map(f => truncate(f[0], 40)),
      datasets: [{
        data: topFactors.map(f => f[1]),
        backgroundColor: '#818cf8',
        borderWidth: 0,
        borderRadius: 6,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, ticks: { color: '#94a3b8', font: { family: 'Inter' } }, grid: { color: 'rgba(255,255,255,0.05)' } },
        y: { ticks: { color: '#94a3b8', font: { family: 'Inter', size: 11 } }, grid: { display: false } }
      }
    }
  });

  // 4. Average scores per section (radar)
  const avgScores = {
    menstrual: avg(data.map(d => d.sections.menstrual.score)),
    diet: avg(data.map(d => d.sections.diet.score)),
    ttd: avg(data.map(d => d.sections.ttd.score)),
    health: avg(data.map(d => d.sections.health.score)),
    symptoms: avg(data.map(d => d.sections.symptoms.score)),
    social: avg(data.map(d => d.sections.social.score)),
  };

  chartInstances.avgScores = new Chart(document.getElementById('chart-avg-scores'), {
    type: 'radar',
    data: {
      labels: ['Menstruasi', 'Pola Konsumsi', 'TTD', 'Kesehatan', 'Gejala Klinis', 'Sosial'],
      datasets: [{
        label: 'Rata-rata Skor',
        data: [avgScores.menstrual, avgScores.diet, avgScores.ttd, avgScores.health, avgScores.symptoms, avgScores.social],
        backgroundColor: 'rgba(99,102,241,0.2)',
        borderColor: '#6366f1',
        pointBackgroundColor: '#6366f1',
        borderWidth: 2,
      }]
    },
    options: {
      responsive: true,
      scales: {
        r: {
          beginAtZero: true,
          ticks: { color: '#94a3b8', backdropColor: 'transparent', font: { family: 'Inter' } },
          grid: { color: 'rgba(255,255,255,0.08)' },
          pointLabels: { color: '#94a3b8', font: { family: 'Inter', size: 11 } },
          angleLines: { color: 'rgba(255,255,255,0.08)' }
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function renderDashboardTable(data) {
  const tbody = document.getElementById('dashboard-table-body');
  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="11" style="text-align:center; padding:var(--space-xl); color:var(--text-muted)">Tidak ada data yang sesuai filter.</td></tr>';
    return;
  }

  tbody.innerHTML = data.map(d => {
    const riskBadge = getBadgeClass(d.riskCategory);
    const hbBadge = getHbBadgeClass(d.hbCategory);
    return `
      <tr>
        <td>${d.id}</td>
        <td>${d.name}</td>
        <td>${d.age}</td>
        <td>${d.class}</td>
        <td>${d.school}</td>
        <td><strong>${d.totalScore}</strong></td>
        <td><span class="badge ${riskBadge}">${RiskClassifier.getLabel(d.riskCategory)}</span></td>
        <td>${d.hb !== null ? d.hb : '—'}</td>
        <td><span class="badge ${hbBadge}">${HbInterpreter.getLabel(d.hbCategory)}</span></td>
        <td>${d.hasDanger ? '<span class="badge badge-danger">⚠ Ya</span>' : '<span class="badge badge-muted">Tidak</span>'}</td>
        <td><button class="table-action-btn" onclick="viewRecord('${d.id}')">Lihat</button></td>
      </tr>
    `;
  }).join('');
}


// ══════════════════════════════════════
// DATA & EXPORT PAGE
// ══════════════════════════════════════

function refreshDataPage() {
  const data = DataStore.getAll();
  if (data.length === 0) {
    document.getElementById('data-empty').classList.remove('hidden');
    document.getElementById('data-content').classList.add('hidden');
    return;
  }
  document.getElementById('data-empty').classList.add('hidden');
  document.getElementById('data-content').classList.remove('hidden');

  // Summary KPIs
  const total = data.length;
  const schools = [...new Set(data.map(d => d.school))].length;
  const classes = [...new Set(data.map(d => d.class))].length;

  document.getElementById('data-summary-kpis').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-icon" style="background:var(--accent-primary)"><span class="material-icons-round">groups</span></div>
      <div class="kpi-info"><span class="kpi-label">Total Responden</span><span class="kpi-value">${total}</span></div>
    </div>
    <div class="kpi-card">
      <div class="kpi-icon" style="background:var(--info)"><span class="material-icons-round">school</span></div>
      <div class="kpi-info"><span class="kpi-label">Sekolah</span><span class="kpi-value">${schools}</span></div>
    </div>
    <div class="kpi-card">
      <div class="kpi-icon" style="background:var(--warning)"><span class="material-icons-round">class</span></div>
      <div class="kpi-info"><span class="kpi-label">Kelas</span><span class="kpi-value">${classes}</span></div>
    </div>
  `;

  // Full table
  const tbody = document.getElementById('data-full-table-body');
  tbody.innerHTML = data.map(d => {
    const riskBadge = getBadgeClass(d.riskCategory);
    const hbBadge = getHbBadgeClass(d.hbCategory);
    return `
      <tr>
        <td>${d.id}</td>
        <td>${d.name}</td>
        <td>${d.age}</td>
        <td>${d.class}</td>
        <td>${d.school}</td>
        <td>${d.weight}</td>
        <td>${d.height}</td>
        <td>${d.bmi}</td>
        <td>${d.hb !== null ? d.hb : '—'}</td>
        <td><strong>${d.totalScore}</strong></td>
        <td><span class="badge ${riskBadge}">${RiskClassifier.getLabel(d.riskCategory)}</span></td>
        <td><span class="badge ${hbBadge}">${HbInterpreter.getLabel(d.hbCategory)}</span></td>
        <td>${d.hasDanger ? '<span class="badge badge-danger">⚠</span>' : '—'}</td>
        <td>${formatDate(d.date)}</td>
        <td>
          <button class="table-action-btn" onclick="viewRecord('${d.id}')" title="Lihat hasil">👁</button>
          <button class="table-action-btn" onclick="deleteRecord('${d.id}')" title="Hapus" style="margin-left:4px">🗑</button>
        </td>
      </tr>
    `;
  }).join('');
}

function viewRecord(id) {
  const record = DataStore.getById(id);
  if (!record) { alert('Data tidak ditemukan.'); return; }
  currentRecord = record;
  renderIndividualResults(record);
  switchPage('individual');
}

function deleteRecord(id) {
  if (!confirm(`Hapus data responden ${id}?`)) return;
  DataStore.deleteById(id);
  refreshDataPage();
  refreshDashboard();
}

function clearAllData() {
  if (!confirm('Apakah Anda yakin ingin menghapus SEMUA data? Tindakan ini tidak dapat dibatalkan.')) return;
  DataStore.clearAll();
  refreshDataPage();
  refreshDashboard();
  // Reset respondent ID
  document.getElementById('respondent-id').value = DataStore.generateId();
}


// ══════════════════════════════════════
// EXPORT FUNCTIONS
// ══════════════════════════════════════

function exportCSV() {
  const data = DataStore.getAll();
  if (data.length === 0) { alert('Tidak ada data untuk diekspor.'); return; }

  const headers = ['ID', 'Inisial', 'Usia', 'Kelas', 'Sekolah', 'BB_kg', 'TB_cm', 'BMI', 'Hb',
    'Skor_Menstruasi', 'Skor_Konsumsi', 'Skor_TTD', 'Skor_Kesehatan', 'Skor_Gejala', 'Skor_Sosial',
    'Skor_Total', 'Kategori_Risiko', 'Status_Hb', 'Tanda_Bahaya', 'Tanggal'];

  const rows = data.map(d => [
    d.id,
    d.name,
    d.age,
    d.class,
    d.school,
    d.weight,
    d.height,
    d.bmi,
    d.hb !== null ? d.hb : '',
    d.sections.menstrual.score,
    d.sections.diet.score,
    d.sections.ttd.score,
    d.sections.health.score,
    d.sections.symptoms.score,
    d.sections.social.score,
    d.totalScore,
    RiskClassifier.getLabel(d.riskCategory),
    HbInterpreter.getLabel(d.hbCategory),
    d.hasDanger ? 'Ya' : 'Tidak',
    d.date,
  ]);

  let csv = '\uFEFF'; // BOM for Excel
  csv += headers.join(',') + '\n';
  rows.forEach(row => {
    csv += row.map(v => `"${v}"`).join(',') + '\n';
  });

  downloadFile(csv, 'data_skrining_anemia.csv', 'text/csv;charset=utf-8');
}

function exportIndividualPDF() {
  if (!currentRecord) { alert('Tidak ada data individu untuk diekspor.'); return; }
  const content = document.getElementById('individual-content');
  const opt = {
    margin: 10,
    filename: `hasil_skrining_${currentRecord.id}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#0a0e1a' },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  if (typeof html2pdf !== 'undefined') {
    html2pdf().set(opt).from(content).save();
  } else {
    window.print();
  }
}

function exportDashboardPDF() {
  const content = document.getElementById('dashboard-content');
  if (!content || content.classList.contains('hidden')) {
    alert('Tidak ada data dashboard untuk diekspor.');
    return;
  }
  const opt = {
    margin: 10,
    filename: 'rekap_dashboard_skrining_anemia.pdf',
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#0a0e1a' },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
  };

  if (typeof html2pdf !== 'undefined') {
    html2pdf().set(opt).from(content).save();
  } else {
    window.print();
  }
}


// ══════════════════════════════════════
// UTILITY FUNCTIONS
// ══════════════════════════════════════

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function avg(arr) {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function truncate(str, max) {
  return str.length > max ? str.substring(0, max) + '…' : str;
}

function getBadgeClass(riskCat) {
  switch(riskCat) {
    case 'low': return 'badge-success';
    case 'medium': return 'badge-warning';
    case 'high': return 'badge-danger';
    default: return 'badge-muted';
  }
}

function getHbBadgeClass(hbCat) {
  switch(hbCat) {
    case 'normal': return 'badge-success';
    case 'mild': return 'badge-warning';
    case 'moderate': return 'badge-orange';
    case 'severe': return 'badge-danger';
    default: return 'badge-muted';
  }
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


// ── Initialize on DOM ready ──
document.addEventListener('DOMContentLoaded', init);
