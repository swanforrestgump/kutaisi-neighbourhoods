(function () {
  window.showToast = function (msg, type = "info") {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.className = `toast ${type} show`;
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 3000);
  };

  function switchView(name) {
    document
      .querySelectorAll(".view")
      .forEach((view) => view.classList.remove("active"));
    document
      .querySelectorAll(".nav-btn")
      .forEach((button) => button.classList.remove("active"));
    document.getElementById(`view-${name}`).classList.add("active");
    document.querySelector(`[data-view="${name}"]`).classList.add("active");
    if (name === "search") renderSearchGrid();
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document
    .getElementById("overlay")
    .addEventListener("click", () => Panel.close());

  MapModule.init((neighborhood) => Panel.open(neighborhood, onDataRefresh));

  async function loadGlobalStats() {
    try {
      const result = await apiGetAllStats();
      if (result.success) {
        document.getElementById("hdr-total").textContent = result.totalReviews;
        MapModule.updateRatings(result.data);
      }
    } catch (e) {}
  }

  function onDataRefresh() {
    loadGlobalStats();
  }

  async function renderSearchGrid() {
    const grid = document.getElementById("search-grid");
    let statsMap = {};
    try {
      const r = await apiGetAllStats();
      if (r.success)
        r.data.forEach((s) => {
          statsMap[s.id] = s;
        });
    } catch (e) {}

    grid.innerHTML = NEIGHBORHOODS.map((n, idx) => {
      const s = statsMap[n.id];
      const rated = hasRated(n.id);
      const ratingHTML = s
        ? `<div class="card-rating" style="color:${ratingColor(s.overall)}">
             ★ ${formatRating(s.overall)}
             <span style="color:var(--text3);font-size:12px;font-family:var(--mono)">
               &nbsp;(${s.count})
             </span>
           </div>`
        : `<div class="card-meta" style="margin-top:8px">შეფასება არ არის</div>`;

      return `
        <button class="search-card fade-up"
                style="--card-color:${n.color};animation-delay:${idx * 0.04}s"
                data-id="${n.id}">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <div class="card-dot" style="background:${n.color};box-shadow:0 0 6px ${n.color}88"></div>
            ${rated ? '<span style="font-size:11px;color:var(--text3)">🔒 შეფასებული</span>' : ""}
          </div>
          <div class="card-name">${n.name}</div>
          ${ratingHTML}
        </button>`;
    }).join("");

    grid.querySelectorAll(".search-card").forEach((card) => {
      card.addEventListener("click", () => {
        const n = getNeighborhood(card.dataset.id);
        if (n) Panel.open(n, onDataRefresh);
      });
    });
  }

  loadGlobalStats();
})();
