const Panel = (() => {
  let currentNeighborhood = null;
  let onRefreshCb = null;
  let formScores = {};

  const panelElement = () => document.getElementById("side-panel");
  const overlayElement = () => document.getElementById("overlay");
  const contentElement = () => document.getElementById("panel-content");
  const mainElement = () => document.querySelector(".main");

  function open(neighborhood, onRefresh) {
    currentNeighborhood = neighborhood;
    onRefreshCb = onRefresh;
    formScores = {};

    render();
    panelElement().classList.add("open");
    overlayElement().classList.add("active");
    mainElement().classList.add("panel-open");
  }

  function close() {
    panelElement().classList.remove("open");
    overlayElement().classList.remove("active");
    mainElement().classList.remove("panel-open");
    MapModule.clearActive();
    currentNeighborhood = null;
  }

  function render() {
    const n = currentNeighborhood;
    const alreadyRated = hasRated(n.id);

    contentElement().innerHTML = `
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-dot" style="background:${n.color};box-shadow:0 0 8px ${n.color}88"></div>
          <h2 class="panel-title">${n.name}</h2>
        </div>
        <button class="panel-close" id="panel-close-btn">✕</button>
      </div>

      <div class="panel-tabs">
        <button class="panel-tab ${alreadyRated ? "" : "active"}" data-tab="form">✏️ შეფასება</button>
        <button class="panel-tab ${alreadyRated ? "active" : ""}" data-tab="stats">📊 სტატისტიკა</button>
      </div>

      <div class="tab-content ${alreadyRated ? "" : "active"}" id="tab-form">
        ${renderForm(n, alreadyRated)}
      </div>
      <div class="tab-content ${alreadyRated ? "active" : ""}" id="tab-stats">
        <div id="stats-container">
          <div class="no-reviews"><div class="no-icon">⏳</div>იტვირთება...</div>
        </div>
      </div>
    `;

    document.getElementById("panel-close-btn").addEventListener("click", close);

    contentElement()
      .querySelectorAll(".panel-tab")
      .forEach((btn) => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
      });

    if (alreadyRated) {
      const seeStatsBtn = document.getElementById("see-stats-btn");
      if (seeStatsBtn)
        seeStatsBtn.addEventListener("click", () => switchTab("stats"));
      loadStats(n);
    } else {
      attachFormEvents(n);
    }
  }

  function switchTab(name) {
    contentElement()
      .querySelectorAll(".panel-tab")
      .forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    contentElement()
      .querySelectorAll(".tab-content")
      .forEach((t, i) =>
        t.classList.toggle("active", ["form", "stats"][i] === name),
      );
    if (name === "stats") loadStats(currentNeighborhood);
  }

  function renderForm(n, alreadyRated) {
    if (alreadyRated) {
      return `
        <div class="already-rated fade-up">
          <div class="already-rated-icon">🔒</div>
          <h3 class="already-rated-title">უკვე შეაფასეთ</h3>
          <p class="already-rated-sub">
            <strong>${n.name}</strong>-ს შეფასება უკვე გაქვთ დატოვებული.
            შეფასება მხოლოდ ერთხელ შეიძლება.
          </p>
          <button class="btn btn-primary" id="see-stats-btn" style="margin-top:20px;width:100%">
            📊 შეფასებების ნახვა
          </button>
        </div>`;
    }

    const criteriaHTML = CRITERIA.map(
      (c) => `
      <div class="criteria-row">
        <span class="criteria-label">${c.icon} ${c.label}</span>
        <div class="stars" data-criterion="${c.id}">
          ${[1, 2, 3, 4, 5].map((i) => `<span class="star" data-val="${i}">★</span>`).join("")}
        </div>
      </div>`,
    ).join("");

    return `
      <div class="criteria-list">${criteriaHTML}</div>
      <div class="form-group">
        <label class="form-label">სახელი (არასავალდებულო)</label>
        <input class="form-input" id="f-author" type="text" placeholder="ანონიმური" maxlength="50"/>
      </div>
      <div class="form-group">
        <label class="form-label">კომენტარი</label>
        <textarea class="form-textarea" id="f-comment" placeholder="გაგვიზიარეთ გამოცდილება..." maxlength="500"></textarea>
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" id="f-submit" disabled>შეფასების გაგზავნა</button>
        <button class="btn btn-ghost"   id="f-cancel">გაუქმება</button>
      </div>`;
  }

  function attachFormEvents(n) {
    const submitBtn = document.getElementById("f-submit");

    document.querySelectorAll(".stars").forEach((group) => {
      const criterion = group.dataset.criterion;
      const stars = group.querySelectorAll(".star");

      stars.forEach((star) => {
        const val = parseInt(star.dataset.val);

        star.addEventListener("mouseenter", () =>
          stars.forEach((s) =>
            s.classList.toggle("hover", parseInt(s.dataset.val) <= val),
          ),
        );
        star.addEventListener("mouseleave", () => {
          const cur = formScores[criterion] || 0;
          stars.forEach((s) => {
            s.classList.remove("hover");
            s.classList.toggle("lit", parseInt(s.dataset.val) <= cur);
          });
        });
        star.addEventListener("click", () => {
          formScores[criterion] = val;
          stars.forEach((s) => {
            s.classList.remove("hover");
            s.classList.toggle("lit", parseInt(s.dataset.val) <= val);
          });
          submitBtn.disabled = !CRITERIA.every((c) => formScores[c.id] >= 1);
        });
      });
    });

    document.getElementById("f-cancel").addEventListener("click", close);
    document
      .getElementById("f-submit")
      .addEventListener("click", () => submitForm(n, submitBtn));
  }

  async function submitForm(n, submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "იგზავნება...";

    try {
      const result = await apiPostReview({
        neighborhoodId: n.id,
        neighborhoodName: n.name,
        scores: { ...formScores },
        author: document.getElementById("f-author").value.trim() || "ანონიმური",
        comment: document.getElementById("f-comment").value.trim(),
      });

      if (result.success) {
        markRated(n.id);
        showSuccess(n);
        onRefreshCb?.();
      } else {
        showToast("შეცდომა: " + result.error, "error");
        submitBtn.disabled = false;
        submitBtn.textContent = "შეფასების გაგზავნა";
      }
    } catch {
      showToast("კავშირის შეცდომა", "error");
      submitBtn.disabled = false;
      submitBtn.textContent = "შეფასების გაგზავნა";
    }
  }

  function showSuccess(n) {
    document.getElementById("tab-form").innerHTML = `
      <div class="success-state fade-up">
        <div class="success-icon">✅</div>
        <h3 class="success-title">შეფასება დაემატა!</h3>
        <p class="success-sub">${n.name}-ს შეფასებისთვის გმადლობთ</p>
        <div style="margin-top:20px;display:flex;gap:10px">
          <button class="btn btn-primary" id="go-stats-btn" style="flex:1">📊 სტატისტიკის ნახვა</button>
          <button class="btn btn-ghost"   id="close-success-btn">დახურვა</button>
        </div>
      </div>`;

    document
      .getElementById("close-success-btn")
      .addEventListener("click", close);
    document
      .getElementById("go-stats-btn")
      .addEventListener("click", () => switchTab("stats"));
  }

  async function loadStats(n) {
    const container = document.getElementById("stats-container");
    if (!container) return;
    container.innerHTML =
      '<div class="no-reviews"><div class="no-icon">⏳</div>იტვირთება...</div>';

    try {
      const { data } = await apiGetNeighborhoodStats(n.id);

      if (!data) {
        container.innerHTML = `
          <div class="no-reviews">
            <div class="no-icon">📭</div>
            <p>ამ უბანს ჯერ შეფასება არ აქვს</p>
            <p style="color:var(--text3);font-size:13px;margin-top:6px">გახდი პირველი!</p>
          </div>`;
        return;
      }

      const overall = parseFloat(data.overall);
      const clr = ratingColor(overall);
      const starsHTML = [1, 2, 3, 4, 5]
        .map(
          (i) =>
            `<span class="star-display ${i <= Math.round(overall) ? "lit" : ""}">★</span>`,
        )
        .join("");

      const criteriaHTML = CRITERIA.map((c) => {
        const val = data.criteria[c.id] || 0;
        return `
          <div class="criteria-stat">
            <div class="criteria-stat-top">
              <span class="criteria-stat-name">${c.icon} ${c.label}</span>
              <span class="criteria-stat-val">${formatRating(val)}/5</span>
            </div>
            <div class="stat-bar-bg">
              <div class="stat-bar-fill" style="width:${(val / 5) * 100}%;background:${n.color}"></div>
            </div>
          </div>`;
      }).join("");

      const commentsHTML = data.recentComments.length
        ? data.recentComments
            .map(
              (c) => `
            <div class="comment-card" style="--card-accent:${n.color}">
              <div class="comment-meta">
                <span class="comment-author">${escHtml(c.author)}</span>
                <span class="comment-date">${c.date}</span>
              </div>
              <p class="comment-text">${escHtml(c.comment)}</p>
            </div>`,
            )
            .join("")
        : '<p style="color:var(--text3);font-size:13px">კომენტარები არ არის</p>';

      container.innerHTML = `
        <div class="stats-overall fade-up" style="--overall-color:${n.color};border:1px solid ${n.color}33">
          <div>
            <div class="stats-big-num" style="color:${clr}">${formatRating(overall)}</div>
            <div class="stars-display" style="margin-top:6px">${starsHTML}</div>
            <div class="stats-big-label" style="margin-top:6px">${data.count} შეფასება</div>
          </div>
        </div>
        <div class="criteria-stats">${criteriaHTML}</div>
        <div class="comments-title">კომენტარები</div>
        <div class="comments-list">${commentsHTML}</div>`;
    } catch {
      container.innerHTML =
        '<div class="no-reviews"><div class="no-icon">⚠️</div>შეცდომა</div>';
    }
  }

  return { open, close };
})();
