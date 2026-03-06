/**
 * TCM Diagnostic Expert System Engine (V2 - Scoring Based)
 * Determines syndrome based on a weighted scoring of multiple symptom dimensions
 * covering the "Ten Inquiries".
 */

// --- 1. KNOWLEDGE BASE & TAGS ---
// Tags map to Eight Principles & Zang-Fu
const TAG_YIN_DEF = 'yin_def';
const TAG_YANG_DEF = 'yang_def';
const TAG_QI_DEF = 'qi_def';
const TAG_BLOOD_DEF = 'blood_def';
const TAG_HEAT = 'heat';
const TAG_COLD = 'cold';
const TAG_DAMP = 'damp';
const TAG_PHLEGM = 'phlegm';
const TAG_STASIS = 'stasis';
const TAG_LV_QI_STAG = 'lv_qi_stag';
const TAG_SP_DEF = 'sp_def';
const TAG_HT_FIRE = 'ht_fire';
const TAG_LU_DEF = 'lu_def';
const TAG_KI_DEF = 'ki_def';

// 1.1 Primary Complaints (主症)
const primaryConditions = [
    { id: "insomnia", icon: "fa-bed", en: "Insomnia / Poor Sleep", zh: "失眠 / 睡眠障碍" },
    { id: "headache", icon: "fa-head-side-virus", en: "Headache / Dizziness", zh: "头痛 / 眩晕" },
    { id: "stomachache", icon: "fa-stomach", en: "Stomachache / Indigestion", zh: "胃痛 / 消化不良" },
    { id: "backpain", icon: "fa-child", en: "Lower Back Pain", zh: "腰痛" },
    { id: "cough", icon: "fa-head-side-cough", en: "Cough / Asthma", zh: "咳嗽 / 气喘" },
    { id: "fatigue", icon: "fa-battery-quarter", en: "Chronic Fatigue", zh: "慢性疲劳 / 乏力" }
];

// 1.2 Accompanying Symptoms (兼症)
const secondarySymptoms = [
    { id: "dizziness", en: "Dizziness / Vertigo", zh: "头晕目眩", tags: [TAG_LV_QI_STAG, TAG_QI_DEF, TAG_PHLEGM] },
    { id: "palpitations", en: "Palpitations", zh: "心悸", tags: [TAG_HT_FIRE, TAG_QI_DEF, TAG_BLOOD_DEF] },
    { id: "chest_tightness", en: "Chest Tightness", zh: "胸闷", tags: [TAG_PHLEGM, TAG_LV_QI_STAG] },
    { id: "tinnitus", en: "Tinnitus (Ringing in ears)", zh: "耳鸣", tags: [TAG_KI_DEF, TAG_YIN_DEF] },
    { id: "dry_mouth", en: "Dry Mouth / Throat", zh: "口干咽燥", tags: [TAG_YIN_DEF, TAG_HEAT] },
    { id: "bitter_taste", en: "Bitter Taste in Mouth", zh: "口苦", tags: [TAG_HEAT, TAG_LV_QI_STAG] },
    { id: "numbness", en: "Limb Numbness", zh: "肢体麻木", tags: [TAG_BLOOD_DEF, TAG_STASIS] }
];

// 1.3 Detailed Inquiries (十问)
const detailedQuestions = {
    sleep: {
        id: "q_sleep",
        en: "How is your sleep and emotional state?",
        zh: "您的睡眠和精神状态如何？",
        options: [
            { id: "diff_fall", en: "Difficulty falling asleep, vivid dreams, anxiety", zh: "入睡困难，多梦，易焦虑", tags: [TAG_HT_FIRE, TAG_BLOOD_DEF] },
            { id: "wake_freq", en: "Waking up easily, irritability, short temper", zh: "睡眠浅易醒，急躁易怒", tags: [TAG_LV_QI_STAG, TAG_HEAT] },
            { id: "lethargy", en: "Lethargy, sleeping too much, feeling heavy", zh: "嗜睡，头身困重，精神萎靡", tags: [TAG_DAMP, TAG_SP_DEF] },
            { id: "normal_sleep", en: "Normal sleep", zh: "睡眠基本正常", tags: [] }
        ]
    },
    diet: {
        id: "q_diet",
        en: "How is your appetite and digestion?",
        zh: "您的胃口和二便（大小便）情况如何？",
        options: [
            { id: "poor_appetite", en: "Poor appetite, loose stools, bloating after meals", zh: "食欲不振，食后胀满，大便不成形 (便溏)", tags: [TAG_SP_DEF, TAG_QI_DEF] },
            { id: "acid", en: "Acid regurgitation, belching, foul breath", zh: "嗳气翻酸，口臭，大便黏腻", tags: [TAG_DAMP, TAG_HEAT] },
            { id: "constipation", en: "Dry stools / Constipation", zh: "大便干结 / 便秘", tags: [TAG_HEAT, TAG_YIN_DEF] },
            { id: "normal_diet", en: "Normal appetite and digestion", zh: "饮食二便基本正常", tags: [] }
        ]
    },
    chills_fever: {
        id: "q_temp",
        en: "Do you experience abnormal temperature or sweating?",
        zh: "您是否有异常的寒热或出汗表现？",
        options: [
            { id: "cold_limbs", en: "Aversion to cold, cold hands and feet", zh: "畏寒怕冷，手足常冰凉", tags: [TAG_YANG_DEF, TAG_COLD] },
            { id: "night_sweats", en: "Night sweats, 5-palm heat (palms, soles, chest)", zh: "夜间盗汗，五心烦热（手足心发热）", tags: [TAG_YIN_DEF, TAG_HEAT] },
            { id: "spont_sweat", en: "Sweating easily without exertion (spontaneous sweat)", zh: "动则易出汗，气短", tags: [TAG_QI_DEF] },
            { id: "normal_temp", en: "No abnormal temperature/sweat", zh: "无明显异常的寒热出汗", tags: [] }
        ]
    }
};

// 1.4 Syndrome Database
// A syndrome is matched based on the required primary condition AND a high score of tags.
const syndromeDatabase = [
    // --- Insomnia Target Syndromes ---
    {
        id: "ht_sp_def",
        conditions: ["insomnia", "fatigue"],
        required_tags: [TAG_SP_DEF, TAG_BLOOD_DEF],
        en: { name: "Heart and Spleen Deficiency", principle: "Nourish the Heart, invigorate the Spleen, replenish Qi and Blood.", desc: "Depletion of vital energy and blood leading to failing nourishment of the Heart spirit." },
        zh: { name: "心脾两虚", principle: "补益心脾，养血安神", desc: "思虑过度或劳心伤脾，导致心血不足，神失所养。常见入睡困难，心悸健忘，食少便溏。" },
        acu: [{ en: "Shenmen (HT7)", zh: "神门" }, { en: "Sanyinjiao (SP6)", zh: "三阴交" }, { en: "Zusanli (ST36)", zh: "足三里" }]
    },
    {
        id: "lv_fire",
        conditions: ["insomnia", "headache"],
        required_tags: [TAG_LV_QI_STAG, TAG_HEAT],
        en: { name: "Liver Fire Blazing", principle: "Clear the Liver, purge fire, and calm the mind.", desc: "Emotional stress causing Liver Qi stagnation which transforms into fire." },
        zh: { name: "肝火扰心 (肝阳上亢)", principle: "疏肝泻火，镇心安神", desc: "由于情志不遂，肝郁化火或肝阳偏亢。常见急躁易怒，口苦目赤，头痛眩晕。" },
        acu: [{ en: "Taichong (LR3)", zh: "太冲" }, { en: "Fengchi (GB20)", zh: "风池" }, { en: "Neiguan (PC6)", zh: "内关" }]
    },
    {
        id: "yin_def_fire",
        conditions: ["insomnia", "backpain"],
        required_tags: [TAG_YIN_DEF, TAG_HEAT],
        en: { name: "Yin Deficiency with Empty Fire", principle: "Nourish Yin, reduce fire, and calm the spirit.", desc: "Yin deficiency fails to anchor Yang, leading to empty fire rising." },
        zh: { name: "阴虚火旺", principle: "滋阴降火，交通心肾", desc: "阴虚津亏，虚火内扰。常见五心烦热，盗汗，耳鸣腰酸。" },
        acu: [{ en: "Taixi (KI3)", zh: "太溪" }, { en: "Shenmen (HT7)", zh: "神门" }, { en: "Zhaohai (KI6)", zh: "照海" }]
    },

    // --- Digestion / Fatigue Syndromes ---
    {
        id: "sp_qi_def",
        conditions: ["stomachache", "fatigue", "cough"],
        required_tags: [TAG_SP_DEF, TAG_QI_DEF],
        en: { name: "Spleen Qi Deficiency", principle: "Tonify Spleen Qi and resolve dampness.", desc: "Weak digestion leading to poor absorption and energy." },
        zh: { name: "脾胃气虚", principle: "健脾益气，和胃渗湿", desc: "脾胃虚弱，运化失司。常见食欲不振，大便溏泻，神疲乏力。" },
        acu: [{ en: "Zhongwan (CV12)", zh: "中脘" }, { en: "Zusanli (ST36)", zh: "足三里" }, { en: "Taibai (SP3)", zh: "太白" }]
    },
    {
        id: "damp_heat",
        conditions: ["stomachache"],
        required_tags: [TAG_DAMP, TAG_HEAT],
        en: { name: "Damp-Heat in Spleen/Stomach", principle: "Clear heat and resolve dampness.", desc: "Accumulation of damp-heat disrupting the middle jiao." },
        zh: { name: "脾胃湿热", principle: "清热化湿，理气和中", desc: "湿热蕴结中焦，气机不畅。常见脘腹痞满，口苦口腻。" },
        acu: [{ en: "Yinlingquan (SP9)", zh: "阴陵泉" }, { en: "Tianshu (ST25)", zh: "天枢" }, { en: "Zusanli (ST36)", zh: "足三里" }]
    },

    // --- Pain / General Syndromes ---
    {
        id: "stasis_cold",
        conditions: ["backpain", "headache", "stomachache"],
        required_tags: [TAG_STASIS, TAG_COLD, TAG_YANG_DEF],
        en: { name: "Cold-Dampness & Blood Stasis", principle: "Warm meridians, dispel cold, and invigorate blood.", desc: "Coldness contracting the vessels causing pain and stasis." },
        zh: { name: "寒凝血瘀 (或寒湿阻络)", principle: "温经散寒，活血通络", desc: "寒湿之邪入侵，阻滞经络，气血瘀滞。常见痛处固定，遇寒加重。" },
        acu: [{ en: "Ashi Points", zh: "阿是穴" }, { en: "Geshu (BL17)", zh: "膈俞" }, { en: "Guanyuan (CV4)", zh: "关元" }]
    }
];

// Fallback syndrome
const fallbackSyndrome = {
    en: { name: "Complex Pattern Combination", principle: "Holistic regulation based on comprehensive pulse and tongue diagnosis.", desc: "Multiple overlapping patterns detected. A simple online tool cannot accurately differentiate." },
    zh: { name: "复杂杂病证候", principle: "全面调理，需四诊合参", desc: "您的症状涉及多个脏腑和八纲的交织。由于本测试无法进行切脉与望舌，建议直接面诊。" },
    acu: [{ en: "He Gu (LI4)", zh: "合谷" }, { en: "Zusanli (ST36)", zh: "足三里" }]
};


// --- 2. APPLICATION STATE ---
let currentState = {
    step: 1,
    condition: null,          // From step 1
    secondary: [],            // Array of secondary symp IDs from step 2
    answers: {},              // Keys: q_sleep, q_diet, q_temp
    lang: document.documentElement.lang === "zh" ? "zh" : "en"
};

// --- 3. INITIALIZATION AND EVENT LISTENERS ---
document.addEventListener('DOMContentLoaded', () => {
    // Language detection sync
    currentState.lang = window.currentLang || (document.getElementById('langToggle')?.innerText.includes('English') ? 'zh' : 'en');

    // Observer for external language change
    const observer = new MutationObserver(() => {
        const titleZh = document.querySelector('[data-i18n="title_diag"]')?.textContent || '';
        const newLang = titleZh.includes('Intelligent') ? 'en' : 'zh';
        if (newLang !== currentState.lang) {
            currentState.lang = newLang;
            renderCurrentStep();
        }
    });

    const titleEl = document.querySelector('[data-i18n="title_diag"]');
    if (titleEl) {
        observer.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }

    renderCurrentStep();
});

// --- 4. RENDER LOGIC ---
function renderCurrentStep() {
    const container = document.getElementById('wizard-content');
    if (!container) return;

    container.innerHTML = '';
    updateProgressIndicators();

    switch (currentState.step) {
        case 1: renderStep1(container); break;
        case 2: renderStep2(container); break;
        case 3: renderStep3(container); break;
        case 4: renderStep4(container); break;
        case 5: renderStep5(container); break;
        case 6: renderStep6(container); break;
    }
}

function updateProgressIndicators() {
    for (let i = 1; i <= 6; i++) {
        const el = document.getElementById(`indicator-${i}`);
        if (!el) continue;
        el.classList.remove('active', 'completed');
        if (i < currentState.step) {
            el.classList.add('completed');
        } else if (i === currentState.step) {
            el.classList.add('active');
        }
    }
}

function renderStep1(container) {
    const pane = createPane();
    pane.appendChild(createTitle(currentState.lang === 'zh' ? '请选择您目前最主要的症状 (单选)：' : 'Please select your primary complaint (Single choice):'));

    const grid = document.createElement('div');
    grid.className = 'selection-grid';

    primaryConditions.forEach(c => {
        const card = document.createElement('label');
        card.className = 'radio-card';
        card.innerHTML = `
            <input type="radio" name="primary_condition" value="${c.id}" ${currentState.condition === c.id ? 'checked' : ''}>
            <div class="card-content">
                <i class="fas ${c.icon} fa-2x"></i>
                <span>${currentState.lang === 'zh' ? c.zh : c.en}</span>
            </div>
        `;
        card.querySelector('input').addEventListener('change', (e) => {
            currentState.condition = e.target.value;
        });
        grid.appendChild(card);
    });

    pane.appendChild(grid);
    pane.appendChild(createActionButtons(
        null,
        () => {
            if (!currentState.condition) return alert(currentState.lang === 'zh' ? '请选择一项主症！' : 'Please select a primary condition!');
            nextStep();
        }
    ));
    container.appendChild(pane);
}

function renderStep2(container) {
    const pane = createPane();
    pane.appendChild(createTitle(currentState.lang === 'zh' ? '您是否同时伴有以下症状？(可多选)' : 'Do you have any of the following accompanying symptoms? (Multi-select)'));

    const grid = document.createElement('div');
    grid.className = 'checkbox-grid';

    secondarySymptoms.forEach(s => {
        const item = document.createElement('label');
        item.className = 'option-item';
        if (currentState.secondary.includes(s.id)) item.classList.add('selected');

        item.innerHTML = `
            <input type="checkbox" value="${s.id}" ${currentState.secondary.includes(s.id) ? 'checked' : ''}>
            <span class="option-label">${currentState.lang === 'zh' ? s.zh : s.en}</span>
        `;

        item.querySelector('input').addEventListener('change', (e) => {
            if (e.target.checked) {
                if (!currentState.secondary.includes(s.id)) currentState.secondary.push(s.id);
                item.classList.add('selected');
            } else {
                currentState.secondary = currentState.secondary.filter(id => id !== s.id);
                item.classList.remove('selected');
            }
        });
        grid.appendChild(item);
    });

    pane.appendChild(grid);
    pane.appendChild(createActionButtons(() => prevStep(), () => nextStep()));
    container.appendChild(pane);
}

function renderDetailedQuestion(container, questionObj, stepNumber) {
    const pane = createPane();
    const block = document.createElement('div');
    block.className = 'question-block';

    const title = document.createElement('h4');
    title.style.marginBottom = '1.5rem';
    title.style.fontSize = '1.3rem';
    title.style.color = 'var(--primary-color)';
    title.textContent = currentState.lang === 'zh' ? questionObj.zh : questionObj.en;
    block.appendChild(title);

    const optList = document.createElement('div');
    optList.className = 'options-list';

    questionObj.options.forEach(opt => {
        const item = document.createElement('label');
        item.className = 'option-item';
        if (currentState.answers[questionObj.id] === opt.id) item.classList.add('selected');

        item.innerHTML = `
            <input type="radio" name="${questionObj.id}" value="${opt.id}" ${currentState.answers[questionObj.id] === opt.id ? 'checked' : ''}>
            <span class="option-label">${currentState.lang === 'zh' ? opt.zh : opt.en}</span>
        `;

        item.querySelector('input').addEventListener('change', (e) => {
            currentState.answers[questionObj.id] = e.target.value;
            Array.from(optList.querySelectorAll('.option-item')).forEach(el => el.classList.remove('selected'));
            item.classList.add('selected');
        });
        optList.appendChild(item);
    });

    block.appendChild(optList);
    pane.appendChild(block);

    const isLastStep = stepNumber === 5;
    pane.appendChild(createActionButtons(
        () => prevStep(),
        () => {
            if (!currentState.answers[questionObj.id]) {
                return alert(currentState.lang === 'zh' ? '请选择一个选项！' : 'Please select an option!');
            }
            if (isLastStep) {
                currentState.step = 6;
                renderCurrentStep();
            } else {
                nextStep();
            }
        },
        isLastStep ? (currentState.lang === 'zh' ? '查看诊断报告' : 'View Diagnosis') : null
    ));
    container.appendChild(pane);
}

function renderStep3(container) { renderDetailedQuestion(container, detailedQuestions.sleep, 3); }
function renderStep4(container) { renderDetailedQuestion(container, detailedQuestions.diet, 4); }
function renderStep5(container) { renderDetailedQuestion(container, detailedQuestions.chills_fever, 5); }

// --- 5. SCORING ENGINE ---
function calculateResult() {
    // 1. Gather all tags from the user's answers
    let userTags = [];

    // From Secondary Symptoms
    currentState.secondary.forEach(secId => {
        const symp = secondarySymptoms.find(s => s.id === secId);
        if (symp) userTags.push(...symp.tags);
    });

    // From Detailed Inquiries
    Object.keys(detailedQuestions).forEach(qKey => {
        const qObj = detailedQuestions[qKey];
        const ansId = currentState.answers[qObj.id];
        if (ansId) {
            const opt = qObj.options.find(o => o.id === ansId);
            if (opt && opt.tags) userTags.push(...opt.tags);
        }
    });

    // 2. Score each syndrome in the database
    let bestSyndrome = fallbackSyndrome;
    let highestScore = 0;

    syndromeDatabase.forEach(syn => {
        // Must match the primary condition at least loosely to be considered
        if (!syn.conditions.includes(currentState.condition)) return;

        let score = 0;
        syn.required_tags.forEach(reqTag => {
            // Count occurrences of the required tag in user's profile
            const occurences = userTags.filter(t => t === reqTag).length;
            score += occurences * 2; // Increase weight of required tags matching
        });

        if (score > highestScore && score > 0) {
            highestScore = score;
            bestSyndrome = syn;
        }
    });

    return bestSyndrome;
}

function renderStep6(container) {
    const pane = createPane();
    const result = calculateResult();
    const isZh = currentState.lang === 'zh';

    pane.innerHTML = `
        <div class="diagnosis-results">
            <div class="results-header">
                <h3>${isZh ? '初步辨证结果' : 'Preliminary Diagnosis'}: ${isZh ? result.zh.name : result.en.name}</h3>
                <p><i>${isZh ? result.zh.desc : result.en.desc}</i></p>
            </div>
            <div class="results-body">
                <div class="result-section">
                    <h4><i class="fas fa-balance-scale"></i> ${isZh ? '治则治法' : 'Treatment Principle'}</h4>
                    <p style="font-size: 1.1rem; padding: 0.5rem 0;">${isZh ? result.zh.principle : result.en.principle}</p>
                </div>
                
                <div class="result-section">
                    <h4><i class="fas fa-spa"></i> ${isZh ? '核心配穴推荐' : 'Core Acupoint Prescription'}</h4>
                    <div class="acu-points-grid">
                        ${result.acu.map(point => `
                            <div class="acu-point-card">
                                <h5>${isZh ? point.zh : point.en}</h5>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;

    const actions = document.createElement('div');
    actions.className = 'wizard-actions';

    const retBtn = document.createElement('button');
    retBtn.className = 'btn btn-secondary';
    retBtn.textContent = isZh ? '再次测试' : 'Start Over';
    retBtn.onclick = () => {
        currentState.step = 1;
        currentState.condition = null;
        currentState.secondary = [];
        currentState.answers = {};
        renderCurrentStep();
    };

    const bookBtn = document.createElement('a');
    bookBtn.className = 'btn btn-primary';
    bookBtn.href = 'index.html#contact';
    bookBtn.textContent = isZh ? '预约面诊评估' : 'Book a Clinical Consultation';

    actions.appendChild(retBtn);
    actions.appendChild(bookBtn);
    pane.appendChild(actions);

    container.appendChild(pane);
}

// --- 6. UTILS ---
function createPane() {
    const div = document.createElement('div');
    div.className = 'wizard-step-pane active';
    return div;
}

function createTitle(text) {
    const title = document.createElement('h3');
    title.className = 'question-title center';
    title.textContent = text;
    return title;
}

function createActionButtons(onPrev, onNext, nextTextObj) {
    const actions = document.createElement('div');
    actions.className = 'wizard-actions';

    if (onPrev) {
        const prevBtn = document.createElement('button');
        prevBtn.className = 'btn btn-secondary';
        prevBtn.textContent = currentState.lang === 'zh' ? '上一步' : 'Previous';
        prevBtn.onclick = onPrev;
        actions.appendChild(prevBtn);
    }

    if (onNext) {
        const nextBtn = document.createElement('button');
        nextBtn.className = 'btn btn-primary';
        nextBtn.textContent = nextTextObj ? nextTextObj : (currentState.lang === 'zh' ? '下一步' : 'Next Step');
        nextBtn.onclick = onNext;
        actions.appendChild(nextBtn);
    }

    return actions;
}

function prevStep() { currentState.step--; renderCurrentStep(); }
function nextStep() { currentState.step++; renderCurrentStep(); }
