
const $ = (s) => document.querySelector(s);

const defaults = {
  sets: [
    {name:"Во что поиграть", items:["CS2","GTA V","Cyberpunk 2077","Minecraft","Red Dead Redemption 2"]},
    {name:"Что поесть", items:["Пицца","Бургер","Суши","Паста","Шаурма","Пельмени"]},
    {name:"Что посмотреть", items:["Фильм","Сериал","Аниме","Документалка"]},
    {name:"Чем заняться", items:["Погулять","Посмотреть фильм","Поиграть","Позаниматься спортом","Попробовать что-то новое"]},
    {name:"Куда сходить", items:["Кино","Парк","Кафе","Торговый центр","Развлекательный центр"]}
  ],
  history: [],
  games: [],
  settings: {sounds:true, animations:true, confetti:true},
  excludeWinner:false
};

let data;
try {
  data = {...defaults,...JSON.parse(localStorage.getItem("randomizerData"))};
} catch {
  data = JSON.parse(JSON.stringify(defaults));
}

function save() {
  localStorage.setItem("randomizerData",JSON.stringify(data));
}

let page = "home";
let currentItems = [...data.sets[0].items];
let currentName = data.sets[0].name;
let mode = "random";
let weights = [];
let spinning = false;
let rotation = 0;
let chanceRotation = 0;
let lastWinner = "";
let activeSet = null;

const challenges = [
  ["🎮","Игровой вечер","Поиграй в игру, которую давно не запускал."],
  ["🚶","Прогулка","Найди новое место для прогулки."],
  ["🍳","Новый вкус","Попробуй блюдо, которое раньше не ел."],
  ["🎬","Киночеллендж","Посмотри фильм в необычном для себя жанре."],
  ["📚","Новые знания","Узнай сегодня три интересных факта."],
  ["⚡","Смена привычки","Попробуй провести час без социальных сетей."],
  ["🎵","Музыкальный день","Послушай альбом нового для себя исполнителя."],
  ["🎯","Мини-задача","Закончи небольшое дело, которое откладывал."],
  ["🧩","Испытание","Реши головоломку."],
  ["🌍","Исследователь","Открой для себя новое место в своём городе."],
  ["🎨","Творчество","Создай что-нибудь своими руками."],
  ["👥","Для компании","Предложи друзьям необычное совместное занятие."]
];

const icons = {
  home:"🏠", chances:"🎯", choice:"🎲",
  challenges:"⚡", sets:"📦", history:"📜", settings:"⚙️"
};

function escapeHTML(str) {
  return String(str).replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function button(label, action, cls="secondary-button") {
  return `<button class="${cls}" onclick="${action}">${label}</button>`;
}

function navigate(p) {
  page=p;
  render();
}

function render() {
  const app=$("#app");
  app.innerHTML=`
    <header class="header">
      <div class="logo">RANDOMIZER<span>.</span></div>
      <button class="secondary-button" onclick="navigate('settings')">⚙️</button>
    </header>
    <main id="content">${getPage()}</main>
    <nav class="tabs">
      ${Object.entries(icons).map(([k,v])=>`
        <button class="tab ${page===k?'active':''}" onclick="navigate('${k}')">
          <span>${v}</span><span>${({
            home:"Главная",chances:"Шансы",choice:"Выбор",
            challenges:"Задания",sets:"Наборы",
            history:"История",settings:"Настройки"
          })[k]}</span>
        </button>`).join("")}
    </nav>`;
  if(page==="home" || page==="chances") drawWheel();
}

function getPage() {
  switch(page) {
    case "home": return homePage();
    case "chances": return chancesPage();
    case "choice": return choicePage();
    case "challenges": return challengePage();
    case "sets": return setsPage();
    case "history": return historyPage();
    case "settings": return settingsPage();
    default:return homePage();
  }
}

function homePage() {
  return `
    <section class="card">
      <p class="subtitle">ТВОЙ ПОМОЩНИК В ПРИНЯТИИ РЕШЕНИЙ</p>
      <h1>Не знаешь, что выбрать?</h1>
      <p class="subtitle">Пусть случай решит за тебя.</p>
    </section>
    <section class="card">
      <div class="option">
        <b id="wheelName">${escapeHTML(currentName)}</b>
        <button class="secondary-button" onclick="navigate('sets')">Изменить</button>
      </div>
      <div class="wheel-wrap">
        <div class="pointer">▼</div>
        <canvas id="wheel" width="600" height="600"></canvas>
      </div>
      <div class="wheel-result" id="result">
        <p class="subtitle">ГОТОВ К ВЫБОРУ?</p>
        <strong>Крути колесо!</strong>
      </div>
      <button class="yellow-button" id="spinButton" onclick="spin()">🎡 КРУТИТЬ</button>
      <p class="subtitle" style="text-align:center;margin-top:12px">
        ${data.excludeWinner?"Выпавший вариант будет исключён":"Все варианты остаются в колесе"}
      </p>
      ${button("Настроить исключение","toggleExclude()")}
    </section>
    <h2>Быстрый доступ</h2>
    <div class="grid">
      ${[
        ["🎯","Шансы","chances"],
        ["🍕","Что поесть","choice"],
        ["⚡","Челленджи","challenges"],
        ["📦","Мои наборы","sets"]
      ].map(x=>`
        <div class="tile" onclick="navigate('${x[2]}')">
          <div class="emoji">${x[0]}</div><b>${x[1]}</b>
        </div>`).join("")}
    </div>`;
}

function chancesPage() {
  return `
    <section class="page-intro">
      <p class="eyebrow">ВЕРОЯТНОСТИ</p>
      <h1>Кому сегодня повезёт?</h1>
      <p class="subtitle">Рассчитай шансы для своих вариантов, а затем запусти розыгрыш.</p>
    </section>
    <section class="card chance-setup">
      <div class="mode-switch">
        <button class="mode-button ${mode==="random"?"active":""}" onclick="setMode('random')">
          <span>🎲</span><b>Рандом</b><small>Случайные шансы</small>
        </button>
        <button class="mode-button ${mode==="factors"?"active":""}" onclick="setMode('factors')">
          <span>🧠</span><b>По факторам</b><small>На основе интереса</small>
        </button>
      </div>
      ${mode==="factors"?`
        <div class="section-heading"><h2>Мои игры</h2><p class="subtitle">Добавь игры и оцени, насколько хочешь в них вернуться.</p></div>
        <div class="add-game-row">
          <input id="gameName" placeholder="Например, Cyberpunk 2077">
          <button class="add-button" onclick="addGame()">＋</button>
        </div>
        ${factors.length?factors.map((g,i)=>`
          <div class="factor-card">
            <div class="factor-title"><b>${escapeHTML(g.name)}</b>${button("Убрать",`removeGame(${i})`,"tiny-button")}</div>
            <label>Желание играть <b id="d${i}">${g.desire}/10</b></label>
            <input class="range-input" type="range" min="0" max="10" value="${g.desire}" oninput="updateFactor(${i},'desire',this.value)">
            <div class="factor-grid">
              <div><label>Осталось достижений</label><input type="number" min="0" max="500" value="${g.achievements}" oninput="updateFactor(${i},'achievements',this.value)"></div>
              <div><label>Новый контент (0–10)</label><input type="number" min="0" max="10" value="${g.content}" oninput="updateFactor(${i},'content',this.value)"></div>
            </div>
            <label class="check-option"><input type="checkbox" ${g.days?"checked":""} onchange="updateFactor(${i},'days',this.checked?1:0)"> Давно не запускал</label>
          </div>`).join(""):`<div class="empty-state">Пока нет игр. Добавь хотя бы две, чтобы рассчитать шансы.</div>`}
        ${factors.length>=2?button("Рассчитать вероятности","calculateFactors()","yellow-button"):""}
      `: `
        <div class="section-heading"><h2>Твои варианты</h2><p class="subtitle">Введи названия через запятую или каждое с новой строки.</p></div>
        <textarea id="randomItems" class="chance-textarea" placeholder="Cyberpunk 2077&#10;Minecraft&#10;Red Dead Redemption 2"></textarea>
        <button class="yellow-button" onclick="randomChances()">Рассчитать вероятности</button>
      `}
    </section>
    <section class="card chance-result-card">
      <div class="section-heading"><h2>Распределение шансов</h2><p class="subtitle" id="chanceHint">После расчёта здесь появятся вероятности.</p></div>
      <div class="chance-visual">
        <div class="chance-pointer">▼</div>
        <canvas id="chanceWheel" width="600" height="600"></canvas>
      </div>
      <div id="probabilityResults" class="probability-list"><div class="empty-state">Сначала рассчитай шансы для своих вариантов.</div></div>
      <button class="yellow-button" id="chanceSpinButton" onclick="spinChance()" disabled>🎯 Испытать удачу</button>
      <p class="helper-text">Колесо остановится на выбранном варианте. Размер сектора соответствует его вероятности.</p>
    </section>`;
}
function choicePage() {
  return `
    <h1>🎲 Случайный выбор</h1>
    <p class="subtitle">Выбери категорию или создай собственный выбор.</p>
    <div class="grid">
      ${[
        ["🍕","Что поесть",0],
        ["🎮","Во что играть",1],
        ["🎬","Что посмотреть",2],
        ["⚡","Чем заняться",3],
        ["📍","Куда сходить",4]
      ].map(x=>`
        <div class="tile" onclick="openSet(${x[2]})">
          <div class="emoji">${x[0]}</div><b>${x[1]}</b>
        </div>`).join("")}
    </div>
    <section class="card" style="margin-top:16px">
      <h2>Свой случайный выбор</h2>
      <input id="customChoice" placeholder="Введи варианты через запятую">
      <button class="yellow-button" onclick="chooseCustom()">Выбрать случайно</button>
      <div id="customResult" class="wheel-result" style="margin-top:15px"></div>
    </section>`;
}

function challengePage() {
  return `
    <section class="card">
      <h1>⚡ Челленджи</h1>
      <p class="subtitle">Найди себе занятие и попробуй что-то новое.</p>
      <div class="option">
        <b>Сложность</b>
        <select id="difficulty">
          <option value="all">Любая</option>
          <option value="easy">Лёгкая</option>
          <option value="medium">Средняя</option>
          <option value="hard">Продвинутая</option>
        </select>
      </div>
      <button class="yellow-button" onclick="newChallenge()">🎲 Сгенерировать челлендж</button>
      <div id="challengeResult" class="wheel-result" style="margin-top:18px">
        <div class="emoji">🎯</div><b>Твоё следующее приключение ждёт!</b>
      </div>
    </section>
    <h2>Примеры заданий</h2>
    ${challenges.slice(0,5).map(c=>`
      <div class="option"><span>${c[0]} ${c[1]}</span></div>`).join("")}`;
}

function setsPage() {
  return `
    <section class="card">
      <h1>📦 Наборы</h1>
      <p class="subtitle">Готовые подборки и твои собственные колёса.</p>
      <button class="yellow-button" onclick="createSet()">+ Создать свой набор</button>
    </section>
    <h2>Готовые наборы</h2>
    ${data.sets.map((s,i)=>`
      <div class="option">
        <div><b>${escapeHTML(s.name)}</b><p class="subtitle">${s.items.length} вариантов</p></div>
        ${button("Открыть",`openSet(${i})`)}
      </div>`).join("")}
    <h2>Мои наборы</h2>
    ${data.customSets?.length?data.customSets.map((s,i)=>`
      <div class="option">
        <div><b>${escapeHTML(s.name)}</b><p class="subtitle">${s.items.length} вариантов</p></div>
        ${button("Открыть",`openCustomSet(${i})`)}
        ${button("Удалить",`deleteSet(${i})`)}
      </div>`).join(""):`<p class="subtitle">Пока нет собственных наборов.</p>`}
    <div id="setEditor"></div>`;
}

function historyPage() {
  return `
    <h1>📜 История</h1>
    ${data.history.length?`
      ${button("Очистить историю","clearHistory()")}
      ${data.history.slice().reverse().map(h=>`
        <div class="option">
          <div><b>${escapeHTML(h.result)}</b><p class="subtitle">${escapeHTML(h.name)} · ${h.date}</p></div>
        </div>`).join("")}
    `:`<section class="card"><p class="subtitle">Здесь появятся результаты твоих выборов.</p></section>`}`;
}

function settingsPage() {
  return `
    <h1>⚙️ Настройки</h1>
    <section class="card">
      <h2>Эффекты редкости</h2>
      <label><input type="checkbox" ${data.settings.animations?"checked":""} onchange="setting('animations',this.checked)"> Анимации</label>
      <label><input type="checkbox" ${data.settings.sounds?"checked":""} onchange="setting('sounds',this.checked)"> Звуки</label>
      <label><input type="checkbox" ${data.settings.confetti?"checked":""} onchange="setting('confetti',this.checked)"> Конфетти и вспышки</label>
    </section>
    <section class="card">
      <h2>Колесо</h2>
      <label><input type="checkbox" ${data.excludeWinner?"checked":""} onchange="toggleExclude()"> Исключать выпавший вариант</label>
    </section>
    <section class="card">
      <h2>Данные</h2>
      <p class="subtitle">Все списки и настройки хранятся в памяти браузера на этом устройстве.</p>
      ${button("Сбросить все данные","resetData()")}
    </section>`;
}

// Колесо

function getWeights() {
  return weights.length===currentItems.length?weights:currentItems.map(()=>1);
}

function drawWheel() {
  const canvas=$("#wheel");
  if(canvas) paint(canvas,currentItems,currentItems.map(()=>1),rotation);
  const c=$("#chanceWheel");
  if(c && weights.length) paint(c,currentItems,weights,chanceRotation);
}

function paint(canvas,items,ws,angle=0) {
  const ctx=canvas.getContext("2d");
  const cx=300,cy=300,r=275;
  ctx.clearRect(0,0,600,600);
  if(!items.length)return;
  const sum=ws.reduce((a,b)=>a+b,0);
  let start=angle-Math.PI/2;
  const colors=["#FFDD00","#353535","#555555","#242424","#777777"];
  items.forEach((item,i)=>{
    const end=start+Math.PI*2*ws[i]/sum;
    ctx.beginPath();
    ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,start,end);
    ctx.closePath();
    ctx.fillStyle=colors[i%colors.length];
    ctx.fill();
    ctx.strokeStyle="#080808";
    ctx.lineWidth=5;
    ctx.stroke();
    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate((start+end)/2);
    ctx.fillStyle=i%colors.length===0?"#111111":"#FFFFFF";
    ctx.font="bold 19px sans-serif";
    ctx.textAlign="right";
    ctx.fillText(item.length>17?item.slice(0,15)+"…":item,r-18,7);
    ctx.restore();
    start=end;
  });
  ctx.beginPath();
  ctx.arc(cx,cy,34,0,Math.PI*2);
  ctx.fillStyle="#080808";
  ctx.fill();
  ctx.strokeStyle="#FFDD00";
  ctx.lineWidth=7;
  ctx.stroke();
}

function spin() {
  if(spinning || !currentItems.length)return;
  spinning=true;
  const btn=$("#spinButton");
  if(btn)btn.disabled=true;
  const ws=currentItems.map(()=>1);
  const sum=ws.reduce((a,b)=>a+b,0);
  const target=Math.random()*sum;
  let acc=0,index=0;
  for(let i=0;i<ws.length;i++){
    acc+=ws[i];
    if(target<acc){index=i;break;}
  }
  const segment=Math.PI*2/currentItems.length;
  const targetAngle=-Math.PI/2-(index+.5)*segment;
  const turns=6+Math.random()*4;
  const end=rotation+turns*Math.PI*2+targetAngle-rotation%(Math.PI*2);
  animateSpin(end,()=>finishSpin(index,100/currentItems.length));
}

function animateSpin(end,callback) {
  const start=rotation;
  const duration=data.settings.animations?4800:10;
  const began=performance.now();
  function frame(now) {
    const t=Math.min(1,(now-began)/duration);
    const eased=1-Math.pow(1-t,4);
    rotation=start+(end-start)*eased;
    const c=$("#wheel");
    if(c)paint(c,currentItems,currentItems.map(()=>1),rotation);
    if(t<1)requestAnimationFrame(frame);
    else callback();
  }
  requestAnimationFrame(frame);
}

function finishSpin(index,probability) {
  const winner=currentItems[index];
  lastWinner=winner;
  addHistory(winner,currentName);
  const result=$("#result");
  if(result)result.innerHTML=`<p class="subtitle">РЕЗУЛЬТАТ</p><strong>${escapeHTML(winner)}</strong>`;
  if(probability<10)rareEffect(probability);
  if(data.excludeWinner)currentItems.splice(index,1);
  spinning=false;
  const btn=$("#spinButton");
  if(btn)btn.disabled=false;
  drawWheel();
  save();
}

function spinChance() {
  if(spinning || !weights.length || !currentItems.length) return;
  const total=weights.reduce((a,b)=>a+b,0);
  if(!total) return;
  spinning=true;
  const btn=$("#chanceSpinButton");
  if(btn) btn.disabled=true;
  const pick=Math.random()*total;
  let acc=0,index=weights.length-1;
  for(let i=0;i<weights.length;i++){acc+=weights[i];if(pick<acc){index=i;break;}}
  const probability=weights[index]/total*100;
  const before=weights.slice(0,index).reduce((a,b)=>a+b,0)/total*Math.PI*2;
  const slice=weights[index]/total*Math.PI*2;
  const target=-before-slice/2;
  const current=chanceRotation;
  const fullTurns=Math.PI*2*(5+Math.floor(Math.random()*3));
  const delta=((target-current)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
  const end=current+fullTurns+delta;
  const began=performance.now();
  const duration=data.settings.animations?4400:20;
  function frame(now){
    const t=Math.min(1,(now-began)/duration);
    const eased=1-Math.pow(1-t,4);
    chanceRotation=current+(end-current)*eased;
    const canvas=$("#chanceWheel");
    if(canvas) paint(canvas,currentItems,weights,chanceRotation);
    if(t<1) requestAnimationFrame(frame);
    else {
      chanceRotation=end%(Math.PI*2);
      spinning=false;
      if(btn) btn.disabled=false;
      const result=$("#probabilityResults");
      const winner=currentItems[index];
      const hint=$("#chanceHint");
      if(hint) hint.textContent="Результат розыгрыша";
      const chosen=document.querySelector('[data-prob-index="'+index+'"]');
      if(chosen) chosen.classList.add("winner-row");
      addHistory(winner,"Шансы");
      if(probability<10) rareEffect(probability);
    }
  }
  requestAnimationFrame(frame);
}

function rareEffect(probability) {
  const title=probability<1?"👑 IMPOSSIBLE?!":probability<3?"🤯 HOLY SHIT!":probability<7?"🔥 PERFECT!":"😮 NICE!";
  if(!data.settings.animations && !data.settings.confetti)return;
  const el=document.createElement("div");
  el.className="rare";
  el.innerHTML=`<div class="emoji">${probability<1?"👑🤯🎉":"🎉⚡✨"}</div><h1>${title}</h1><h1>${probability.toFixed(2)}%</h1><p>НЕВЕРОЯТНОЕ ВЫПАДЕНИЕ!</p><button class="yellow-button" style="margin-top:30px;width:80%" onclick="this.parentElement.remove()">Продолжить</button>`;
  document.body.appendChild(el);
  if(data.settings.sounds)beep();
}

function beep() {
  try {
    const ctx=new (window.AudioContext||window.webkitAudioContext)();
    const osc=ctx.createOscillator();
    const gain=ctx.createGain();
    osc.connect(gain);gain.connect(ctx.destination);
    osc.frequency.value=700;
    gain.gain.value=.08;
    osc.start();
    osc.stop(ctx.currentTime+.2);
  } catch(e){}
}

// Вероятности

function setMode(m) {
  mode=m;weights=[];render();
}

function randomChances() {
  const text=$("#randomItems").value;
  const items=text.split(/[\\n,]+/).map(x=>x.trim()).filter(Boolean);
  if(items.length<2)return alert("Добавь минимум два варианта.");
  currentItems=items;
  currentName="Случайные шансы";
  const raw=items.map(()=>Math.random()+.05);
  const total=raw.reduce((a,b)=>a+b,0);
  weights=raw.map(x=>x/total*100);
  chanceRotation=0;
  showProbabilities();
}

function addGame() {
  const name=$("#gameName").value.trim();
  if(!name)return;
  data.games.push({name,desire:5,achievements:0,content:0,days:0});
  save();render();
}

function removeGame(i) {
  data.games.splice(i,1);save();render();
}

function updateFactor(i,key,value) {
  const g=data.games[i];
  g[key]=key==="days"?(value?1:0):Math.max(0,Number(value)||0);
  if(key==="desire")$("#d"+i).textContent=g.desire+"/10";
  if(key==="achievements")$("#a"+i).textContent=g.achievements;
  if(key==="content")$("#c"+i).textContent=g.content+"/10";
  save();
}

function calculateFactors() {
  if(data.games.length<2)return alert("Добавь минимум две игры.");
  currentItems=data.games.map(g=>g.name);
  currentName="Выбор по факторам";
  const raw=data.games.map(g=>
    1+g.desire*8+
    Math.min(g.achievements,50)*.25+
    g.content*1.5+
    g.days*2
  );
  weights=raw.map(x=>x/raw.reduce((a,b)=>a+b,0)*100);
  showProbabilities();
}

function showProbabilities() {
  const el=$("#probabilityResults");
  el.innerHTML=currentItems.map((item,i)=>`
    <div class="probability-row" data-prob-index="${i}">
      <div class="probability-name"><span>${escapeHTML(item)}</span><b>${weights[i].toFixed(1)}%</b></div>
      <div class="probability-track"><i style="width:${weights[i]}%"></i></div>
    </div>`).join("");
  const c=$("#chanceWheel");
  if(c) paint(c,currentItems,weights,chanceRotation);
  const btn=$("#chanceSpinButton");
  if(btn) btn.disabled=false;
  const hint=$("#chanceHint");
  if(hint) hint.textContent="Шансы рассчитаны. Теперь можно запустить колесо.";
  save();
}

// Выбор и наборы

function openSet(i) {
  const s=data.sets[i];
  if(!s)return;
  currentItems=[...s.items];
  currentName=s.name;
  weights=[];
  navigate("home");
}

function chooseCustom() {
  const items=$("#customChoice").value.split(",").map(x=>x.trim()).filter(Boolean);
  if(!items.length)return;
  const winner=items[Math.floor(Math.random()*items.length)];
  $("#customResult").innerHTML=`<strong>${escapeHTML(winner)}</strong>`;
  addHistory(winner,"Случайный выбор");
}

function createSet() {
  $("#setEditor").innerHTML=`
    <section class="card">
      <h2>Новый набор</h2>
      <input id="newSetName" placeholder="Название набора">
      <textarea id="newSetItems" placeholder="Каждый вариант с новой строки" rows="6"></textarea>
      <button class="yellow-button" onclick="saveSet()">Сохранить набор</button>
    </section>`;
}

function saveSet() {
  const name=$("#newSetName").value.trim();
  const items=$("#newSetItems").value.split("\n").map(x=>x.trim()).filter(Boolean);
  if(!name||items.length<2)return alert("Укажи название и минимум два варианта.");
  if(!data.customSets)data.customSets=[];
  data.customSets.push({name,items});
  save();render();
}

function openCustomSet(i) {
  const s=data.customSets[i];
  currentItems=[...s.items];currentName=s.name;
  navigate("home");
}

function deleteSet(i) {
  if(confirm("Удалить этот набор?")) {
    data.customSets.splice(i,1);save();render();
  }
}

// Челленджи

function newChallenge() {
  const c=challenges[Math.floor(Math.random()*challenges.length)];
  const result=$("#challengeResult");
  result.innerHTML=`
    <div class="emoji">${c[0]}</div>
    <h2>${c[1]}</h2>
    <p class="subtitle">${c[2]}</p>`;
  addHistory(c[1],"Челлендж");
}

// История и настройки

function addHistory(result,name) {
  data.history.push({
    result,name,
    date:new Date().toLocaleString("ru-RU")
  });
  if(data.history.length>100)data.history.shift();
  save();
}

function clearHistory() {
  if(confirm("Очистить историю?")) {
    data.history=[];save();render();
  }
}

function toggleExclude() {
  data.excludeWinner=!data.excludeWinner;
  save();render();
}

function setting(key,value) {
  data.settings[key]=value;save();
}

function resetData() {
  if(confirm("Удалить все сохранённые данные?")) {
    localStorage.removeItem("randomizerData");
    location.reload();
  }
}

// Старт

render();

