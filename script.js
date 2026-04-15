let isSouthernHemisphere = true;
const today = new Date();

function getMoonData(date) {
    const lp = 2551442.8; 
    const new_moon = new Date('1970-01-07T20:35:00Z');
    const phase = ((date.getTime() - new_moon.getTime()) / 1000) % lp;
    const age = phase / (24 * 3600);
    const pct = phase / lp;
    
    // Iluminação (0 a 100)
    const illumination = Math.round((1 - Math.cos(2 * Math.PI * pct)) * 50);
    return { age, pct, illumination };
}

function calculateMoonTimes(age) {
    // Estimativa baseada no ciclo de 24h atrasando 50 min por dia de idade
    // Lua Nova (idade 0) nasce aprox. às 06:00 e se põe às 18:00
    let riseHour = (6 + (age * 0.833)) % 24; 
    let setHour = (18 + (age * 0.833)) % 24;

    return {
        rise: formatTime(riseHour),
        set: formatTime(setHour)
    };
}

function formatTime(decimalHour) {
    let hours = Math.floor(decimalHour);
    let minutes = Math.round((decimalHour - hours) * 60);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

function updateUI() {
    const moonInfo = getMoonData(today);
    const age = moonInfo.age;
    const pct = moonInfo.pct;
    const data = getMoonData(today);
    const times = calculateMoonTimes(data.age);

    document.getElementById('rise-val').innerText = times.rise;
    document.getElementById('set-val').innerText = times.set;
    document.getElementById('current-date').innerText = today.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
    document.getElementById('lum-val').innerText = data.illumination + "%";
    document.getElementById('age-val').innerText = age.toFixed(1) + "d";
    
    const phase = getPhaseName(age);
    document.getElementById('phase-name').innerText = phase;
    
    updateActivities(phase, data.illumination);
    drawMoon(pct);
    renderForecast();
    calculateNextFullMoon(age);
}

function getPhaseName(age) {
    if (age < 1.84) return "Lua Nova";
    if (age < 9.22) return "Lua Crescente";
    if (age < 12.91) return "Crescente Gibosa";
    if (age < 16.61) return "Lua Cheia";
    if (age < 23.99) return "Lua Minguante";
    return "Lua Nova";
}

function updateActivities(phase, illum) {
    const pesca = (phase === "Lua Nova" || phase === "Lua Cheia") ? "Excelente" : "Moderada";
    const plantio = (phase.includes("Crescente")) ? "Ideal: Folhas" : "Ideal: Raízes";
    const foto = (illum > 90) ? "Céus Brilhantes" : (illum < 10) ? "Astrofotografia" : "Boa";

    document.getElementById('act-pesca').querySelector('span').innerText = pesca;
    document.getElementById('act-plantio').querySelector('span').innerText = plantio;
    document.getElementById('act-foto').querySelector('span').innerText = foto;
}

function drawMoon(pct) {
    const canvas = document.getElementById('moonCanvas');
    const ctx = canvas.getContext('2d');
    const r = 100;
    ctx.clearRect(0,0,300,300);
    
    // Desenho básico e máscara de sombra (Simplificado para performance)
    ctx.save();
    ctx.translate(150, 150);
    if (!isSouthernHemisphere) ctx.rotate(Math.PI); // Inverte para Hemisfério Norte

    // Fundo escuro
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI*2);
    ctx.fillStyle = "#161b22";
    ctx.fill();

    // Lógica de iluminação (Curva de elipse)
    ctx.beginPath();
    ctx.arc(0, 0, r, Math.PI/2, Math.PI*1.5, pct < 0.5);
    const cp = r * (1 - pct * 2) * (pct < 0.5 ? 1 : -1);
    ctx.bezierCurveTo(cp, -r, cp, r, 0, r);
    ctx.fillStyle = "#fbc531";
    ctx.fill();
    ctx.restore();
}

function toggleHemisphere() {
    isSouthernHemisphere = !isSouthernHemisphere;
    document.getElementById('hemisphere-label').innerText = isSouthernHemisphere ? "Hemisfério Sul" : "Hemisfério Norte";
    updateUI();
}

function calculateNextFullMoon(age) {
    const daysLeft = 14.76 - age; // Aproximação da cheia
    const result = daysLeft < 0 ? 29.53 + daysLeft : daysLeft;
    document.getElementById('next-full').innerText = Math.round(result) + " dias";
}

// Funções de Modal e Agenda (Mantidas da versão anterior...)
function openModal(t){ document.getElementById("infoModal").style.display="block"; document.getElementById("modal-text").innerHTML = "Conteúdo de "+t; }
function closeModal(){ document.getElementById("infoModal").style.display="none"; }

let currentViewDate = new Date(); // Data que o calendário está exibindo

function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const label = document.getElementById('month-year-label');
    grid.innerHTML = '';

    const year = currentViewDate.getFullYear();
    const month = currentViewDate.getMonth();
    
    label.innerText = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(currentViewDate);

    // Primeiro dia do mês e total de dias
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Espaços vazios antes do dia 1
    for (let i = 0; i < firstDay; i++) {
        const spacer = document.createElement('div');
        grid.appendChild(spacer);
    }

    // Gerar os dias
    for (let day = 1; day <= daysInMonth; day++) {
        const dateObj = new Date(year, month, day);
        const dayDiv = document.createElement('div');
        dayDiv.className = 'calendar-day';
        
        // Marcar o dia atual
        if (dateObj.toDateString() === new Date().toDateString()) {
            dayDiv.classList.add('today');
        }

        const moonData = getMoonData(dateObj);
        const phase = getPhaseName(moonData.age);

        dayDiv.innerHTML = `
            <span>${day}</span>
            <div class="moon-icon-small" style="box-shadow: inset ${getShadowStyle(moonData.pct)} #fbc531"></div>
        `;
        
        // Ao clicar, o site atualiza a Lua principal para aquela data
        dayDiv.onclick = () => {
            today.setTime(dateObj.getTime());
            updateUI();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        grid.appendChild(dayDiv);
    }
}

// Auxiliar para a sombra do mini-ícone
function getShadowStyle(pct) {
    if (pct < 0.25) return "-8px 0px 0px";
    if (pct < 0.5) return "-2px 0px 0px";
    if (pct < 0.75) return "2px 0px 0px";
    return "8px 0px 0px";
}

function changeMonth(step) {
    currentViewDate.setMonth(currentViewDate.getMonth() + step);
    renderCalendar();
}

// Inicie o calendário junto com a UI
renderCalendar();

const astronomicalEvents = [
    {
        date: new Date('2026-03-03'),
        title: "Eclipse Lunar Total",
        desc: "A Lua de Sangue será visível em grande parte do Brasil.",
        icon: "🔴"
    },
    {
        date: new Date('2026-05-31'),
        title: "Superlua Cheia",
        desc: "A lua aparecerá 14% maior e mais brilhante que o normal.",
        icon: "🌕"
    },
    {
        date: new Date('2026-08-12'),
        title: "Chuva de Meteoros Perseidas",
        desc: "Melhor visibilidade com a Lua em fase minguante.",
        icon: "🌠"
    },
    {
        date: new Date('2026-11-24'),
        title: "Conjunção Lua e Vênus",
        desc: "Um espetáculo visual logo após o pôr do sol.",
        icon: "✨"
    }
];

function renderRareEvents() {
    const container = document.getElementById('events-container');
    container.innerHTML = '';

    // Ordenar eventos para mostrar os mais próximos primeiro
    const futureEvents = astronomicalEvents
        .filter(event => event.date >= new Date('2026-01-01')) // Filtro para o ano de 2026
        .sort((a, b) => a.date - b.date);

    futureEvents.forEach(event => {
        const timeDiff = event.date - today;
        const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
        
        // Só mostrar eventos que ainda não passaram muito tempo ou que estão por vir
        if (daysDiff < -2) return; 

        const dateFormatted = event.date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
        
        const card = document.createElement('div');
        card.className = 'event-card';
        
        const isSoon = daysDiff > 0 && daysDiff <= 15;

        card.innerHTML = `
            <div class="event-date">
                ${dateFormatted.split(' de ')[0]}<br>${dateFormatted.split(' de ')[1].toUpperCase()}
            </div>
            <div class="event-info">
                <h4>${event.icon} ${event.title} ${isSoon ? '<span class="badge-soon">EM BREVE</span>' : ''}</h4>
                <p>${event.desc}</p>
            </div>
        `;

        // Adicionar funcionalidade de clique para agendar esse evento raro também
        card.onclick = () => {
            const d = event.date.toISOString().split('T')[0].replace(/-/g, '');
            const url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${d}T220000Z/${d}T235900Z&details=${encodeURIComponent(event.desc)}`;
            window.open(url, '_blank');
        };

        container.appendChild(card);
    });
}

// Chame esta função na sua inicialização (updateUI ou no final do arquivo)
renderRareEvents();

function calculateBirthMoon() {
    const input = document.getElementById('birth-date-input').value;
    if (!input) {
        alert("Por favor, selecione uma data!");
        return;
    }

    const birthDate = new Date(input + "T12:00:00"); // Meio-dia para evitar erros de fuso
    const data = getMoonData(birthDate);
    const phase = getPhaseName(data.age);
    
    // Configurações visuais por fase
    const phaseConfigs = {
        "Lua Nova": { icon: "🌑", desc: "Você nasceu sob o mistério e o início de novos ciclos." },
        "Lua Crescente": { icon: "🌒", desc: "Sua energia é de crescimento, aprendizado e expansão." },
        "Quarto Crescente": { icon: "🌓", desc: "Força e determinação definem o seu caminho." },
        "Crescente Gibosa": { icon: "🌔", desc: "Você busca a perfeição e a clareza em tudo o que faz." },
        "Lua Cheia": { icon: "🌕", desc: "Brilho intenso e emoções à flor da pele marcam sua essência." },
        "Lua Minguante": { icon: "🌘", desc: "Sabedoria, reflexão e desapego são seus grandes dons." },
        "Quarto Minguante": { icon: "🌗", desc: "Você sabe a hora certa de deixar ir e se renovar." }
    };

    // Fallback caso a fase seja muito específica
    const config = phaseConfigs[phase] || { icon: "🌙", desc: "A Lua iluminava sua chegada de forma única." };

    // Preencher o card
    document.getElementById('birth-moon-icon').innerText = config.icon;
    document.getElementById('birth-phase-name').innerText = phase;
    document.getElementById('birth-description').innerText = config.desc;

    // Mostrar a área de resultado
    const resultArea = document.getElementById('birth-result-area');
    resultArea.classList.remove('hidden');
    
    // Scroll suave até o resultado
    resultArea.scrollIntoView({ behavior: 'smooth' });
}

function shareOnWhatsApp() {
    const fase = document.getElementById('birth-phase-name').innerText;
    const urlSite = window.location.href; // Pega o link do seu site automaticamente
    
    // Mensagem personalizada para o Status
    const texto = encodeURIComponent(
        `🌙 Descobri que nasci sob a ${fase}! \n\n` +
        `Veja qual era a sua lua também no Lunar Master: \n` +
        `${urlSite}`
    );

    // Link para abrir o WhatsApp com a mensagem
    const wpUrl = `https://api.whatsapp.com/send?text=${texto}`;
    
    window.open(wpUrl, '_blank');
}

updateUI();

