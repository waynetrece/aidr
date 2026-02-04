// ===== 全域變數 =====
let currentStep = 1;
const totalSteps = 7;
let formData = {};

// ===== 初始化 =====
document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

function initApp() {
    // 設定當前日期
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('currentDate').textContent = today;

    // 綁定輸入事件
    bindInputEvents();

    // 綁定互斥選項
    bindExclusiveOptions();

    // 綁定側邊欄導航
    bindSidebarNav();

    // 更新進度
    updateProgress();

    // 更新導航按鈕
    updateNavButtons();
}

// ===== 側邊欄導航 =====
function bindSidebarNav() {
    document.querySelectorAll('.step-item').forEach(item => {
        item.addEventListener('click', function() {
            const step = parseInt(this.dataset.step);
            goToStep(step);
        });
    });
}

function goToStep(step) {
    currentStep = step;
    showStep(step);

    // 如果是報告頁面，生成報告
    if (step === 6) {
        generateReport();
    }
}

// ===== 步驟導航 =====
function nextStep() {
    if (currentStep < totalSteps) {
        // 標記當前步驟為完成
        markStepCompleted(currentStep);

        currentStep++;
        showStep(currentStep);

        // 如果是報告頁面，生成報告
        if (currentStep === 6) {
            generateReport();
        }
    }
}

function prevStep() {
    if (currentStep > 1) {
        currentStep--;
        showStep(currentStep);
    }
}

function showStep(step) {
    // 隱藏所有步驟
    document.querySelectorAll('.step-section').forEach(section => {
        section.classList.remove('active');
    });

    // 顯示當前步驟
    document.getElementById(`step${step}`).classList.add('active');

    // 更新側邊欄
    document.querySelectorAll('.step-item').forEach((item, index) => {
        item.classList.remove('active');
        if (index + 1 === step) {
            item.classList.add('active');
        }
    });

    // 更新導航按鈕
    updateNavButtons();

    // 滾動到頂部
    window.scrollTo(0, 0);
}

function markStepCompleted(step) {
    const stepItem = document.querySelector(`.step-item[data-step="${step}"]`);
    if (stepItem) {
        stepItem.classList.add('completed');
    }
}

function updateNavButtons() {
    const btnPrev = document.getElementById('btnPrev');
    const btnNext = document.getElementById('btnNext');

    btnPrev.style.visibility = currentStep === 1 ? 'hidden' : 'visible';

    if (currentStep === 6) {
        // 報告頁面
        btnNext.innerHTML = '判斷邏輯說明 →';
    } else if (currentStep === 7) {
        // 邏輯說明頁面
        btnNext.textContent = '重新填寫';
        btnNext.onclick = () => {
            currentStep = 1;
            showStep(1);
        };
    } else if (currentStep === 5) {
        btnNext.innerHTML = '查看報告 →';
    } else {
        btnNext.innerHTML = '下一頁 →';
    }
}

// ===== 進度計算 =====
function updateProgress() {
    const allQuestions = document.querySelectorAll('.question-item[data-question]');
    let answered = 0;
    let total = 0;

    allQuestions.forEach(item => {
        const questionName = item.dataset.question;

        // 跳過條件顯示的問題（如果父容器是隱藏的）
        const parent = item.closest('.conditional-questions');
        if (parent && parent.style.display === 'none') {
            return;
        }

        total++;

        // 檢查是否有填答
        const inputs = item.querySelectorAll('input');
        let hasAnswer = false;

        inputs.forEach(input => {
            if (input.type === 'radio' || input.type === 'checkbox') {
                if (input.checked) hasAnswer = true;
            } else {
                if (input.value) hasAnswer = true;
            }
        });

        if (hasAnswer) answered++;
    });

    const percentage = total > 0 ? Math.round((answered / total) * 100) : 0;

    // 更新進度圓環
    document.getElementById('progressValue').textContent = percentage;
    const circle = document.getElementById('progressCircle');
    const circumference = 2 * Math.PI * 50;
    const offset = circumference - (percentage / 100) * circumference;
    circle.style.strokeDashoffset = offset;
}

// ===== 輸入事件綁定 =====
function bindInputEvents() {
    // 所有輸入變更時更新進度
    document.querySelectorAll('input').forEach(input => {
        input.addEventListener('change', () => {
            collectFormData();
            updateProgress();
            calculateDerivedValues();
        });

        if (input.type === 'number' || input.type === 'text' || input.type === 'date') {
            input.addEventListener('input', () => {
                collectFormData();
                calculateDerivedValues();
            });
        }
    });
}

// ===== 互斥選項處理 =====
function bindExclusiveOptions() {
    document.querySelectorAll('.exclusive-option').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            const group = this.dataset.group;
            const groupCheckboxes = document.querySelectorAll(`input[name="${group}"]`);

            if (this.checked) {
                // 取消其他選項
                groupCheckboxes.forEach(cb => {
                    if (cb !== this) cb.checked = false;
                });
            }
        });
    });

    // 非互斥選項被選中時，取消「以上皆無」
    document.querySelectorAll('.checkbox-group input:not(.exclusive-option)').forEach(checkbox => {
        checkbox.addEventListener('change', function() {
            if (this.checked) {
                const group = this.name;
                const exclusive = document.querySelector(`.exclusive-option[data-group="${group}"]`);
                if (exclusive) exclusive.checked = false;
            }
        });
    });
}

// ===== 糖尿病條件顯示 =====
function toggleDiabetesQuestions() {
    const q15 = document.querySelector('input[name="q15"]:checked');
    const diabetesQuestions = document.getElementById('diabetesQuestions');

    if (q15 && q15.value === '是') {
        diabetesQuestions.style.display = 'block';
    } else {
        diabetesQuestions.style.display = 'none';
    }

    updateProgress();
}

// ===== 計算衍生值 =====
function calculateDerivedValues() {
    // 計算年齡
    const birthDate = document.querySelector('input[name="q2"]').value;
    if (birthDate) {
        const age = calculateAge(birthDate);
        document.getElementById('ageDisplay').textContent = `年齡：${age} 歲`;
        formData.age = age;
    }

    // 計算 BMI
    const height = parseFloat(document.querySelector('input[name="q3"]').value);
    const weight = parseFloat(document.querySelector('input[name="q4"]').value);
    if (height && weight) {
        const bmi = (weight / ((height / 100) ** 2)).toFixed(1);
        document.getElementById('bmiDisplay').textContent = `BMI：${bmi}`;
        formData.bmi = bmi;
    }

    // 腰圍判定
    const gender = document.querySelector('input[name="q1"]:checked')?.value;
    const waist = parseFloat(document.querySelector('input[name="q5"]').value);
    if (gender && waist) {
        const threshold = gender === '男' ? 90 : 80;
        const isObese = waist >= threshold;
        document.getElementById('waistDisplay').textContent =
            `腹部肥胖判定：${isObese ? '是' : '否'}（門檻 ${threshold} cm）`;
        formData.waistObese = isObese;
    }
}

function calculateAge(birthDate) {
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }
    return age;
}

// ===== 收集表單資料 =====
function collectFormData() {
    formData = {};

    // 收集所有輸入值
    document.querySelectorAll('input').forEach(input => {
        const name = input.name;
        if (!name) return;

        if (input.type === 'radio') {
            if (input.checked) formData[name] = input.value;
        } else if (input.type === 'checkbox') {
            if (!formData[name]) formData[name] = [];
            if (input.checked) formData[name].push(input.value);
        } else {
            if (input.value) formData[name] = input.value;
        }
    });

    // 計算衍生值
    if (formData.q2) formData.age = calculateAge(formData.q2);
    if (formData.q3 && formData.q4) {
        formData.bmi = (parseFloat(formData.q4) / ((parseFloat(formData.q3) / 100) ** 2)).toFixed(1);
    }

    return formData;
}

// ===== 風險計算 =====
function calculateRisk() {
    collectFormData();

    const result = {
        level: '',
        levelText: '',
        ldlTarget: '',
        reasons: [],
        cvFactors: [],
        metaFactors: [],
        cvFactorCount: 0,
        metaFactorCount: 0
    };

    // === 極高風險判定 ===
    const q23 = formData.q23 || [];
    const q24 = formData.q24 || [];

    const q23Hit = q23.some(v => ['1', '2', '3', '4', '5'].includes(v));
    const q24Hit = q24.some(v => ['1', '2'].includes(v));

    if (q23Hit || q24Hit) {
        result.level = 'extreme-high';
        result.levelText = '極高';
        result.ldlTarget = '< 55 mg/dL';

        if (q23Hit) {
            const options = {
                '1': '一年內曾歷經心肌梗塞',
                '2': '≥兩次心肌梗塞病史',
                '3': '多支冠狀動脈阻塞',
                '4': '急性冠心症合併糖尿病',
                '5': '周邊動脈疾病或頸動脈狹窄'
            };
            q23.filter(v => options[v]).forEach(v => {
                result.reasons.push({ qNum: 'Q23', text: options[v], level: '極高' });
            });
        }

        if (q24Hit) {
            const options = { '1': '冠狀動脈疾病', '2': '頸動脈狹窄' };
            q24.filter(v => options[v]).forEach(v => {
                result.reasons.push({ qNum: 'Q24', text: options[v], level: '極高' });
            });
        }

        return calculateFactors(result);
    }

    // === 非常高風險判定 ===
    const q21 = formData.q21 || [];
    const q22 = formData.q22 || [];

    const q21Hit = q21.some(v => ['1', '2', '3', '4'].includes(v));
    const q22Hit = q22.some(v => ['1', '2', '3'].includes(v));

    if (q21Hit || q22Hit) {
        result.level = 'very-high';
        result.levelText = '非常高';
        result.ldlTarget = '< 70 mg/dL';

        if (q21Hit) {
            const options = {
                '1': '急性冠心症病史',
                '2': '接受冠狀動脈血管再通術',
                '3': '缺血性中風/短暫性腦缺血發作合併動脈硬化相關疾病或病史',
                '4': '周邊動脈疾病'
            };
            q21.filter(v => options[v]).forEach(v => {
                result.reasons.push({ qNum: 'Q21', text: options[v], level: '非常高' });
            });
        }

        if (q22Hit) {
            const options = {
                '1': '冠狀動脈血管攝影',
                '2': '冠狀動脈或周邊動脈電腦斷層掃描',
                '3': '頸動脈或周邊動脈血管超音波'
            };
            q22.filter(v => options[v]).forEach(v => {
                result.reasons.push({ qNum: 'Q22', text: options[v], level: '非常高' });
            });
        }

        return calculateFactors(result);
    }

    // === 高風險判定 ===
    const hasDiabetes = formData.q15 === '是';
    const hasCKD = formData.q18 === '是';
    const eGFRLow = formData.q19 && parseFloat(formData.q19) < 60;
    const UACRHigh = formData.q20 && parseFloat(formData.q20) >= 30;
    const LDLHigh = formData.q11 && parseFloat(formData.q11) >= 190;

    // 先計算心血管風險因子
    const factors = calculateFactors(result);
    const cvFactorCount = factors.cvFactorCount;

    if (hasDiabetes || hasCKD || eGFRLow || UACRHigh || LDLHigh || cvFactorCount >= 3) {
        result.level = 'high';
        result.levelText = '高';
        result.ldlTarget = '< 100 mg/dL';

        if (hasDiabetes) result.reasons.push({ qNum: 'Q15', text: '已診斷糖尿病', level: '高' });
        if (hasCKD) result.reasons.push({ qNum: 'Q18', text: '已診斷慢性腎臟病', level: '高' });
        if (eGFRLow) result.reasons.push({ qNum: 'Q19', text: `eGFR < 60（${formData.q19}）`, level: '高' });
        if (UACRHigh) result.reasons.push({ qNum: 'Q20', text: `UACR ≥ 30（${formData.q20}）`, level: '高' });
        if (LDLHigh) result.reasons.push({ qNum: 'Q11', text: `LDL-C ≥ 190（${formData.q11}）`, level: '高' });
        if (cvFactorCount >= 3) result.reasons.push({ qNum: '組合', text: `心血管風險因子 ≥ 3 項（${cvFactorCount} 項）`, level: '高' });

        return factors;
    }

    // === 中/低風險判定 ===
    if (cvFactorCount >= 2) {
        result.level = 'medium';
        result.levelText = '中';
        result.ldlTarget = '< 130 mg/dL';
        result.reasons.push({ qNum: '組合', text: `心血管風險因子 ${cvFactorCount} 項`, level: '中' });
    } else {
        result.level = 'low';
        result.levelText = '低';
        result.ldlTarget = '< 160 mg/dL';
        result.reasons.push({ qNum: '組合', text: `心血管風險因子 ${cvFactorCount} 項`, level: '低' });
    }

    return factors;
}

function calculateFactors(result) {
    const gender = formData.q1;
    const age = formData.age || 0;

    // === 心血管風險因子 ===
    const cvFactors = [
        {
            name: '高血壓',
            detail: 'Q8 降血壓藥物 / Q9 收縮壓 / Q10 舒張壓',
            hit: formData.q8 === '有' ||
                 (formData.q9 && parseFloat(formData.q9) >= 140) ||
                 (formData.q10 && parseFloat(formData.q10) >= 90)
        },
        {
            name: '年齡達風險閾值',
            detail: `Q1 性別 + Q2 出生年月日（${gender === '男' ? '男≥45歲' : '女≥55歲'}）`,
            hit: (gender === '男' && age >= 45) || (gender === '女' && age >= 55)
        },
        {
            name: '早發性冠心病家族史',
            detail: 'Q7 早發性冠心病家族史',
            hit: formData.q7 === '有'
        },
        {
            name: 'HDL-C 偏低',
            detail: `Q1 性別 + Q12 HDL-C（${gender === '男' ? '男<40' : '女<50'} mg/dL）`,
            hit: formData.q12 && ((gender === '男' && parseFloat(formData.q12) < 40) ||
                                  (gender === '女' && parseFloat(formData.q12) < 50))
        },
        {
            name: '抽菸',
            detail: 'Q6 目前是否抽菸',
            hit: formData.q6 === '是'
        }
    ];

    // === 代謝症候群構成條件 ===
    const metaFactors = [
        {
            name: '腹部肥胖（腰圍門檻）',
            detail: `Q1 性別 + Q5 腰圍（${gender === '男' ? '男≥90cm' : '女≥80cm'}）`,
            hit: formData.q5 && ((gender === '男' && parseFloat(formData.q5) >= 90) ||
                                 (gender === '女' && parseFloat(formData.q5) >= 80))
        },
        {
            name: '血壓偏高或治療中',
            detail: 'Q8=有 或 Q9≥130 或 Q10≥85',
            hit: formData.q8 === '有' ||
                 (formData.q9 && parseFloat(formData.q9) >= 130) ||
                 (formData.q10 && parseFloat(formData.q10) >= 85)
        },
        {
            name: '空腹血糖偏高或使用降糖藥',
            detail: 'Q16=是 或 Q17≥100',
            hit: formData.q16 === '是' || (formData.q17 && parseFloat(formData.q17) >= 100)
        },
        {
            name: '三酸甘油酯偏高或治療中',
            detail: 'Q13≥150 或 Q14=有',
            hit: (formData.q13 && parseFloat(formData.q13) >= 150) || formData.q14 === '有'
        },
        {
            name: 'HDL-C 偏低',
            detail: `Q1 性別 + Q12 HDL-C（${gender === '男' ? '男<40' : '女<50'} mg/dL）`,
            hit: formData.q12 && ((gender === '男' && parseFloat(formData.q12) < 40) ||
                                  (gender === '女' && parseFloat(formData.q12) < 50))
        }
    ];

    const metaFactorCount = metaFactors.filter(f => f.hit).length;

    // 代謝症候群作為第6項心血管風險因子
    cvFactors.push({
        name: '代謝症候群 (≥3 項構成條件)',
        detail: '右側 5 項構成條件中符合 ≥ 3 項',
        hit: metaFactorCount >= 3
    });

    result.cvFactors = cvFactors;
    result.metaFactors = metaFactors;
    result.cvFactorCount = cvFactors.filter(f => f.hit).length;
    result.metaFactorCount = metaFactorCount;

    return result;
}

// ===== 生成報告 =====
function generateReport() {
    const result = calculateRisk();

    // 主要結果
    const mainResult = document.getElementById('mainResult');
    mainResult.className = `report-card main-result ${result.level}`;

    document.getElementById('riskLevelText').textContent = `【${result.levelText}】`;

    const riskBadge = document.getElementById('riskBadge');
    riskBadge.textContent = result.levelText;
    riskBadge.className = `risk-badge ${result.level}`;

    // 風險說明
    const descriptions = {
        'extreme-high': '屬於最高優先等級，建議立即與專業醫療團隊討論侵入性治療與用藥策略。',
        'very-high': '風險程度較高，建議積極進行藥物治療與生活型態調整。',
        'high': '具備重大慢性病或高危險生化指標，請積極管理血脂、血壓與血糖。',
        'medium': '具有多項心血管危險因子，建議定期追蹤並維持健康生活型態。',
        'low': '目前風險較低，建議持續維護健康習慣並定期健康檢查。'
    };
    document.getElementById('riskDesc').textContent = descriptions[result.level];

    // LDL-C 目標
    document.getElementById('ldlTarget').textContent = result.ldlTarget;

    // LDL-C 比較
    const currentLDL = formData.q11 ? parseFloat(formData.q11) : null;
    const ldlComparison = document.getElementById('ldlComparison');
    if (currentLDL) {
        const target = parseInt(result.ldlTarget.match(/\d+/)[0]);
        const diff = currentLDL - target;
        if (diff > 0) {
            ldlComparison.innerHTML = `<span class="ldl-over">目前 LDL-C：${currentLDL} mg/dL，超標 ${diff} mg/dL</span>`;
        } else {
            ldlComparison.innerHTML = `<span class="ldl-ok">目前 LDL-C：${currentLDL} mg/dL，已達標</span>`;
        }
    } else {
        ldlComparison.innerHTML = '<span style="color:#6b7280">LDL-C 未填寫</span>';
    }

    // 判斷依據
    const judgmentContent = document.getElementById('judgmentContent');
    judgmentContent.innerHTML = '';
    if (result.reasons.length > 0) {
        result.reasons.forEach(reason => {
            const div = document.createElement('div');
            div.className = 'judgment-item hit';
            div.innerHTML = `
                <span class="q-num">${reason.qNum}</span>
                <span>【${reason.text}】→ ${reason.level}風險</span>
            `;
            judgmentContent.appendChild(div);
        });
    }

    // 評估時間
    document.getElementById('judgmentTime').textContent =
        `評估時間：${new Date().toLocaleString('zh-TW')}`;

    // 心血管危險因子
    document.getElementById('cvFactorCount').textContent = `${result.cvFactorCount} 項`;
    const cvFactorList = document.getElementById('cvFactorList');
    cvFactorList.innerHTML = '';
    result.cvFactors.forEach(factor => {
        const li = document.createElement('li');
        li.className = `factor-item ${factor.hit ? 'hit' : ''}`;
        li.innerHTML = `
            <span class="factor-icon">${factor.hit ? '✓' : '—'}</span>
            <span>
                <span class="factor-name">${factor.name}</span>
                <span class="factor-detail">${factor.detail}</span>
            </span>
        `;
        cvFactorList.appendChild(li);
    });

    // 代謝症候群
    document.getElementById('metaCount').textContent = `${result.metaFactorCount} / 5 項`;
    const metaList = document.getElementById('metaList');
    metaList.innerHTML = '';
    result.metaFactors.forEach(factor => {
        const li = document.createElement('li');
        li.className = `factor-item ${factor.hit ? 'hit' : ''}`;
        li.innerHTML = `
            <span class="factor-icon">${factor.hit ? '✓' : '—'}</span>
            <span>
                <span class="factor-name">${factor.name}</span>
                <span class="factor-detail">${factor.detail}</span>
            </span>
        `;
        metaList.appendChild(li);
    });

    // 代謝症候群說明
    const metaNote = document.getElementById('metaNote');
    if (result.metaFactorCount >= 3) {
        metaNote.textContent = '已符合代謝症候群定義，建議與醫師討論減重、飲食及用藥策略。';
    } else {
        metaNote.textContent = '未達 3 項門檻，請持續追蹤腰圍、血壓與血脂變化。';
    }

    // 數據總覽
    generateDataOverview();

    // 後續建議
    generateSuggestions(result.level);
}

function generateDataOverview() {
    // 基本資料
    document.getElementById('dataBasic').innerHTML = `
        <h4>基本資料</h4>
        <div class="data-row"><span class="data-label">生理性別</span><span class="data-value">${formData.q1 || '未填'}</span></div>
        <div class="data-row"><span class="data-label">出生年月日</span><span class="data-value">${formData.q2 || '未填'}</span></div>
        <div class="data-row"><span class="data-label">年齡</span><span class="data-value">${formData.age ? formData.age + ' 歲' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">身高</span><span class="data-value">${formData.q3 ? formData.q3 + ' cm' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">體重</span><span class="data-value">${formData.q4 ? formData.q4 + ' kg' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">BMI</span><span class="data-value">${formData.bmi || '未填'}</span></div>
        <div class="data-row"><span class="data-label">腰圍</span><span class="data-value">${formData.q5 ? formData.q5 + ' cm' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">目前是否抽菸</span><span class="data-value">${formData.q6 || '未填'}</span></div>
        <div class="data-row"><span class="data-label">早發性冠心病家族史</span><span class="data-value">${formData.q7 || '未填'}</span></div>
    `;

    // 血壓與血脂
    document.getElementById('dataBlood').innerHTML = `
        <h4>血壓與血脂</h4>
        <div class="data-row"><span class="data-label">是否使用降血壓藥物</span><span class="data-value">${formData.q8 || '未填'}</span></div>
        <div class="data-row"><span class="data-label">最近血壓</span><span class="data-value">${formData.q9 && formData.q10 ? formData.q9 + ' / ' + formData.q10 + ' mmHg' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">LDL-C</span><span class="data-value">${formData.q11 ? formData.q11 + ' mg/dL' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">HDL-C</span><span class="data-value">${formData.q12 ? formData.q12 + ' mg/dL' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">三酸甘油酯 (TG)</span><span class="data-value">${formData.q13 ? formData.q13 + ' mg/dL' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">是否使用 TG 藥物</span><span class="data-value">${formData.q14 || '未填'}</span></div>
    `;

    // 糖尿病
    document.getElementById('dataDiabetes').innerHTML = `
        <h4>糖尿病</h4>
        <div class="data-row"><span class="data-label">是否被醫師診斷糖尿病</span><span class="data-value">${formData.q15 || '未填'}</span></div>
        <div class="data-row"><span class="data-label">是否使用糖尿病藥物</span><span class="data-value">${formData.q16 || '未填'}</span></div>
        <div class="data-row"><span class="data-label">最近空腹血糖</span><span class="data-value">${formData.q17 ? formData.q17 + ' mg/dL' : '未填'}</span></div>
    `;

    // 腎臟功能
    document.getElementById('dataKidney').innerHTML = `
        <h4>腎臟功能</h4>
        <div class="data-row"><span class="data-label">是否被診斷慢性腎臟病</span><span class="data-value">${formData.q18 || '未填'}</span></div>
        <div class="data-row"><span class="data-label">最近 eGFR</span><span class="data-value">${formData.q19 ? formData.q19 + ' mL/min/1.73m²' : '未填'}</span></div>
        <div class="data-row"><span class="data-label">最近 UACR</span><span class="data-value">${formData.q20 ? formData.q20 + ' mg/g' : '未填'}</span></div>
    `;

    // 醫療病史
    const q21Options = { '1': '急性冠心症病史', '2': '接受冠狀動脈血管再通術', '3': '缺血性中風/短暫性腦缺血發作', '4': '周邊動脈疾病', '5': '以上皆無' };
    const q22Options = { '1': '冠狀動脈血管攝影', '2': '冠狀動脈或周邊動脈電腦斷層掃描', '3': '頸動脈或周邊動脈血管超音波', '4': '以上皆無' };
    const q23Options = { '1': '一年內曾歷經心肌梗塞', '2': '≥兩次心肌梗塞病史', '3': '多支冠狀動脈阻塞', '4': '急性冠心症合併糖尿病', '5': '周邊動脈疾病或頸動脈狹窄', '6': '以上皆無' };
    const q24Options = { '1': '冠狀動脈疾病', '2': '頸動脈狹窄', '3': '以上皆無' };

    const formatChecked = (arr, options) => {
        if (!arr || arr.length === 0) return '未填';
        return arr.map(v => `${v}) ${options[v] || ''}`).join('、');
    };

    document.getElementById('dataMedical').innerHTML = `
        <h4>醫療病史</h4>
        <div class="data-row"><span class="data-label">Q21 動脈硬化心血管疾病</span><span class="data-value">${formatChecked(formData.q21, q21Options)}</span></div>
        <div class="data-row"><span class="data-label">Q22 顯著斑塊負擔</span><span class="data-value">${formatChecked(formData.q22, q22Options)}</span></div>
        <div class="data-row"><span class="data-label">Q23 冠狀動脈疾病合併狀況</span><span class="data-value">${formatChecked(formData.q23, q23Options)}</span></div>
        <div class="data-row"><span class="data-label">Q24 周邊動脈疾病合併狀況</span><span class="data-value">${formatChecked(formData.q24, q24Options)}</span></div>
    `;
}

function generateSuggestions(level) {
    const suggestions = {
        'extreme-high': [
            '儘速與心血管專科醫師討論侵入性治療與藥物調整策略',
            '確認雙重抗血小板及強效降脂治療是否到位',
            '規劃密集的生活型態與危險因子管理，並安排密集追蹤'
        ],
        'very-high': [
            '建議與醫師討論強化降脂治療方案',
            '積極控制血壓、血糖等危險因子',
            '每 3-6 個月追蹤血脂與心血管相關指標'
        ],
        'high': [
            '設定血脂與血糖控制目標，必要時調整藥物劑量或種類',
            '強化生活型態介入：飲食、運動、體重管理',
            '每 6 個月追蹤腎功能、血脂與代謝指標'
        ],
        'medium': [
            '維持健康飲食習慣，減少高油、高糖、高鹽食物攝取',
            '規律運動，每週至少 150 分鐘中等強度運動',
            '每年定期健康檢查，追蹤血壓與血脂變化'
        ],
        'low': [
            '維持健康生活型態，避免菸酒與過度飲食',
            '每 1-2 年追蹤血壓與基本血液檢查以確保穩定'
        ]
    };

    const suggestionList = document.getElementById('suggestionList');
    suggestionList.innerHTML = '';
    (suggestions[level] || []).forEach(text => {
        const li = document.createElement('li');
        li.textContent = text;
        suggestionList.appendChild(li);
    });
}

// ===== 數據總覽摺疊 =====
function toggleDataOverview() {
    const content = document.getElementById('dataOverview');
    const icon = document.getElementById('collapseIcon');

    if (content.style.display === 'none') {
        content.style.display = 'grid';
        icon.textContent = '▼';
    } else {
        content.style.display = 'none';
        icon.textContent = '▶';
    }
}

// ===== 工程師詳細參考摺疊 =====
function toggleDetailReference() {
    const content = document.getElementById('detailContent');
    const icon = document.getElementById('detailCollapseIcon');

    if (content.style.display === 'none') {
        content.style.display = 'block';
        icon.textContent = '▼';
    } else {
        content.style.display = 'none';
        icon.textContent = '▶';
    }
}
