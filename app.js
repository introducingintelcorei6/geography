'use strict';
let DB = [], score = {ok: 0, all: 0};
const $ = s => document.querySelector(s), app = $('#app');
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
const fmt = n => n.toLocaleString('ru-RU');
const has = k => DB.filter(c => c[k] != null && c[k] !== '');

const MODES = {
  capitalChoice: {title: '✅ Столица: выбор', run: capitalChoice},
  capitalType: {title: '⌨️ Столица: ввод', run: capitalType},
  compare: {title: '⚖️ Сравнение', run: compare},
  flagChoice: {title: '🏳️ Флаг → страна', run: flagChoice},
  soon: {title: '🔜 Скоро', run: soon}
};

function nav(active) {
  $('#nav').innerHTML = '';
  for (const [id, m] of Object.entries(MODES)) {
    const b = document.createElement('button');
    b.textContent = m.title;
    if (id === active) b.className = 'on';
    b.onclick = () => { score = {ok: 0, all: 0}; start(id); };
    $('#nav').append(b);
  }
}
function start(id) { nav(id); MODES[id].run(); }
function scoreLine() { return `<p class="score">Верно: ${score.ok} из ${score.all}</p>`; }
function done(ok) { score.all++; if (ok) score.ok++; }

// Радиокнопки: 4 варианта
function choiceQuiz({question, big, correct, wrong, again}) {
  const opts = shuffle([correct, ...shuffle(wrong).slice(0, 3)]);
  app.innerHTML = `<div class="card">${big ? `<div class="flag">${big}</div>` : ''}<p class="q">${question}</p>
    <div id="opts">${opts.map((o, i) => `<label class="opt"><input type="radio" name="o" value="${i}"> ${o}</label>`).join('')}</div>
    <p class="msg" id="msg"></p><button class="primary" id="go">Проверить</button>${scoreLine()}</div>`;
  $('#go').onclick = () => {
    if ($('#go').dataset.next) return again();
    const sel = document.querySelector('input[name=o]:checked');
    if (!sel) return;
    const ok = opts[sel.value] === correct;
    done(ok);
    document.querySelectorAll('.opt').forEach((el, i) => {
      el.querySelector('input').disabled = true;
      if (opts[i] === correct) el.classList.add('ok');
      else if (el.contains(sel)) el.classList.add('bad');
    });
    $('#msg').innerHTML = ok ? '<span class="ok-t">Верно!</span>' : `<span class="bad-t">Неверно.</span> Правильно: ${correct}`;
    $('#go').textContent = 'Дальше'; $('#go').dataset.next = 1;
    $('.score').outerHTML = scoreLine();
  };
}

function capitalChoice() {
  const c = pick(has('capital_ru'));
  choiceQuiz({question: `Столица: ${c.flag} ${c.name_ru}?`, correct: c.capital_ru,
    wrong: DB.filter(x => x.capital_ru !== c.capital_ru).map(x => x.capital_ru), again: capitalChoice});
}
function flagChoice() {
  const c = pick(DB);
  choiceQuiz({question: 'Какой стране принадлежит этот флаг?', big: c.flag, correct: c.name_ru,
    wrong: DB.filter(x => x.id !== c.id && x.region === c.region).map(x => x.name_ru), again: flagChoice});
}

// Ввод с клавиатуры
const ALT = {'Шри-Джаяварденепура-Котте': ['Коломбо', 'Шри-Джаяварденепура'], 'Сукре': ['Ла-Пас'], 'Эр-Рияд': ['Рияд'], 'Эль-Кувейт': ['Кувейт'], 'Нейпьидо': ['Нейпидо', 'Нейпьидо'], 'Нью-Дели': ['Дели'], 'Абу-Даби': ['Абудаби'], 'Киев': ['Киiв']};
function capitalType() {
  const c = pick(has('capital_ru'));
  app.innerHTML = `<div class="card"><div class="flag">${c.flag}</div><p class="q">Столица: ${c.name_ru}?</p>
    <input type="text" id="ans" autocomplete="off" autofocus><p class="msg" id="msg"></p>
    <button class="primary" id="go">Проверить</button>${scoreLine()}</div>`;
  const go = () => {
    if ($('#go').dataset.next) return capitalType();
    const v = norm($('#ans').value); if (!v) return;
    const good = [c.capital_ru, ...(ALT[c.capital_ru] || [])].map(norm);
    const ok = good.includes(v); done(ok);
    $('#msg').innerHTML = ok ? '<span class="ok-t">Верно!</span>' : `<span class="bad-t">Неверно.</span> Правильно: ${c.capital_ru}`;
    $('#ans').disabled = true; $('#go').textContent = 'Дальше'; $('#go').dataset.next = 1; $('#go').focus();
    $('.score').outerHTML = scoreLine();
  };
  $('#go').onclick = go;
  $('#ans').onkeydown = e => { if (e.key === 'Enter') go(); };
}

// Сравнение двух стран
const METRICS = [
  {k: 'population', t: 'населением', f: fmt},
  {k: 'gdp_per_capita_usd', t: 'ВВП на душу населения', f: v => '$' + fmt(v)},
  {k: 'hdi', t: 'ИЧР', f: v => v.toFixed(3)},
  {k: 'area_km2', t: 'площадью', f: v => fmt(v) + ' км²'}
];
function compare() {
  const m = pick(METRICS), pool = has(m.k);
  let a = pick(pool), b = pick(pool);
  while (a.id === b.id || a[m.k] === b[m.k]) b = pick(pool);
  app.innerHTML = `<div class="card"><p class="q">Какая страна больше по показателю: ${m.t}?</p>
    <div class="cmp"><button data-i="0"><span class="flag">${a.flag}</span><br>${a.name_ru}</button>
    <button data-i="1"><span class="flag">${b.flag}</span><br>${b.name_ru}</button></div>
    <p class="msg" id="msg"></p><button class="primary" id="go" hidden>Дальше</button>${scoreLine()}</div>`;
  document.querySelectorAll('.cmp button').forEach(btn => btn.onclick = () => {
    const win = a[m.k] > b[m.k] ? 0 : 1, ok = +btn.dataset.i === win; done(ok);
    document.querySelectorAll('.cmp button').forEach(x => x.disabled = true);
    $('#msg').innerHTML = `${ok ? '<span class="ok-t">Верно!</span>' : '<span class="bad-t">Неверно.</span>'} ${a.name_ru}: ${m.f(a[m.k])}, ${b.name_ru}: ${m.f(b[m.k])}`;
    $('#go').hidden = false; $('#go').onclick = compare; $('#go').focus();
    $('.score').outerHTML = scoreLine();
  });
}

function soon() {
  app.innerHTML = `<div class="card"><p class="q">В планах</p><p class="soon">Карточки для изучения, тест с чекбоксами, ранжирование, «выше/ниже», угадай страну по подсказкам, спринт на 60 секунд, статистика ошибок.</p></div>`;
}

fetch('data/countries.json').then(r => r.json()).then(j => {
  DB = j.countries; start('capitalChoice');
}).catch(() => app.innerHTML = '<p>Не удалось загрузить data/countries.json. Откройте сайт через GitHub Pages или локальный сервер (python -m http.server).</p>');
