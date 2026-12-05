
const taskInfo = {
  analyze: {
    title: "Analyze my idea",
    description: "Let's understand the potential, challenges and next steps for your idea.",
    result: "Your idea analysis",
    sample: "A platform where local home bakers can list fresh homemade snacks and nearby customers can discover and order them."
  },
  shape: {
    title: "Shape your idea",
    description: "Turn your rough thought into a clearer concept with practical first steps.",
    result: "Your refined idea",
    sample: "I want to make a low-cost smart plant-watering system for people who forget to water their plants."
  },
  market: {
    title: "Explore the market",
    description: "Think through your customers, market opportunities and ways to test demand.",
    result: "Your market exploration",
    sample: "A reusable and affordable stationery kit made from recycled materials for school students."
  },
  pitch: {
    title: "Prepare your pitch",
    description: "Create a student-friendly pitch and prepare for the questions judges may ask.",
    result: "Your pitch preparation",
    sample: "A school-based service that collects old notebooks, reuses unused pages and creates affordable rough notebooks."
  },
  roadmap: {
    title: "Create my roadmap",
    description: "Get a step-by-step action plan to turn your business idea into reality.",
    result: "Your business roadmap",
    sample: "A student-friendly platform that connects local home bakers with nearby customers for fresh homemade snacks."
  }
};

const $ = (id) => document.getElementById(id);
let selectedTask = "analyze";
let latestResult = null;
let savedAnalyses = loadSaved();

function loadSaved() {
  try {
    const data = JSON.parse(localStorage.getItem("pitchmate_saved_analyses") || "[]");
    return Array.isArray(data) ? data.slice(0, 50) : [];
  } catch {
    return [];
  }
}

function persistSaved() {
  try {
    localStorage.setItem("pitchmate_saved_analyses", JSON.stringify(savedAnalyses.slice(0, 50)));
    return true;
  } catch {
    showToast("Browser storage is full or unavailable.");
    return false;
  }
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function setTask(task) {
  if (!taskInfo[task]) return;

  selectedTask = task;

  document.querySelectorAll(".tool-card").forEach(card => {
    const active = card.dataset.task === task;
    card.classList.toggle("active", active);
    card.setAttribute("aria-pressed", String(active));
  });

  $("selectedTitle").textContent = taskInfo[task].title;
  $("selectedDescription").textContent = taskInfo[task].description;
  $("resultTitle").textContent = taskInfo[task].result;
}

function escapeHTML(value) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function renderMarkdown(text) {
  const lines = escapeHTML(text).replace(/\r/g, "").split("\n");
  let html = "", inList = false;

  const closeList = () => {
    if (inList) {
      html += "</ul>";
      inList = false;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();

    if (!line) {
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/) ||
      line.match(/^(\d{1,2}[.)])\s+(.+)$/);

    if (heading) {
      closeList();
      html += `<h3>${heading[2]}</h3>`;
    } else if (/^[-*•]\s+/.test(line)) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${line.replace(/^[-*•]\s+/, "")}</li>`;
    } else {
      closeList();
      html += `<p>${line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")}</p>`;
    }
  }

  closeList();
  return html;
}

function showView(view) {
  $("emptyState").classList.toggle("hidden", view !== "empty");
  $("loadingState").classList.toggle("hidden", view !== "loading");
  $("resultContent").classList.toggle("hidden", view !== "result");
}

function updateStats() {
  $("statAnalyses").textContent = savedAnalyses.length;
}

function renderSaved() {
  updateStats();

  const list = $("savedList");

  if (!savedAnalyses.length) {
    list.innerHTML = '<div class="saved-empty">No saved analyses yet. Your work will show up here when you save it.</div>';
    return;
  }

  list.replaceChildren();

  savedAnalyses.forEach(item => {
    const card = document.createElement("article");
    card.className = "saved-item";

    const info = document.createElement("div");

    const title = document.createElement("strong");
    title.textContent = item.title;

    const meta = document.createElement("small");
    meta.textContent = `${item.taskLabel} · ${new Date(item.createdAt).toLocaleString()}`;

    info.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "saved-item-actions";

    const open = document.createElement("button");
    open.textContent = "Open";

    open.addEventListener("click", () => {
      latestResult = item;
      $("resultTitle").textContent = item.title;
      $("resultBody").innerHTML = renderMarkdown(item.result);
      $("saveFeedback").textContent = "Loaded from this device.";
      showView("result");
      document.querySelector("#workspace").scrollIntoView({ behavior: "smooth" });
    });

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.className = "delete";

    remove.addEventListener("click", () => {
      savedAnalyses = savedAnalyses.filter(saved => saved.id !== item.id);
      persistSaved();
      renderSaved();
      showToast("Saved analysis deleted.");
    });

    actions.append(open, remove);
    card.append(info, actions);
    list.append(card);
  });
}

async function checkHealth() {
  try {
    const response = await fetch("/api/health", { cache: "no-store" });
    const data = await response.json();

    const online = response.ok && data.backend === "online";

    $("statusDot").parentElement.classList.toggle("online", online && data.aiConfigured);
    $("statusText").textContent = !online
      ? "Offline"
      : data.aiConfigured
        ? "AI ready"
        : "Add API key";
  } catch {
    $("statusText").textContent = "Server offline";
  }
}

async function generate() {
  const idea = $("ideaInput").value.trim();

  if (!idea) {
    showToast("Write a short description of your idea first.");
    $("ideaInput").focus();
    return;
  }

  if (idea.length > 4000) {
    showToast("Your idea is too long.");
    return;
  }

  const button = $("generateBtn");

  button.disabled = true;
  button.innerHTML = "<span>Working on your idea...</span><span class='button-spark'>✦</span>";

  $("saveFeedback").textContent = "";
  showView("loading");

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idea,
        task: selectedTask
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || "Request failed. Please try again.");
    }

    latestResult = {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      title: taskInfo[selectedTask].result,
      task: selectedTask,
      taskLabel: taskInfo[selectedTask].title,
      idea,
      result: data.result,
      createdAt: new Date().toISOString()
    };

    $("resultTitle").textContent = latestResult.title;
    $("resultBody").innerHTML = renderMarkdown(data.result);

    showView("result");

  } catch (error) {
    showView("empty");
    showToast(error.message || "Something went wrong.");
  } finally {
    button.disabled = false;
    button.innerHTML = "<span>Generate with AI</span><span class='button-spark'>✦</span>";
  }
}

function saveCurrent() {
  if (!latestResult) return;

  if (savedAnalyses.some(item => item.id === latestResult.id)) {
    $("saveFeedback").textContent = "This analysis is already saved on this device.";
    return;
  }

  savedAnalyses.unshift(latestResult);
  savedAnalyses = savedAnalyses.slice(0, 50);

  if (persistSaved()) {
    renderSaved();
    $("saveFeedback").textContent = "Saved on this device.";
    showToast("Your analysis has been saved.");
  }
}

function downloadCurrent() {
  if (!latestResult) return;

  const content = `# ${latestResult.title}\n\n**Tool:** ${latestResult.taskLabel}\n\n**Business idea:** ${latestResult.idea}\n\n**Created:** ${new Date(latestResult.createdAt).toLocaleString()}\n\n---\n\n${latestResult.result}\n`;

  const blob = new Blob([content], {
    type: "text/markdown;charset=utf-8"
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `PitchMate-${latestResult.task}-${new Date().toISOString().slice(0, 10)}.md`;
  anchor.click();

  URL.revokeObjectURL(url);
}

function printCurrent() {
  if (!latestResult) return;

  const win = window.open("", "_blank");

  if (!win) {
    showToast("Allow pop-ups to print or save as PDF.");
    return;
  }

  const safeTitle = escapeHTML(latestResult.title);
  const safeIdea = escapeHTML(latestResult.idea);
  const body = renderMarkdown(latestResult.result);

  win.document.write(`<!doctype html><html><head><title>${safeTitle}</title><meta charset="utf-8"><style>body{font:14px/1.65 Arial,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;color:#202535}h1{font-size:25px}h3{margin-top:22px;color:#30345b}li{margin:5px 0}.meta{color:#68738a;font-size:12px;border-bottom:1px solid #ddd;padding-bottom:15px}</style></head><body><h1>${safeTitle}</h1><div class="meta"><b>Business idea:</b> ${safeIdea}<br><b>Tool:</b> ${escapeHTML(latestResult.taskLabel)}</div>${body}<script>window.onload=()=>window.print()<\/script></body></html>`);

  win.document.close();
}

$("ideaInput").addEventListener("input", () => {
  $("charCount").textContent = `${$("ideaInput").value.length.toLocaleString()} / 4,000`;
});

document.querySelectorAll(".tool-card").forEach(card => {
  card.addEventListener("click", () => setTask(card.dataset.task));
});

$("sampleIdea").addEventListener("click", () => {
  $("ideaInput").value = taskInfo[selectedTask].sample;
  $("ideaInput").dispatchEvent(new Event("input"));
});

$("generateBtn").addEventListener("click", generate);
$("saveBtn").addEventListener("click", saveCurrent);
$("downloadBtn").addEventListener("click", downloadCurrent);
$("printBtn").addEventListener("click", printCurrent);

$("mobileMenu").addEventListener("click", () => {
  document.querySelector(".nav-links").classList.toggle("open");
});

document.querySelectorAll(".nav-links a").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelector(".nav-links").classList.remove("open");
  });
});

setTask("analyze");
renderSaved();
checkHealth();
setInterval(checkHealth, 45000);
