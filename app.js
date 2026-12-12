let allCities = [];

const sorter = new CitySorter(new InsertionSortStrategy());

function parseCsvLine(line) {
  const result = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

async function loadWorldCities() {
  const statusEl = document.getElementById("statusMsg");
  const datasetInfoEl = document.getElementById("datasetInfo");

  const candidatePaths = ["Data/worldcities.csv", "data/worldcities.csv", "worldcities.csv"];
  let csvText = null;

  for (const path of candidatePaths) {
    try {
      const resp = await fetch(path);
      if (resp.ok) {
        csvText = await resp.text();
        break;
      }
    } catch (_err) {
    }
  }

  if (!csvText) {
    datasetInfoEl.textContent = "Dataset belum termuat";
    statusEl.textContent = "Pastikan file worldcities.csv ada di folder Data/ dan jalankan lewat web server (bukan file://).";
    return;
  }

  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return;

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().replace(/^"|"$/g, ""));
  const idxCity = headers.includes("city_ascii") ? headers.indexOf("city_ascii") : headers.indexOf("city");
  const idxCountry = headers.indexOf("country");
  const idxPop = headers.indexOf("population");
  const idxLat = headers.indexOf("lat");
  const idxLng = headers.indexOf("lng");

  const parsed = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (idxCity < 0 || idxPop < 0 || idxPop >= cols.length) continue;

    const rawPop = cols[idxPop].trim().replace(/^"|"$/g, "");
    if (!rawPop) continue;

    const pop = Number(rawPop);
    if (!Number.isFinite(pop) || pop <= 0) continue;

    parsed.push({
      name: (cols[idxCity] || "").trim().replace(/^"|"$/g, ""),
      country: idxCountry >= 0 && cols[idxCountry] ? cols[idxCountry].trim().replace(/^"|"$/g, "") : "-",
      population: Math.round(pop),
      lat: idxLat >= 0 && cols[idxLat] ? Number(cols[idxLat].trim().replace(/^"|"$/g, "")) : 0,
      lng: idxLng >= 0 && cols[idxLng] ? Number(cols[idxLng].trim().replace(/^"|"$/g, "")) : 0,
    });
  }

  allCities = parsed;
  datasetInfoEl.textContent = `${allCities.length.toLocaleString("en-US")} Kota Termuat`;
  statusEl.textContent = "Siap mengurutkan data kota berdasarkan jumlah penduduk.";
  runSort();
}

function buildScenarioSample(source, n, scenario) {
  const safeN = Math.min(Math.max(1, n), source.length);
  const sample = [];

  for (let i = 0; i < safeN; i++) {
    const idx = (i * 9973 + 17) % source.length;
    sample.push({ ...source[idx] });
  }

  sample.sort((a, b) => b.population - a.population);

  if (scenario === "best") {
    for (let i = 0; i + 1 < sample.length; i += 10) {
      const tmp = sample[i];
      sample[i] = sample[i + 1];
      sample[i + 1] = tmp;
    }
  } else if (scenario === "worst") {
    sample.reverse();
  } else {
    // Average case: acak deterministik
    for (let i = sample.length - 1; i > 0; i--) {
      const j = (i * 1103515245 + 12345) % (i + 1);
      const tmp = sample[i];
      sample[i] = sample[j];
      sample[j] = tmp;
    }
  }

  return sample;
}

function getScenarioMeta(scenario) {
  if (scenario === "best") {
    return { label: "Hampir Terurut (Best Case)", badgeClass: "badge-best" };
  }
  if (scenario === "worst") {
    return { label: "Terurut Terbalik (Worst Case)", badgeClass: "badge-worst" };
  }
  return { label: "Acak (Average Case)", badgeClass: "badge-avg" };
}

function renderResult(result, n, scenario) {
  const meta = getScenarioMeta(scenario);

  document.getElementById("statAlgo").textContent = result.strategyName;
  document.getElementById("statN").textContent = `n = ${n}`;

  const scenBadge = document.getElementById("statScenario");
  scenBadge.textContent = meta.label;
  scenBadge.className = `badge ${meta.badgeClass}`;

  document.getElementById("statTime").textContent = `${result.executionTimeMs.toFixed(4)} ms`;
  document.getElementById("statTimeUs").textContent = `${(result.executionTimeMs * 1000).toFixed(1)} µs (sorting saja)`;
  document.getElementById("statComparisons").textContent = result.comparisons.toLocaleString("en-US");

  const limit = Math.min(result.sortedCities.length, 50);
  document.getElementById("tableSummary").textContent = `Menampilkan ${limit} dari ${result.sortedCities.length} data`;

  const tbody = document.getElementById("resultBody");
  if (limit === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-row">Data kosong.</td></tr>`;
    return;
  }

  const rowsHtml = [];
  for (let i = 0; i < limit; i++) {
    const city = result.sortedCities[i];
    const rankClass = i < 3 ? "rank-top" : "rank-std";
    rowsHtml.push(`
      <tr>
        <td class="num"><span class="rank ${rankClass}">${i + 1}</span></td>
        <td class="city-name">${escapeHtml(city.name)}</td>
        <td>${escapeHtml(city.country)}</td>
        <td class="num pop-val">${city.population.toLocaleString("en-US")}</td>
        <td class="num coord">${city.lat}</td>
        <td class="num coord">${city.lng}</td>
      </tr>
    `);
  }
  tbody.innerHTML = rowsHtml.join("");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function runSort() {
  if (allCities.length === 0) return;

  const algo = document.getElementById("algoSelect").value;
  const n = Math.max(1, parseInt(document.getElementById("sizeInput").value, 10) || 100);
  const scenario = document.getElementById("scenarioSelect").value;

  const strategy = algo === "merge" ? new MergeSortStrategy() : new InsertionSortStrategy();
  sorter.setStrategy(strategy);

  const sampleData = buildScenarioSample(allCities, n, scenario);
  const result = sorter.executeSort(sampleData);
  renderResult(result, Math.min(n, allCities.length), scenario);
}

document.getElementById("sortForm").addEventListener("submit", (e) => {
  e.preventDefault();
  runSort();
});

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetN = btn.getAttribute("data-n");
    document.getElementById("sizeInput").value = targetN;
    runSort();
  });
});

loadWorldCities();
