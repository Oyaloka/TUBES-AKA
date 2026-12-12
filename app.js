let allCities = [];

const strategies = {
  insertion: new InsertionSortStrategy(),
  merge: new MergeSortStrategy(),
};

const sorter = new CitySorter(strategies.insertion);

document.addEventListener("DOMContentLoaded", async () => {
  setupEventListeners();
  await loadDataset();
});

function setupEventListeners() {
  const form = document.getElementById("sortForm");
  const sizeInput = document.getElementById("sizeInput");
  const presetButtons = document.querySelectorAll(".preset-btn");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    runProcess();
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      presetButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      sizeInput.value = btn.dataset.n;
      runProcess();
    });
  });

  sizeInput.addEventListener("input", () => {
    const val = sizeInput.value;
    presetButtons.forEach((b) => {
      b.classList.toggle("active", b.dataset.n === val);
    });
  });
}

async function loadDataset() {
  const badge = document.getElementById("datasetInfo");
  try {
    const response = await fetch("Data/worldcities.csv");
    if (!response.ok) {
      throw new Error(`Gagal memuat CSV (HTTP ${response.status})`);
    }
    const text = await response.text();
    allCities = parseWorldCitiesCsv(text);

    badge.innerHTML = `<span class="dot"></span><span>${allCities.length.toLocaleString("en-US")} Kota Termuat</span>`;
    setStatus("Dataset berhasil dimuat. Silakan pilih parameter lalu klik Jalankan.");
    runProcess();
  } catch (err) {
    badge.innerHTML = `<span>Dataset gagal dimuat</span>`;
    setStatus(`Error: ${err.message}. Pastikan dibuka lewat Live Server.`, true);
  }
}

function parseWorldCitiesCsv(csvText) {
  const lines = csvText.split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idxCity = headers.indexOf("city");
  const idxCountry = headers.indexOf("country");
  const idxLat = headers.indexOf("lat");
  const idxLng = headers.indexOf("lng");
  const idxPop = headers.indexOf("population");

  const result = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const cols = splitCsvLine(line);
    const popRaw = cols[idxPop] ? cols[idxPop].trim() : "";
    const population = Number(popRaw);

    if (!popRaw || Number.isNaN(population) || population <= 0) continue;

    result.push({
      name: (cols[idxCity] || "-").trim(),
      country: (cols[idxCountry] || "-").trim(),
      lat: (cols[idxLat] || "-").trim(),
      lng: (cols[idxLng] || "-").trim(),
      population: Math.round(population),
    });
  }
  return result;
}

function splitCsvLine(line) {
  const cols = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cols.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cols.push(current);
  return cols;
}

function sampleCities(n) {
  const sampled = [];
  const total = allCities.length;
  for (let i = 0; i < n; i++) {
    const randIndex = Math.floor(Math.random() * total);
    sampled.push({ ...allCities[randIndex] });
  }
  return sampled;
}

function runProcess() {
  if (allCities.length === 0) return;

  const algoKey = document.getElementById("algoSelect").value;
  const n = Math.max(1, Math.min(50000, parseInt(document.getElementById("sizeInput").value, 10) || 100));

  const strategy = strategies[algoKey] || strategies.insertion;
  sorter.setStrategy(strategy);

  const sample = sampleCities(n);
  const outputCities = sorter.executeSort(sample);

  renderTable(outputCities, n);
  setStatus(`Menampilkan sampel ${n} data menggunakan strategi ${strategy.getName()} (logika sorting belum diisi).`);
}

function renderTable(cities, n) {
  const limit = Math.min(cities.length, 50);
  const summaryEl = document.getElementById("tableSummary");
  summaryEl.textContent = `Menampilkan ${limit} dari ${n} data`;

  const tbody = document.getElementById("resultBody");
  if (limit === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-row">Data kosong.</td></tr>`;
    return;
  }

  const rows = [];
  for (let i = 0; i < limit; i++) {
    const city = cities[i];
    let rankClass = "rank-std";
    if (i === 0) rankClass = "rank-1";
    else if (i === 1) rankClass = "rank-2";
    else if (i === 2) rankClass = "rank-3";

    rows.push(`
      <tr>
        <td class="num"><span class="rank ${rankClass}">${i + 1}</span></td>
        <td class="city-name">${escapeHtml(city.name)}</td>
        <td>${escapeHtml(city.country)}</td>
        <td class="num pop-val">${city.population.toLocaleString("en-US")}</td>
        <td class="num coord">${escapeHtml(city.lat)}</td>
        <td class="num coord">${escapeHtml(city.lng)}</td>
      </tr>
    `);
  }
  tbody.innerHTML = rows.join("");
}

function setStatus(message, isError = false) {
  const el = document.getElementById("statusMsg");
  el.textContent = message;
  el.classList.toggle("error", isError);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
