// Регистрация Service Worker для работы без интернета
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .then(() => console.log('Service Worker успешно зарегистрирован'))
    .catch(err => console.log('Ошибка Service Worker:', err));
}

const URL = "https://script.google.com/macros/s/AKfycbzEAf60Jo9s6-5ck14Z2wc7fMD3OHlzR6cEZumJCWzAKE0ysHRoHvbYLfYiNarA-KGCUQ/exec";

let dictionaryData = []; // Сюда сохраним Справочник
let journalData = [];    // История тренировок

async function initApp() {
    const container = document.getElementById('muscle-groups');
    try {
        let response = await fetch(URL);
        let data = await response.json();
        
        // Теперь приходит объект {dictionary: [...], journal: [...]}
        localStorage.setItem('gym_dict', JSON.stringify(data.dictionary));
        localStorage.setItem('gym_journal', JSON.stringify(data.journal));
        dictionaryData = data.dictionary;
        journalData = data.journal;
    } catch (error) {
        let savedDict = localStorage.getItem('gym_dict');
        let savedJour = localStorage.getItem('gym_journal');
        if (savedDict && savedJour) {
            dictionaryData = JSON.parse(savedDict);
            journalData = JSON.parse(savedJour);
        } else {
            container.innerHTML = "<p style='text-align:center;'>Нет интернета и нет сохраненных данных :(</p>";
            return;
        }
    }
    
    renderMuscleGroups();
    syncData(); // Проверяем очередь отправки
}

function renderMuscleGroups() {
    const container = document.getElementById('muscle-groups');
    container.innerHTML = ''; // Очищаем надпись "Загрузка..."
    
    // Ищем уникальные мышцы (пропускаем строку 0, там заголовки)
    let muscles = new Set();
    for (let i = 1; i < dictionaryData.length; i++) {
        if (dictionaryData[i][0]) muscles.add(dictionaryData[i][0]); // Колонка A
    }

    // Рисуем карточки
    muscles.forEach(muscle => {
        let div = document.createElement('div');
        div.className = 'card';
        div.innerText = muscle;
        div.onclick = () => openAnalytics(muscle);
        container.appendChild(div);
    });
}

// Запускаем при старте
initApp();

// Функция переключения экранов
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

// Нажатие на красный плюс
document.getElementById('fab-add').onclick = () => {
    showScreen('screen-add');
    populateMusclesSelect();
    document.getElementById('exercises-container').innerHTML = ''; // Очищаем прошлую тренировку
    document.getElementById('input-note').value = '';
    exerciseCounter = 0;
};

// Заполнение выпадающего списка мышц
function populateMusclesSelect() {
    const select = document.getElementById('select-muscle');
    select.innerHTML = '<option value="">-- Выбери мышцу --</option>';
    let muscles = new Set();
    for (let i = 1; i < dictionaryData.length; i++) {
        if (dictionaryData[i][0]) muscles.add(dictionaryData[i][0]);
    }
    muscles.forEach(m => {
        let option = document.createElement('option');
        option.value = m; option.innerText = m;
        select.appendChild(option);
    });
}

// Слушаем выбор мышцы
document.getElementById('select-muscle').addEventListener('change', function() {
    document.getElementById('exercises-container').innerHTML = ''; 
    exerciseCounter = 0;
    if (this.value) addExerciseBlock(this.value); // Сразу добавляем первое упражнение
});

// Нажатие на кнопку "+ Добавить упражнение"
document.getElementById('btn-add-exercise').addEventListener('click', function() {
    let muscle = document.getElementById('select-muscle').value;
    if (!muscle) { alert('Сначала выбери группу мышц!'); return; }
    addExerciseBlock(muscle);
});

let exerciseCounter = 0; // Счетчик для уникальных ID

// Функция создания блока одного упражнения
function addExerciseBlock(muscle) {
    exerciseCounter++;
    let container = document.getElementById('exercises-container');
    
    let block = document.createElement('div');
    block.style.background = '#dee2e6'; // Темный фон для рамки
    block.style.padding = '10px';
    block.style.borderRadius = '8px';
    block.style.marginBottom = '15px';

    let selectId = 'select-ex-' + exerciseCounter;
    let setsId = 'sets-cont-' + exerciseCounter;

    block.innerHTML = `
        <label style="margin-top: 0; color: #333;">Упражнение ${exerciseCounter}:</label>
        <select id="${selectId}" class="ex-select"></select>
        <div id="${setsId}" style="margin-top: 10px;"></div>
    `;
    container.appendChild(block);

    let select = document.getElementById(selectId);
    select.innerHTML = '<option value="">-- Выбери упражнение --</option>';
    
    for (let i = 1; i < dictionaryData.length; i++) {
        if (dictionaryData[i][0] === muscle) {
            let option = document.createElement('option');
            option.value = dictionaryData[i][1];
            option.dataset.type = dictionaryData[i][2]; 
            option.dataset.weight = dictionaryData[i][3]; 
            let label = dictionaryData[i][1];
            if (dictionaryData[i][2] !== 'Обычный') label += ' (' + dictionaryData[i][2] + ')';
            option.innerText = label;
            select.appendChild(option);
        }
    }

    // Слушаем выбор конкретно в этом списке
    select.addEventListener('change', function() {
        renderSetsFields(this.options[this.selectedIndex], setsId);
    });
}

// Рисуем 4 подхода
// Рисуем 4 подхода
function renderSetsFields(selectedOption, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = ''; 
    if (!selectedOption || !selectedOption.value) return;

    let weightType = selectedOption.dataset.weight; 
    let exType = selectedOption.dataset.type; 
    
    let subSets = 1;
    if (exType === 'два веса') subSets = 2;
    if (exType === 'три веса') subSets = 3;

    container.dataset.subsets = subSets; 
    container.dataset.exercise = selectedOption.value;
    container.dataset.type = exType;

    for (let i = 1; i <= 4; i++) {
        let rowWrapper = document.createElement('div');
        rowWrapper.style.marginBottom = '10px';
        rowWrapper.style.padding = '8px';
        rowWrapper.style.background = '#f8f9fa'; 
        rowWrapper.style.borderRadius = '8px';

        let title = document.createElement('div');
        title.innerHTML = `<strong style="color: #555; font-size: 14px;">Сет ${i}</strong>`;
        title.style.marginBottom = '5px';
        rowWrapper.appendChild(title);

        for (let j = 1; j <= subSets; j++) {
            let row = document.createElement('div');
            row.style.display = 'flex';
            row.style.gap = '10px';
            row.style.marginBottom = '5px';
            
            let prefix = `${containerId}_`;
            let wId = subSets === 1 ? `${prefix}w${i}` : `${prefix}w${i}_${j}`;
            let rId = subSets === 1 ? `${prefix}r${i}` : `${prefix}r${i}_${j}`;
            
            let html = '';
            if (weightType !== 'без') {
                let placeholder = weightType === 'плашка' ? 'Плашки' : 'Вес';
                if (subSets > 1) placeholder += ` ${j}`; 
                html += `<input type="number" id="${wId}" placeholder="${placeholder}" style="margin: 0;">`;
            } else {
                html += `<input type="hidden" id="${wId}" value="0">`; 
            }
            
            let rPlaceholder = subSets > 1 ? `Повторы ${j}` : 'Повторы';
            html += `<input type="number" id="${rId}" placeholder="${rPlaceholder}" style="margin: 0;">`;
            
            row.innerHTML = html;
            rowWrapper.appendChild(row);
        }
        container.appendChild(rowWrapper);
    }

    // --- УМНОЕ АВТОКОПИРОВАНИЕ ИЗ СЕТА 1 ---
    for (let j = 1; j <= subSets; j++) {
        let prefix = `${containerId}_`;
        let w1_id = subSets === 1 ? `${prefix}w1` : `${prefix}w1_${j}`;
        let r1_id = subSets === 1 ? `${prefix}r1` : `${prefix}r1_${j}`;
        
        let w1 = document.getElementById(w1_id);
        let r1 = document.getElementById(r1_id);

        // Копируем вес по мере ввода
        if (w1 && weightType !== 'без') {
            w1.addEventListener('input', function() {
                for (let k = 2; k <= 4; k++) {
                    let targetId = subSets === 1 ? `${prefix}w${k}` : `${prefix}w${k}_${j}`;
                    let target = document.getElementById(targetId);
                    // Копируем, только если юзер не трогал это поле руками
                    if (target && !target.dataset.manual) target.value = this.value;
                }
            });
        }
        
        // Копируем повторы по мере ввода
        if (r1) {
            r1.addEventListener('input', function() {
                for (let k = 2; k <= 4; k++) {
                    let targetId = subSets === 1 ? `${prefix}r${k}` : `${prefix}r${k}_${j}`;
                    let target = document.getElementById(targetId);
                    // Копируем, только если юзер не трогал это поле руками
                    if (target && !target.dataset.manual) target.value = this.value;
                }
            });
        }
        
        // Ставим метку "изменено вручную", если юзер меняет Сеты 2, 3 или 4
        for (let k = 2; k <= 4; k++) {
            let twId = subSets === 1 ? `${prefix}w${k}` : `${prefix}w${k}_${j}`;
            let trId = subSets === 1 ? `${prefix}r${k}` : `${prefix}r${k}_${j}`;
            let tw = document.getElementById(twId);
            let tr = document.getElementById(trId);
            if (tw) tw.addEventListener('input', function() { this.dataset.manual = 'true'; });
            if (tr) tr.addEventListener('input', function() { this.dataset.manual = 'true'; });
        }
    }
}

// Нажатие на кнопку Сохранить (Offline-First)
document.getElementById('btn-save').addEventListener('click', function() {
    let muscle = document.getElementById('select-muscle').value;
    let note = document.getElementById('input-note').value;
    if (!muscle) { alert('Выбери мышцу!'); return; }

    let containers = document.querySelectorAll('[id^="sets-cont-"]');
    if (containers.length === 0 || !containers[0].dataset.exercise) {
        alert('Добавь хотя бы одно упражнение!'); return;
    }

    let setId = "set_" + Date.now(); 
    let dateStr = new Date().toLocaleDateString('ru-RU');
    let newWorkouts = [];

    containers.forEach(cont => {
        let exercise = cont.dataset.exercise;
        let type = cont.dataset.type;
        let subSets = parseInt(cont.dataset.subsets);
        if (!exercise) return;

        let rowData = { date: dateStr, setId: setId, muscle: muscle, exercise: exercise, type: type, note: note, w1: '', r1: '', w2: '', r2: '', w3: '', r3: '', w4: '', r4: '' };

        for (let i = 1; i <= 4; i++) {
            let wArr = [], rArr = [];
            for (let j = 1; j <= subSets; j++) {
                let prefix = `${cont.id}_`;
                let wId = subSets === 1 ? `${prefix}w${i}` : `${prefix}w${i}_${j}`;
                let rId = subSets === 1 ? `${prefix}r${i}` : `${prefix}r${i}_${j}`;
                let wVal = document.getElementById(wId) ? document.getElementById(wId).value : '';
                let rVal = document.getElementById(rId) ? document.getElementById(rId).value : '';
                if (wVal !== '' || rVal !== '') { wArr.push(wVal); rArr.push(rVal); }
            }
            if (wArr.length > 0 || rArr.length > 0) {
                rowData[`w${i}`] = wArr.join('+');
                rowData[`r${i}`] = rArr.join('+');
            }
        }
        newWorkouts.push(rowData);
    });

    // 1. Сохраняем локально в телефон
    let queue = JSON.parse(localStorage.getItem('gym_queue') || '[]');
    queue = queue.concat(newWorkouts);
    localStorage.setItem('gym_queue', JSON.stringify(queue));

    alert('Сохранено в приложении!');
    showScreen('screen-main');
    
    // 2. Пытаемся отправить в Гугл
    syncData();
});

// Функция синхронизации с Google Таблицей
async function syncData() {
    let queue = JSON.parse(localStorage.getItem('gym_queue') || '[]');
    let banner = document.getElementById('sync-banner');
    let countSpan = document.getElementById('sync-count');

    if (queue.length === 0) {
        if (banner) banner.style.display = 'none';
        return;
    }

    if (banner) {
        banner.style.display = 'block';
        countSpan.innerText = queue.length;
    }

    // Если браузер знает, что интернета нет — даже не пытаемся
    if (!navigator.onLine) return;

    if (banner) banner.innerText = 'Синхронизация... ⏳';

    try {
        let allPromises = queue.map(rowData => fetch(URL, { method: 'POST', body: JSON.stringify(rowData) }));
        await Promise.all(allPromises);
        
        // Успех! Очищаем очередь
        localStorage.setItem('gym_queue', JSON.stringify([]));
        if (banner) {
            banner.style.display = 'none';
            // Возвращаем текст для следующего раза
            banner.innerHTML = '⚠️ Ожидают отправки: <span id="sync-count">0</span>. Нажми для отправки.'; 
        }
    } catch (e) {
        // Ошибка (сервер не ответил), возвращаем текст и ждем ручного клика
        if (banner) banner.innerHTML = '⚠️ Ошибка связи. Ожидают: <span id="sync-count">' + queue.length + '</span>. Нажми для повтора.';
    }
}

// Открытие экрана аналитики по мышце
function openAnalytics(muscle) {
    showScreen('screen-analytics');
    document.getElementById('analytics-title').innerText = muscle;
    
    let lastDiv = document.getElementById('analytics-last');
    let freqDiv = document.getElementById('analytics-freq');
    lastDiv.innerHTML = '';
    freqDiv.innerHTML = '';

    // Фильтруем журнал
    let history = journalData.slice(1).filter(row => row[2] === muscle);

    if (history.length === 0) {
        lastDiv.innerHTML = '<p style="color: #777;">Нет записей об этой мышце.</p>';
        freqDiv.innerHTML = '<p style="color: #777;">Нет данных.</p>';
        return;
    }

    // Вспомогательная функция для парсинга любых дат (ISO или ДД.ММ.ГГГГ)
    function getTs(dateStr) {
        if (!dateStr) return 0;
        if (typeof dateStr === 'string' && dateStr.includes('T')) return new Date(dateStr).getTime();
        if (typeof dateStr === 'string' && dateStr.includes('.')) {
            let p = dateStr.split('.');
            return new Date(p[2], p[1]-1, p[0]).getTime();
        }
        return new Date(dateStr).getTime();
    }

    // Жестко сортируем историю по дате (от старых к новым)
    history.sort((a, b) => getTs(a[0]) - getTs(b[0]));

    // --- 1. Последняя тренировка ---
    let lastDateTs = getTs(history[history.length - 1][0]);
    let lastSession = history.filter(row => getTs(row[0]) === lastDateTs);
    
    let niceDate = new Date(lastDateTs).toLocaleDateString('ru-RU');
    
    let lastHtml = `<p><strong>Дата:</strong> ${niceDate}</p><ul style="margin-left: 20px; margin-top: 10px; color: #555;">`;
    lastSession.forEach(row => {
        let exName = row[3];
        if (row[4] && row[4] !== 'Обычный') exName += ` (${row[4]})`;
        let note = row[13] ? ` (<em>${row[13]}</em>)` : '';
        lastHtml += `<li>${exName}${note}</li>`;
    });
    lastHtml += '</ul>';
    lastDiv.innerHTML = lastHtml;

    // --- 2. Частота упражнений ---
    let freqMap = {};
    history.forEach(row => {
        let exName = row[3];
        if (row[4] && row[4] !== 'Обычный') exName += ` (${row[4]})`;
        freqMap[exName] = (freqMap[exName] || 0) + 1;
    });

    // Сортируем по убыванию
    let sortedFreq = Object.keys(freqMap).map(key => {
        return { name: key, count: freqMap[key] };
    }).sort((a, b) => b.count - a.count);

    let freqHtml = '<ul style="margin-left: 20px; color: #555; list-style-type: none; padding: 0;">';
    sortedFreq.forEach(item => {
        // Делаем строки кликабельными для следующего шага
        freqHtml += `<li style="margin-bottom: 8px; cursor: pointer; color: #0056b3; text-decoration: underline;" onclick="openExerciseStats('${item.name}', '${muscle}')">${item.name}: <strong style="color: #333;">${item.count}</strong></li>`;
    });
    freqHtml += '</ul>';
    freqDiv.innerHTML = freqHtml;
}

// Открытие истории конкретного упражнения
function openExerciseStats(exFullName, muscle) {
    showScreen('screen-exercise-stats');
    
    let shortName = exFullName.length > 20 ? exFullName.substring(0, 20) + '...' : exFullName;
    document.getElementById('stats-title').innerText = shortName;
    
    let container = document.getElementById('stats-container');
    container.innerHTML = '';

    let history = journalData.slice(1).filter(row => {
        let name = row[3];
        if (row[4] && row[4] !== 'Обычный') name += ` (${row[4]})`;
        return name === exFullName && row[2] === muscle;
    });

    function getTs(dateStr) {
        if (!dateStr) return 0;
        if (typeof dateStr === 'string' && dateStr.includes('T')) return new Date(dateStr).getTime();
        if (typeof dateStr === 'string' && dateStr.includes('.')) {
            let p = dateStr.split('.');
            return new Date(p[2], p[1]-1, p[0]).getTime();
        }
        return new Date(dateStr).getTime();
    }

    // Карточки сортируем Новые сверху
    history.sort((a, b) => getTs(b[0]) - getTs(a[0]));

    let sessionsData = [];
    let cardsHtml = '';

    history.forEach(row => {
        let dateNice = new Date(getTs(row[0])).toLocaleDateString('ru-RU', {day: '2-digit', month: '2-digit'});
        let note = row[13] ? `<div style="font-size: 13px; color: #888; margin-top: 8px; border-top: 1px solid #eee; padding-top: 5px;">📝 ${row[13]}</div>` : '';
        
        let tonnage = 0;
        let details = [];
        
        for(let i = 0; i < 4; i++) {
            let wStr = String(row[5 + i*2] || '');
            let rStr = String(row[6 + i*2] || '');
            if(!wStr && !rStr) continue;

            let wParts = wStr.split('+');
            let rParts = rStr.split('+');
            let maxLen = Math.max(wParts.length, rParts.length);
            
            let setTotal = 0;
            for(let j = 0; j < maxLen; j++) {
                let w = parseFloat(wParts[j]) || 0;
                let r = parseFloat(rParts[j]) || 0;
                setTotal += (w > 0 ? w * r : r); 
            }
            tonnage += setTotal;
            
            if (wStr && wStr !== '0') details.push(`<strong>Сет ${i+1}:</strong> ${wStr}кг × ${rStr}`);
            else details.push(`<strong>Сет ${i+1}:</strong> ${rStr} раз`);
        }

        // Сохраняем данные для графика
        sessionsData.push({ date: dateNice, tonnage: tonnage });

        cardsHtml += `
        <div style="background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); margin-bottom: 15px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <span style="color: #333; font-weight: bold; font-size: 16px;">📅 ${dateNice}</span>
                <span style="background: #e3f2fd; color: #0d47a1; padding: 4px 10px; border-radius: 12px; font-weight: bold; font-size: 14px;">Объем: ${tonnage}</span>
            </div>
            <div style="font-size: 15px; color: #444; line-height: 1.5;">
                ${details.join('<br>')}
            </div>
            ${note}
        </div>`;
    });

    // --- Рисуем мини-график (если тренировок больше 1) ---
    let chartHtml = '';
    if (sessionsData.length > 1) {
        // Для графика переворачиваем массив (Старые слева -> Новые справа)
        let chartData = [...sessionsData].reverse(); 
        let maxVol = Math.max(...chartData.map(s => s.tonnage));

        chartHtml = `
        <div style="background: white; padding: 15px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); margin-bottom: 20px;">
            <div style="font-size: 14px; color: #555; margin-bottom: 15px; font-weight: bold; text-align: center;">Прогресс объема</div>
            <div style="display: flex; align-items: flex-end; justify-content: space-between; height: 100px; border-bottom: 1px solid #ccc; padding-bottom: 5px; gap: 4px;">
        `;

        chartData.forEach(s => {
            // Вычисляем высоту столбика в пикселях (максимум 80px)
            let h = maxVol > 0 ? (s.tonnage / maxVol) * 80 : 0; 
            if(h < 4 && s.tonnage > 0) h = 4; // Минимальная высота, чтобы не исчез

            chartHtml += `
                <div style="display: flex; flex-direction: column; align-items: center; flex: 1;">
                    <span style="font-size: 10px; color: #888; margin-bottom: 4px;">${s.tonnage}</span>
                    <div style="background: #e74c3c; width: 100%; max-width: 25px; height: ${h}px; border-radius: 3px 3px 0 0;"></div>
                </div>
            `;
        });
        chartHtml += `</div></div>`;
    }

    container.innerHTML = chartHtml + cardsHtml;

}
