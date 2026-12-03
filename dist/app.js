const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const key = "sofiacare-demo-v1";
const defaults = {
  events: [
    { time: "07:42", type: "Insulin", detail: "Breakfast dose logged" },
    { time: "07:38", type: "Meal", detail: "42 g carbohydrates" },
    { time: "06:55", type: "Glucose", detail: "Sensor connected" },
  ],
  education: [true, true, true, false, false],
  guardian: true,
  school: false,
};
let state;
try {
  state = { ...defaults, ...JSON.parse(localStorage.getItem(key) || "{}") };
} catch {
  state = structuredClone(defaults);
}
const scenarios = {
  steady: {
    value: "6.7",
    arrow: "→",
    label: "In target",
    copy: "Latest reading 2 minutes ago",
    level: "normal",
    sensor: "Connected",
    points: [7.8, 7.5, 7.2, 6.8, 6.6, 6.9, 7.1, 6.8, 6.5, 6.7],
  },
  low: {
    value: "3.4",
    arrow: "↓",
    label: "Low glucose",
    copy: "Act now, then recheck in 15 minutes",
    level: "alert",
    sensor: "Connected",
    points: [6.8, 6.5, 6.2, 5.8, 5.2, 4.8, 4.3, 3.9, 3.6, 3.4],
  },
  high: {
    value: "14.8",
    arrow: "↑",
    label: "Persistent high",
    copy: "Check ketones and follow your sick-day plan",
    level: "warning",
    sensor: "Connected",
    points: [7.2, 7.7, 8.5, 9.3, 10.4, 11.6, 12.7, 13.5, 14.2, 14.8],
  },
  offline: {
    value: "—",
    arrow: "",
    label: "Sensor data unavailable",
    copy: "Last reading 24 minutes ago",
    level: "offline",
    sensor: "Offline",
    points: [7.8, 7.5, 7.2, 6.8, 6.6, 6.9],
  },
};
let current = "steady";
const titles = {
  today: "Good morning, Sofia",
  log: "Log an event",
  insights: "Your insights",
  plan: "Your care plan",
  sharing: "Sharing & privacy",
  clinician: "Clinical review",
};
function save() {
  localStorage.setItem(key, JSON.stringify(state));
}
function escape(v) {
  const d = document.createElement("div");
  d.textContent = String(v);
  return d.innerHTML;
}
function toast(msg) {
  const e = $("#toast");
  e.textContent = msg;
  e.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove("show"), 2400);
}
function view(name) {
  $$(".view").forEach((e) =>
    e.classList.toggle("active", e.id === `${name}-view`),
  );
  $$(".nav").forEach((e) => {
    const active = e.dataset.view === name;
    e.classList.toggle("active", active);
    if (active) e.setAttribute("aria-current", "page");
    else e.removeAttribute("aria-current");
  });
  $("#title").textContent = titles[name];
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function draw(points) {
  const w = 620,
    h = 190,
    min = 2,
    max = 17;
  const top = 15 + ((max - 10) / (max - min)) * h,
    bottom = 15 + ((max - 3.9) / (max - min)) * h;
  $("#chart .target").setAttribute("y", top);
  $("#chart .target").setAttribute("height", bottom - top);
  $$("#chart line").forEach((e, i) => {
    e.setAttribute("y1", i ? bottom : top);
    e.setAttribute("y2", i ? bottom : top);
  });
  const xy = points.map((v, i) => [
    20 + (i * w) / (points.length - 1),
    15 + ((max - v) / (max - min)) * h,
  ]);
  const line = xy
    .map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`)
    .join(" ");
  $("#line-path").setAttribute("d", line);
  $("#area-path").setAttribute(
    "d",
    `${line} L${xy.at(-1)[0]},215 L${xy[0][0]},215 Z`,
  );
  $("#dot").setAttribute("cx", xy.at(-1)[0]);
  $("#dot").setAttribute("cy", xy.at(-1)[1]);
}
function scenario(name) {
  current = name;
  const s = scenarios[name];
  $("#glucose").textContent = s.value;
  $("#arrow").textContent = s.arrow;
  $("#status-label").textContent = s.label;
  $("#status-copy").textContent = s.copy;
  $("#sensor").textContent = s.sensor;
  $("#status-icon").textContent = {
    steady: "✓",
    low: "!",
    high: "!",
    offline: "?",
  }[name];
  $("#next-check").textContent = {
    steady: "Demo only",
    low: "Recheck in 15 min",
    high: "Check ketones",
    offline: "Use meter",
  }[name];
  $("#status").className = `status ${s.level}`;
  $("#pill").className = `pill ${s.level}`;
  $("#pill").textContent = {
    normal: "TARGET",
    alert: "LOW",
    warning: "HIGH",
    offline: "NO DATA",
  }[s.level];
  draw(s.points);
  nextStep(name);
  $("#scenario-menu").hidden = true;
  $("#scenario-btn").setAttribute("aria-expanded", "false");
  if (name !== "steady") guide(name);
}
const guides = {
  steady: [
    "You're on track",
    "Routine guidance",
    `<p>No urgent action is suggested. Continue your prescribed plan and check the reading's timestamp before acting.</p>`,
  ],
  low: [
    "Treat the low now",
    "Low glucose · 3.4 mmol/L",
    `<ol class="steps"><li><div><strong>Take your planned fast-acting carbohydrate.</strong><br>Use the amount taught by your diabetes team.</div></li><li><div><strong>Recheck after 15 minutes.</strong><br>Use a meter if symptoms do not match the sensor.</div></li><li><div><strong>Repeat your personal plan if still low.</strong></div></li></ol><p class="danger"><strong>Cannot swallow, seizure or unconscious?</strong><br>A nearby person should use prescribed glucagon and call emergency services (144 in Switzerland). Nothing by mouth.</p>`,
  ],
  high: [
    "Check ketones",
    "Persistent high · 14.8 mmol/L",
    `<ol class="steps"><li><div><strong>Check blood or urine ketones now.</strong></div></li><li><div><strong>Drink sugar-free fluids if able</strong> and follow your written sick-day/correction plan.</div></li><li><div><strong>Never stop basal insulin.</strong> Confirm unexpected CGM values with a meter.</div></li></ol><p class="danger"><strong>Vomiting, laboured breathing, drowsiness or high/rising ketones?</strong><br>Contact the diabetes emergency line immediately or call emergency services. This app does not monitor a response.</p>`,
  ],
  offline: [
    "Restore a safe fallback",
    "Sensor data unavailable",
    `<ol class="steps"><li><div><strong>Check Bluetooth, sensor and phone status.</strong></div></li><li><div><strong>Use your glucose meter</strong> and follow the backup schedule.</div></li><li><div><strong>Do not dose from stale data.</strong> Contact device support if the outage continues.</div></li></ol>`,
  ],
  sick: [
    "Sick-day safety steps",
    "When unwell",
    `<ol class="steps"><li><div>Check glucose more often and ketones as directed.</div></li><li><div>Continue basal insulin; use only prescribed correction instructions.</div></li><li><div>Keep drinking and record symptoms, ketones and insulin.</div></li><li><div>Contact the diabetes team early if ketones persist or fluids will not stay down.</div></li></ol><p class="danger">Seek urgent care for breathing difficulty, drowsiness/confusion, repeated vomiting or high/rising ketones.</p>`,
  ],
};
function guide(kind = current) {
  const g = guides[kind] || guides.steady;
  $("#dialog-title").textContent = g[0];
  $("#dialog-eyebrow").textContent = g[1];
  $("#dialog-body").innerHTML = g[2];
  $("#dialog").showModal();
}
function nextStep(name) {
  const steps = {
    steady: [
      "Lunch at 12:15",
      "Log carbohydrates and follow your prescribed insulin plan. This prototype does not calculate doses.",
      "Log meal",
    ],
    low: [
      guides.low[0],
      "Take your planned fast-acting carbohydrate, then recheck after 15 minutes. Open the steps for emergency guidance.",
      "Open low-glucose steps",
    ],
    high: [
      guides.high[0],
      "Check blood or urine ketones now and follow your written sick-day/correction plan. Open the steps for urgent warning signs.",
      "Open high-glucose steps",
    ],
    offline: [
      "Use your glucose meter",
      "Use your glucose meter and follow the backup schedule. Do not dose from stale data.",
      "Open sensor fallback",
    ],
  };
  const step = steps[name];
  $("#next-step-title").textContent = step[0];
  $("#next-step-copy").textContent = step[1];
  $("#next-action").textContent = step[2];
}
function timeline() {
  const rows = state.events
    .slice(0, 8)
    .map(
      (e) =>
        `<li><time>${escape(e.time)}</time><i></i><div><strong>${escape(e.type)}</strong><small>${escape(e.detail)}</small></div></li>`,
    )
    .join("");
  $("#timeline").innerHTML = rows;
  $("#clinical-events").innerHTML = state.events
    .slice(0, 5)
    .map(
      (e) =>
        `<li><strong>${escape(e.type)}</strong> · ${escape(e.detail)} <small>${escape(e.time)}</small></li>`,
    )
    .join("");
  $("#event-count").textContent =
    `${state.events.length} ${state.events.length === 1 ? "entry" : "entries"}`;
  $("#logged-count").textContent = state.events.length;
}
const lessons = [
  "Recognise and treat low glucose",
  "Count carbohydrates with support",
  "Use insulin devices safely",
  "Apply sick-day and ketone rules",
  "Explain the school emergency plan",
];
function education() {
  $("#education").innerHTML = lessons
    .map(
      (n, i) =>
        `<label class="education-item"><input type="checkbox" data-lesson="${i}" ${state.education[i] ? "checked" : ""}><span>${n}</span></label>`,
    )
    .join("");
  const p = Math.round(
    (state.education.filter(Boolean).length / lessons.length) * 100,
  );
  $("#progress").textContent = `${p}%`;
  $("#ring").style.background =
    `conic-gradient(var(--teal) 0 ${p}%,#e6edeb ${p}%)`;
}
function logType(type) {
  const e = $(`input[name="type"][value="${type}"]`);
  if (e) e.checked = true;
  const m = {
    Meal: ["Carbohydrates (g)", "1"],
    Insulin: ["Insulin recorded (units)", "0.5"],
    Activity: ["Duration (minutes)", "1"],
    Ketones: ["Ketone value (mmol/L)", "0.1"],
    Symptoms: ["Severity (0–10)", "1"],
  };
  $("#amount-label").textContent = m[type][0];
  $("#amount").step = m[type][1];
  $("#amount").max = type === "Symptoms" ? "10" : "300";
  $("#amount").setCustomValidity("");
}
$$(".nav").forEach((b) =>
  b.addEventListener("click", () => view(b.dataset.view)),
);
$$("[data-view-link]").forEach((b) =>
  b.addEventListener("click", () => view(b.dataset.viewLink)),
);
$("#scenario-btn").addEventListener("click", () => {
  const m = $("#scenario-menu");
  m.hidden = !m.hidden;
  $("#scenario-btn").setAttribute("aria-expanded", String(!m.hidden));
});
$$("[data-scenario]").forEach((b) =>
  b.addEventListener("click", () => scenario(b.dataset.scenario)),
);
$("#status-action").addEventListener("click", () => guide());
$("#sick-btn").addEventListener("click", () => guide("sick"));
$$("[data-open-log]").forEach((b) =>
  b.addEventListener("click", () => {
    view("log");
    logType(b.dataset.openLog);
  }),
);
$$('input[name="type"]').forEach((i) =>
  i.addEventListener("change", () => logType(i.value)),
);
$("#event-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const type = $('input[name="type"]:checked').value,
    amount = $("#amount").value,
    note = $("#note").value.trim(),
    unit = {
      Meal: "g carbohydrates",
      Insulin: "units recorded",
      Activity: "minutes",
      Ketones: "mmol/L",
      Symptoms: "/10 severity",
    }[type];
  const input = $("#amount");
  input.setCustomValidity("");
  if (
    type === "Symptoms" &&
    (!Number.isInteger(Number(amount)) ||
      Number(amount) < 0 ||
      Number(amount) > 10)
  ) {
    input.setCustomValidity("Enter a whole-number severity from 0 to 10.");
  }
  if (!e.target.reportValidity()) return;
  state.events.unshift({
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    type,
    detail: `${amount} ${unit}${note ? ` · ${note}` : ""}`,
  });
  save();
  timeline();
  e.target.reset();
  logType("Meal");
  toast("Entry saved in this browser");
  view("today");
});
$("#next-action").addEventListener("click", () => {
  if (current === "steady") {
    view("log");
    logType("Meal");
  } else {
    guide(current);
  }
});
$("#education").addEventListener("change", (e) => {
  if (e.target.dataset.lesson !== undefined) {
    state.education[+e.target.dataset.lesson] = e.target.checked;
    save();
    education();
    toast("Care-plan progress updated");
  }
});
function sharing() {
  $("#guardian").checked = state.guardian;
  $("#school").checked = state.school;
  $("#guardian-label").textContent = state.guardian ? "Urgent only" : "Paused";
  $("#school-label").textContent = state.school
    ? "Emergency plan"
    : "Not shared";
}
$("#guardian").addEventListener("change", (e) => {
  state.guardian = e.target.checked;
  save();
  sharing();
  toast("Demo guardian preference saved; no alerts sent");
});
$("#school").addEventListener("change", (e) => {
  state.school = e.target.checked;
  save();
  sharing();
  toast("Demo school preference saved; no plan sent");
});
$("#amount").addEventListener("input", (e) => e.target.setCustomValidity(""));
$("#download").addEventListener("click", () => {
  const data = {
    prototype: "SofiaCare",
    generated: new Date().toISOString(),
    disclaimer: "Synthetic demonstration data; not for clinical use",
    metrics: { timeInRange: "76%", timeBelowRange: "2%", sensorActive: "94%" },
    events: state.events,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    }),
    a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "sofiacare-demo-summary.json";
  a.click();
  URL.revokeObjectURL(a.href);
  toast("Synthetic summary downloaded");
});
$("#ack").addEventListener("click", (e) => {
  e.currentTarget.textContent = "Acknowledged";
  e.currentTarget.disabled = true;
  toast("Review flag acknowledged");
});
document.addEventListener("click", (e) => {
  if (
    !e.target.closest("#scenario-btn") &&
    !e.target.closest("#scenario-menu")
  ) {
    $("#scenario-menu").hidden = true;
    $("#scenario-btn").setAttribute("aria-expanded", "false");
  }
});
scenario("steady");
timeline();
education();
sharing();
logType("Meal");
const requestedView = new URLSearchParams(window.location.search).get("view");
if (requestedView && Object.hasOwn(titles, requestedView)) view(requestedView);
