function renderResult(result, n) {
  const limit = Math.min(result.sortedCities.length, 50);
  const summaryEl = document.getElementById("tableSummary");
  if (summaryEl) {
    summaryEl.textContent = `Menampilkan ${limit} dari ${result.sortedCities.length} data (n = ${n})`;
  }

  const tbody = document.getElementById("resultBody");
  if (!tbody) return;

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
