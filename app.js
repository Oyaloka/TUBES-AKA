const CSV_PATH = "./data/worldcities.csv";

let allCities = [];
let sampleData = [];

const algoSelect = document.getElementById("algoSelect");
const sizeSelect = document.getElementById("sizeSelect");
const scenarioSelect = document.getElementById("scenarioSelect");
const runBtn = document.getElementById("runBtn");
const shuffleBtn = document.getElementById("shuffleBtn");

const activeAlgoLabel = document.getElementById("activeAlgoLabel");
const timeResult = document.getElementById("timeResult");
const compResult = document.getElementById("compResult");
const countResult = document.getElementById("countResult");
const tableInfo = document.getElementById("tableInfo");
const tableBody = document.getElementById("tableBody");

function getStrategy() {
  if (algoSelect.value === "merge") {
    return typeof MergeSort === "function" ? new MergeSort() : new MergeSortStrategy();
  }
  return typeof InsertionSort === "function" ? new InsertionSort() : new InsertionSortStrategy();
}

function executeStrategy(strategy, data) {
  return typeof strategy.sorting === "function" ? strategy.sorting(data) : strategy.sort(data);
}

function parseCsvLine(line) {
  const cols = [];
  let val = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { cols.push(val.trim()); val = ""; }
    else val += ch;
  }
  cols.push(val.trim());
  return cols;
}

async function loadDataset() {
  try {
    const res = await fetch(CSV_PATH);
    if (!res.ok) throw new Error("Gagal ambil CSV");
    const lines = (await res.text()).split(/\r?\n/).filter((l) => l.trim() !== "");
    const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());

    const iName = headers.findIndex((h) => h === "city" || h === "city_ascii" || h === "name");
    const iCountry = headers.findIndex((h) => h === "country");
    const iPop = headers.findIndex((h) => h === "population");
    const iLat = headers.findIndex((h) => h === "lat");
    const iLng = headers.findIndex((h) => h === "lng");

    allCities = lines.slice(1).map((line) => {
      const c = parseCsvLine(line);
      const pop = parseFloat(c[iPop]);
      return Number.isNaN(pop) || pop <= 0 ? null : {
        name: c[iName] || "-",
        country: c[iCountry] || "-",
        population: Math.round(pop),
        lat: parseFloat(c[iLat]) || 0,
        lng: parseFloat(c[iLng]) || 0,
      };
    }).filter(Boolean);

    createSample();
    runAndRender();
  } catch (err) {
    tableInfo.textContent = "Gagal memuat CSV";
    tableBody.innerHTML = `<tr><td colspan="6" class="empty-cell">Cek file di ${CSV_PATH} lewat Live Server.</td></tr>`;
  }
}

function createSample() {
  const n = parseInt(sizeSelect.value, 10);
  const scenario = scenarioSelect.value;
  const pool = allCities.slice();

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  let picked = pool.slice(0, Math.min(n, pool.length));
  if (scenario === "best") {
    picked = executeStrategy(new InsertionSort(), picked).sortedCities;
  } else if (scenario === "worst") {
    picked = executeStrategy(new InsertionSort(), picked).sortedCities.reverse();
  }
  sampleData = picked;
}

function runAndRender() {
  if (!sampleData.length) return;
  const strategy = getStrategy();
  const res = executeStrategy(strategy, sampleData);

  activeAlgoLabel.textContent = typeof strategy.getName === "function" ? strategy.getName() : algoSelect.value;
  timeResult.textContent = `${res.executionTimeMs.toFixed(4)} ms`;
  compResult.textContent = res.comparisons.toLocaleString("id-ID");
  countResult.textContent = `${res.sortedCities.length} kota`;

  const showCount = Math.min(50, res.sortedCities.length);
  tableInfo.textContent = `Menampilkan ${showCount} dari ${res.sortedCities.length} data`;

  tableBody.innerHTML = res.sortedCities.slice(0, showCount).map((city, idx) => `
    <tr>
      <td class="num-col">${idx + 1}</td>
      <td class="bold-col">${city.name}</td>
      <td>${city.country}</td>
      <td class="right-col pop-col">${city.population.toLocaleString("en-US")}</td>
      <td class="right-col muted-col">${city.lat.toFixed(4)}</td>
      <td class="right-col muted-col">${city.lng.toFixed(4)}</td>
    </tr>
  `).join("");
}

runBtn.addEventListener("click", runAndRender);
shuffleBtn.addEventListener("click", () => { createSample(); runAndRender(); });
sizeSelect.addEventListener("change", () => { createSample(); runAndRender(); });
scenarioSelect.addEventListener("change", () => { createSample(); runAndRender(); });
algoSelect.addEventListener("change", runAndRender);

loadDataset();
