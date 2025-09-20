// ==== AgriConnect Script (portfolio-ready) ====
// - LocalStorage persistence for resource entries
// - Chart.js for Profit vs Cost
// - Mock weather API with setTimeout
// - Sidebar / dark mode / navigation behavior
// =================================================

/* ---------- Utilities ---------- */
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const currency = v => `ZAR ${Number(v || 0).toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}`;

/* ---------- Initial UI elements ---------- */
const sidebar = $('#sidebar');
const collapseBtn = $('#collapseBtn');
const darkToggle = $('#darkToggle');
const navItems = $$('.nav-item');
const pageTitle = $('#pageTitle');
const refreshBtn = $('#refreshBtn');

const weatherArea = $('#weatherArea');
const summaryArea = $('#summaryArea');

const totalCostEl = $('#totalCost');
const totalProfitEl = $('#totalProfit');
const netEl = $('#net');

const seedForm = $('#seedForm');
const seedResults = $('#seedResults');
const seedRationale = $('#seedRationale');

const resourceForm = $('#resourceForm');
const itemInput = $('#item');
const costInput = $('#cost');
const revenueInput = $('#revenue');
const entriesList = $('#entriesList');

const totCost = $('#totCost');
const totRev = $('#totRev');
const totNet = $('#totNet');

const chartCanvas = $('#trackerChart').getContext('2d');

/* ---------- App state & persistence ---------- */
const STORAGE_KEY = 'agriconnect_entries_v1';
let entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

/* ---------- Sidebar & Navigation ---------- */
let sidebarExpanded = false;
collapseBtn.addEventListener('click', () => {
  sidebarExpanded = !sidebarExpanded;
  sidebar.classList.toggle('expanded', sidebarExpanded);
});

navItems.forEach(btn => btn.addEventListener('click', () => {
  navItems.forEach(n => n.classList.remove('active'));
  btn.classList.add('active');
  const target = btn.dataset.target;
  showPanel(target);
}));

function showPanel(name){
  pageTitle.textContent = name.charAt(0).toUpperCase() + name.slice(1);
  $$('.panel').forEach(p => p.classList.remove('active-panel'));
  $(`#${name}`).classList.add('active-panel');
}

/* ---------- Dark Mode ---------- */
const storageThemeKey = 'agriconnect_theme';
const currentTheme = localStorage.getItem(storageThemeKey) || 'light';
if(currentTheme === 'dark') document.body.classList.add('dark');

darkToggle.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem(storageThemeKey, isDark ? 'dark' : 'light');
  darkToggle.textContent = isDark ? '☀️ Light' : '🌙 Dark';
});

/* ---------- Mock Weather "API" ---------- */
const mockWeather = () => {
  // returns an array of 5 mock days
  const days = ['Mon','Tue','Wed','Thu','Fri'];
  const conditions = [
    {cond:'Sunny', icon:'☀️', cls:'weather-sunny'},
    {cond:'Partly Cloudy', icon:'⛅', cls:'weather-cloudy'},
    {cond:'Cloudy', icon:'☁️', cls:'weather-cloudy'},
    {cond:'Rainy', icon:'🌧️', cls:'weather-rainy'},
    {cond:'Storm', icon:'⛈️', cls:'weather-rainy'}
  ];
  return days.map((d,i) => {
    const c = conditions[Math.floor(Math.random()*conditions.length)];
    const min = Math.floor(14 + Math.random()*8);
    const max = Math.floor(min + 6 + Math.random()*6);
    return {day:d, condition:c.cond, icon:c.icon, cls:c.cls, min, max};
  });
};

function renderWeather(data){
  weatherArea.innerHTML = '';
  data.forEach(w => {
    const div = document.createElement('div');
    div.className = `weather-card ${w.cls}`;
    div.innerHTML = `
      <div style="display:flex;align-items:center;gap:.6rem">
        <div class="weather-icon">${w.icon}</div>
        <div>
          <strong>${w.day}</strong><div class="muted small">${w.condition}</div>
        </div>
      </div>
      <div style="margin-top:.6rem">
        <div><small class="muted">Min</small> <strong>${w.min}°C</strong></div>
        <div><small class="muted">Max</small> <strong>${w.max}°C</strong></div>
      </div>
    `;
    weatherArea.appendChild(div);
  });

  // summary
  const avgMax = Math.round(data.reduce((s,x) => s + x.max,0)/data.length);
  const rainy = data.filter(d => /Rain|Storm/i.test(d.condition)).length;
  summaryArea.innerHTML = `
    <p><strong>Avg high:</strong> ${avgMax}°C</p>
    <p><strong>Rainy days this week:</strong> ${rainy}</p>
    <p class="muted small">Data simulated for demo/portfolio purposes.</p>
  `;
}

/* Simulate network delay for weather */
function loadWeather(){
  weatherArea.innerHTML = '<div class="loader">Loading weather…</div>';
  summaryArea.innerHTML = '<div class="loader">Analyzing snapshot…</div>';
  setTimeout(() => {
    const data = mockWeather();
    renderWeather(data);
  }, 700 + Math.random()*700);
}

/* ---------- Seed Recommendation Logic ---------- */
const seedDB = {
  summer: {
    sandy: [{crop:'Millet', notes:'Drought tolerant'}, {crop:'Groundnuts', notes:'Good in light soils'}],
    clay: [{crop:'Maize', notes:'Requires moisture management'}, {crop:'Sorghum', notes:'Resilient'}],
    loam: [{crop:'Tomato', notes:'Good yields with irrigation'}, {crop:'Beans', notes:'Nitrogen fixer'}]
  },
  winter: {
    sandy: [{crop:'Carrot', notes:'Root crop, needs loose soil'}, {crop:'Onion', notes:'Low water demand'}],
    clay: [{crop:'Wheat', notes:'Best with drainage improvements'}, {crop:'Barley', notes:'Short season'}],
    loam: [{crop:'Spinach', notes:'Fast growth'}, {crop:'Cabbage', notes:'High market demand'}]
  },
  rainy: {
    sandy: [{crop:'Sweet Potato', notes:'Tolerates poor fertility'}, {crop:'Peanut', notes:'Fixes nitrogen'}],
    clay: [{crop:'Rice', notes:'Puddled fields required'}, {crop:'Sugarcane', notes:'Long-term crop'}],
    loam: [{crop:'Maize', notes:'High yields'}, {crop:'Soybean', notes:'Marketable crop'}]
  }
};

seedForm.addEventListener('submit', e => {
  e.preventDefault();
  const season = $('#season').value;
  const soil = $('#soil').value;
  const size = parseFloat($('#fieldSize').value) || 0.5;

  seedResults.innerHTML = '<div class="loader">Finding suitable seeds…</div>';
  seedRationale.textContent = '';

  // mock API feel
  setTimeout(() => {
    const options = (seedDB[season] && seedDB[season][soil]) || [];
    if(!options.length){
      seedResults.innerHTML = `<p class="muted">No recommendations available for the chosen combination.</p>`;
      return;
    }

    // Score & estimate area suggestion
    const html = options.map(opt => {
      // Simple area/seed suggestion: scale seed quantities to area
      const seedPerHa = Math.round((Math.random()*4 + 1) * 10); // demo number
      const suggested = Math.max(1, Math.round(seedPerHa * size));
      return `<div class="entry"><div><strong>${opt.crop}</strong><div class="muted small">${opt.notes}</div></div><div class="meta small">Seed qty: ~${suggested} units</div></div>`;
    }).join('');
    seedResults.innerHTML = html;

    seedRationale.textContent = `Based on ${season} season & ${soil} soil. Click 'Tracker' to estimate costs & profits for chosen crops.`;
  }, 500 + Math.random()*600);
});

/* ---------- Resource Tracker (persistence + UI) ---------- */
function saveEntries(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function addEntry(item, cost, revenue){
  const e = {id:Date.now(), item, cost: Number(cost), revenue: Number(revenue)};
  entries.unshift(e);
  saveEntries();
  renderEntries();
  updateTotals();
}

function removeEntry(id){
  entries = entries.filter(en => en.id !== id);
  saveEntries();
  renderEntries();
  updateTotals();
}

function renderEntries(){
  entriesList.innerHTML = '';
  if(entries.length === 0){
    entriesList.innerHTML = '<div class="muted small">No entries yet. Add resources to track costs & revenue.</div>';
    updateChart();
    return;
  }
  entries.forEach(en => {
    const div = document.createElement('div');
    div.className = 'entry';
    div.innerHTML = `<div><strong>${en.item}</strong><div class="muted small">Cost ${currency(en.cost)} • Revenue ${currency(en.revenue)}</div></div>
      <div style="display:flex;align-items:center;gap:.6rem">
        <div class="muted small">${currency(en.revenue - en.cost)}</div>
        <button class="small del" data-id="${en.id}" style="background:transparent;border:0;color:var(--muted);cursor:pointer">✖</button>
      </div>`;
    entriesList.appendChild(div);
  });

  $$('.del').forEach(b => b.addEventListener('click', e => {
    const id = Number(e.target.dataset.id);
    removeEntry(id);
  }));

  updateChart();
}

function updateTotals(){
  const totalCost = entries.reduce((s,e) => s + e.cost, 0);
  const totalRev = entries.reduce((s,e) => s + e.revenue, 0);
  const net = totalRev - totalCost;

  totCost.textContent = currency(totalCost);
  totRev.textContent = currency(totalRev);
  totNet.textContent = currency(net);

  // Dashboard snapshot too
  totalCostEl.textContent = currency(totalCost);
  totalProfitEl.textContent = currency(totalRev);
  netEl.textContent = currency(net);
}

/* ---------- Chart.js setup ---------- */
let chartInstance = null;
function initChart(){
  const labels = entries.map(e => new Date(e.id).toLocaleTimeString());
  const costs = entries.map(e => e.cost);
  const revs = entries.map(e => e.revenue);

  if(chartInstance) chartInstance.destroy();

  chartInstance = new Chart(chartCanvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Cost', data: costs, stack: 'Stack 0' },
        { label: 'Revenue', data: revs, stack: 'Stack 0' }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'top' } },
      scales: {
        x: { stacked: true },
        y: { stacked: false, beginAtZero: true }
      }
    }
  });
}

function updateChart(){
  if(!chartInstance){
    initChart();
    return;
  }
  chartInstance.data.labels = entries.map(e => new Date(e.id).toLocaleTimeString());
  chartInstance.data.datasets[0].data = entries.map(e => e.cost);
  chartInstance.data.datasets[1].data = entries.map(e => e.revenue);
  chartInstance.update();
}

/* ---------- Resource form handling ---------- */
resourceForm.addEventListener('submit', e => {
  e.preventDefault();
  const item = itemInput.value.trim();
  const cost = parseFloat(costInput.value || 0);
  const rev = parseFloat(revenueInput.value || 0);
  if(!item || isNaN(cost) || isNaN(rev)) return alert('Please fill all fields correctly.');
  addEntry(item, cost, rev);
  resourceForm.reset();
});

/* ---------- Refresh / first load ---------- */
refreshBtn.addEventListener('click', () => {
  loadWeather();
  // small animation: flash summary
  summaryArea.classList.add('loading');
  setTimeout(()=> summaryArea.classList.remove('loading'), 800);
});

/* ---------- Initial boot ---------- */
(function boot(){
  // initial nav state
  showPanel('dashboard');

  // set dark toggle text
  darkToggle.textContent = document.body.classList.contains('dark') ? '☀️ Light' : '🌙 Dark';

  // load saved entries
  renderEntries();
  updateTotals();
  initChart();

  // load weather initially
  loadWeather();
})();

/* ---------- keyboard shortcut: R to refresh (helpful demo) ---------- */
window.addEventListener('keydown', (e) => {
  if(e.key.toLowerCase() === 'r' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    loadWeather();
  }
});

