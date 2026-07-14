const state = {
  experiment: null,
  models: [],
  activeModelId: null,
  compare: false,
  groups: [],
  focusGroupId: "all",
  iterationRange: null,
  selectedUser: null,
  countryOptions: [],
  brushedUserIds: new Set(),
  sketchX: "ndcg",
  sketchY: "drift",
  overlapMode: "artist",
  hoverGroupId: null,
  hoverProviderLabel: null
};

const palette = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#E69F00", "#56B4E9", "#785EF0"];
const colors = { ink: "#1f2528", muted: "#667075", line: "#d8ddd7", avg: "#c3cac5", avgInk: "#77827b", pale: "#eef0ec" };
const countryNames = {
  AR: "Argentina", AT: "Austria", AU: "Australia", BA: "Bosnia and Herzegovina", BE: "Belgium",
  BR: "Brazil", BY: "Belarus", CA: "Canada", CH: "Switzerland", CO: "Colombia", DE: "Germany",
  DK: "Denmark", EE: "Estonia", ES: "Spain", FI: "Finland", FR: "France", IE: "Ireland",
  IL: "Israel", IN: "India", IS: "Iceland", IT: "Italy", JM: "Jamaica", JP: "Japan",
  KR: "South Korea", MC: "Monaco", MX: "Mexico", NG: "Nigeria", NL: "Netherlands",
  NO: "Norway", NZ: "New Zealand", PL: "Poland", RO: "Romania", SE: "Sweden",
  SN: "Senegal", UK: "United Kingdom", US: "United States", UY: "Uruguay", VE: "Venezuela",
  ZA: "South Africa"
};
const countryAliases = { SP: "ES", SPAIN: "ES", ENGLAND: "UK", BRITAIN: "UK", USA: "US", AMERICA: "US" };
const sketchAxes = [
  { key: "ndcg", label: "NDCG@10" },
  { key: "drift", label: "Recommendation drift" },
  { key: "diversity", label: "Country diversity" },
  { key: "age", label: "User age" },
  { key: "trainPopularity", label: "Training popularity" },
  { key: "recPopularity", label: "Recommendation popularity" }
];

const els = {
  apiStatus: document.querySelector("#apiStatus"),
  dataset: document.querySelector("#datasetSelect"),
  modelView: document.querySelector("#modelViewSelect"),
  modelRunList: document.querySelector("#modelRunList"),
  runs: document.querySelector("#iterationInput"),
  model: document.querySelector("#modelSelect"),
  choiceModel: document.querySelector("#choiceModelSelect"),
  configFile: document.querySelector("#configFileSelect"),
  artistsExclude: document.querySelector("#artistsExcludeInput"),
  touchBackend: document.querySelector("#touchBackendButton"),
  runLoop: document.querySelector("#runLoopButton"),
  compare: document.querySelector("#compareButton"),
  groupName: document.querySelector("#groupNameInput"),
  groupGender: document.querySelector("#groupGenderSelect"),
  groupColor: document.querySelector("#groupColorInput"),
  groupCountry: document.querySelector("#groupCountryInput"),
  countrySuggestions: document.querySelector("#countrySuggestions"),
  groupAgeMin: document.querySelector("#groupAgeMinInput"),
  groupAgeMax: document.querySelector("#groupAgeMaxInput"),
  addGroup: document.querySelector("#addGroupButton"),
  addBrushedGroup: document.querySelector("#addBrushedGroupButton"),
  groupList: document.querySelector("#groupList"),
  sketchX: document.querySelector("#sketchXSelect"),
  sketchY: document.querySelector("#sketchYSelect"),
  overlapMode: document.querySelector("#overlapModeSelect"),
  brushCount: document.querySelector("#brushCount"),
  exposureWeight: document.querySelector("#exposureWeight"),
  exposureWeightValue: document.querySelector("#exposureWeightValue"),
  accuracyWeight: document.querySelector("#accuracyWeight"),
  accuracyWeightValue: document.querySelector("#accuracyWeightValue"),
  popularityWeight: document.querySelector("#popularityWeight"),
  popularityWeightValue: document.querySelector("#popularityWeightValue"),
  interventionName: document.querySelector("#interventionNameInput"),
  tooltip: document.querySelector("#tooltip")
};

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function fmt(value, digits = 3) {
  return d3.format(`.${digits}f`)(num(value));
}

function pct(value) {
  return d3.format(".1%")(num(value));
}

function cleanId(value) {
  return String(value);
}

function addToDist(dist, key, value = 1) {
  if (!key) return;
  dist[key] = num(dist[key]) + value;
}

function normalizeDist(dist) {
  const total = d3.sum(Object.values(dist), num);
  if (!total) return {};
  return Object.fromEntries(Object.entries(dist).map(([key, value]) => [key, num(value) / total]));
}

function entropy(dist) {
  return d3.sum(Object.values(dist), (value) => {
    const p = num(value);
    return p > 0 ? -p * Math.log2(p) : 0;
  });
}

function l1(a, b) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  return d3.sum([...keys], (key) => Math.abs(num(a?.[key]) - num(b?.[key]))) / 2;
}

function showTip(event, html) {
  els.tooltip.innerHTML = html;
  els.tooltip.style.opacity = 1;
  els.tooltip.style.left = `${event.clientX + 14}px`;
  els.tooltip.style.top = `${event.clientY + 14}px`;
}

function hideTip() {
  els.tooltip.style.opacity = 0;
}

function chartFrame(selector, margin = { top: 20, right: 24, bottom: 34, left: 48 }) {
  const node = document.querySelector(selector);
  node.innerHTML = "";
  const width = node.clientWidth || 640;
  const height = node.clientHeight || 300;
  const svg = d3.select(node).append("svg").attr("viewBox", [0, 0, width, height]).attr("width", width).attr("height", height);
  return {
    svg,
    width,
    height,
    margin,
    innerWidth: width - margin.left - margin.right,
    innerHeight: height - margin.top - margin.bottom,
    g: svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`)
  };
}

function addAxisLabels(frame, xLabel, yLabel) {
  frame.g.append("text")
    .attr("class", "axis-label")
    .attr("x", frame.innerWidth)
    .attr("y", frame.innerHeight + frame.margin.bottom - 4)
    .attr("text-anchor", "end")
    .text(xLabel);
  frame.g.append("text")
    .attr("class", "axis-label")
    .attr("x", -frame.innerHeight / 2)
    .attr("y", -frame.margin.left + 12)
    .attr("transform", "rotate(-90)")
    .attr("text-anchor", "middle")
    .text(yLabel);
}

function buildCountryOptions(models) {
  const codes = new Set();
  models.forEach((model) => {
    model.users.forEach((user) => codes.add(String(user.country).toUpperCase()));
    model.tracks.forEach((track) => codes.add(String(track.country).toUpperCase()));
  });
  state.countryOptions = [...codes].filter(Boolean).sort().map((code) => ({
    code,
    name: countryNames[code] || code,
    search: `${code} ${countryNames[code] || ""}`.toUpperCase()
  }));
}

function parseCountries(raw) {
  return raw.split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      const upper = value.toUpperCase();
      return countryAliases[upper] || state.countryOptions.find((option) => option.search.includes(upper))?.code || upper;
    });
}

function renderCountrySuggestions() {
  const parts = els.groupCountry.value.split(",");
  const query = parts[parts.length - 1].trim().toUpperCase();
  if (!query) {
    els.countrySuggestions.innerHTML = "";
    return;
  }
  const aliased = countryAliases[query];
  const matches = state.countryOptions
    .filter((option) => option.search.includes(query) || option.code === aliased)
    .slice(0, 6);
  els.countrySuggestions.innerHTML = matches.map((option) => (
    `<button type="button" class="suggestion-button" data-country="${option.code}">${option.name} (${option.code})</button>`
  )).join("");
  els.countrySuggestions.querySelectorAll("[data-country]").forEach((button) => {
    button.addEventListener("click", () => {
      parts[parts.length - 1] = ` ${button.dataset.country}`;
      els.groupCountry.value = parts.map((part) => part.trim()).filter(Boolean).join(", ");
      els.countrySuggestions.innerHTML = "";
    });
  });
}

function colorForGroup(group) {
  return group.id === "all" ? colors.avg : group.color;
}

function strokeForGroup(group) {
  return group.id === "all" ? colors.avgInk : group.color;
}

function userAxisValue(user, run, key) {
  if (key === "age") return num(user.age, null);
  if (key === "trainPopularity") return num(user.trainPopularity, null);
  if (key === "recPopularity") return num(run?.popularity, null);
  return num(run?.[key], null);
}

function updateRangeLabels() {
  els.exposureWeightValue.textContent = els.exposureWeight.value;
  els.accuracyWeightValue.textContent = els.accuracyWeight.value;
  els.popularityWeightValue.textContent = els.popularityWeight.value;
}

function updateBrushCount() {
  els.brushCount.textContent = `${state.brushedUserIds.size} brushed`;
  els.addBrushedGroup.disabled = state.brushedUserIds.size === 0;
}

function fillSelect(select, values, selected) {
  select.innerHTML = values.map((value) => `<option value="${value}">${value}</option>`).join("");
  select.value = values.includes(selected) ? selected : values[0];
}

function applyRuntimeConfig(config) {
  fillSelect(els.dataset, config.options.datasets || [config.defaults.dataset], config.defaults.dataset);
  fillSelect(els.model, config.options.models || [config.defaults.model], config.defaults.model);
  fillSelect(els.choiceModel, config.options.choice_models || [config.defaults.choice_model], config.defaults.choice_model);
  fillSelect(els.configFile, config.options.configs || [config.defaults.config], config.defaults.config);
  els.runs.value = config.defaults.n ?? 2;
  els.artistsExclude.value = Array.isArray(config.defaults.artists_to_exclude) ? config.defaults.artists_to_exclude.join(", ") : "";
}

function parseArtistsToExclude(raw) {
  const values = raw.split(",").map((value) => value.trim()).filter(Boolean);
  return values.length ? values : null;
}

function prepareModel(rawModel) {
  const tracks = new Map(rawModel.tracks.map((track) => [cleanId(track.track_id), {
    ...track,
    track_id: cleanId(track.track_id)
  }]));
  const demographics = new Map(rawModel.demographics.map((user) => [cleanId(user.user_id), {
    ...user,
    user_id: cleanId(user.user_id),
    age: num(user.age, null)
  }]));

  const itemCounts = d3.rollup(rawModel.trainingInteractions, (rows) => rows.length, (row) => cleanId(row["item_id:token"]));
  const totalInteractions = rawModel.trainingInteractions.length || 1;
  const trainByUser = new Map();

  rawModel.trainingInteractions.forEach((row) => {
    const userId = cleanId(row["user_id:token"]);
    const track = tracks.get(cleanId(row["item_id:token"]));
    if (!track) return;
    if (!trainByUser.has(userId)) {
      trainByUser.set(userId, { gender: {}, country: {}, popularity: [] });
    }
    const dist = trainByUser.get(userId);
    addToDist(dist.gender, track.gender);
    addToDist(dist.country, track.country);
    dist.popularity.push(num(itemCounts.get(track.track_id)) / totalInteractions);
  });

  const users = new Map([...demographics].map(([userId, user]) => [userId, {
    ...user,
    trainGender: normalizeDist(trainByUser.get(userId)?.gender || {}),
    trainCountry: normalizeDist(trainByUser.get(userId)?.country || {}),
    trainPopularity: d3.mean(trainByUser.get(userId)?.popularity || [], num) || 0,
    runs: new Map()
  }]));

  const artistExposureByRun = new Map();
  const runIds = [];
  rawModel.runs.forEach((run) => {
    runIds.push(run.iteration);
    const ndcg = new Map(run.ndcg.map((row) => [cleanId(row.user_id), num(row["ndcg@10"], null)]));
    const topByUser = d3.group(run.topK, (row) => cleanId(row.user_id));
    const artistExposure = new Map();

    topByUser.forEach((rows, userId) => {
      const user = users.get(userId);
      if (!user) return;
      const recGender = {};
      const recCountry = {};
      const recPopularity = [];
      const topItems = rows.map((row) => {
        const track = tracks.get(cleanId(row.item_id));
        const exposure = 1 / Math.log2(1 + num(row.rank));
        if (track) {
          addToDist(recGender, track.gender, exposure);
          addToDist(recCountry, track.country, exposure);
          recPopularity.push((num(itemCounts.get(track.track_id)) / totalInteractions) * exposure);
          const key = track.artist;
          if (!artistExposure.has(key)) {
            artistExposure.set(key, { ...track, exposure: 0, trainPopularity: num(itemCounts.get(track.track_id)) / totalInteractions });
          }
          artistExposure.get(key).exposure += exposure;
        }
        return { ...row, exposure, track };
      });
      const normalizedGender = normalizeDist(recGender);
      const normalizedCountry = normalizeDist(recCountry);
      user.runs.set(run.iteration, {
        iteration: run.iteration,
        ndcg: ndcg.get(userId),
        recGender: normalizedGender,
        recCountry: normalizedCountry,
        drift: (l1(normalizedGender, user.trainGender) + l1(normalizedCountry, user.trainCountry)) / 2,
        diversity: entropy(normalizedCountry),
        popularity: d3.sum(recPopularity) / Math.max(1, rows.length),
        topItems
      });
    });
    artistExposureByRun.set(run.iteration, [...artistExposure.values()]);
  });

  return {
    ...rawModel,
    runIds,
    tracks,
    users: [...users.values()].filter((user) => user.runs.size),
    artistExposureByRun
  };
}

function prepareModels(rawModels) {
  return rawModels.map((rawModel, index) => {
    const model = prepareModel(rawModel);
    return {
      ...model,
      runName: index === 0 ? "Initial" : (rawModel.label || rawModel.id || `Model run ${index + 1}`),
      runIndex: index + 1
    };
  });
}

function activeModel() {
  return state.models.find((model) => model.id === state.activeModelId) || state.models[0];
}

function visibleModels() {
  return state.compare ? state.models : [activeModel()].filter(Boolean);
}

function currentIterations(model) {
  const ids = model.runIds.slice();
  if (!state.iterationRange) return ids;
  const [min, max] = state.iterationRange;
  return ids.filter((id) => id >= min && id <= max);
}

function latestIteration(model) {
  const ids = currentIterations(model);
  return ids[ids.length - 1] || model.runIds[model.runIds.length - 1];
}

function groupMatches(group, user) {
  if (group.id === "all") return true;
  if (group.userIds?.length) return group.userIds.includes(user.user_id);
  if (group.gender !== "any") {
    const gender = String(user.gender || "").toLowerCase();
    if (group.gender === "f" && !gender.startsWith("f")) return false;
    if (group.gender === "m" && !gender.startsWith("m")) return false;
    if (group.gender === "o" && !(gender.startsWith("o") || gender === "other")) return false;
  }
  if (group.countries.length && !group.countries.includes(String(user.country).toUpperCase())) return false;
  if (group.ageMin !== null && num(user.age, -1) < group.ageMin) return false;
  if (group.ageMax !== null && num(user.age, 999) > group.ageMax) return false;
  return true;
}

function customGroups() {
  return state.groups.filter((group) => group.id !== "all");
}

function userGroupMemberships(user) {
  return customGroups().filter((group) => groupMatches(group, user));
}

function providerMatchesGroup(group, provider) {
  if (group.id === "all" || group.userIds?.length) return false;
  if (group.gender !== "any") {
    const gender = String(provider.gender || "").toLowerCase();
    if (group.gender === "f" && !gender.startsWith("f")) return false;
    if (group.gender === "m" && !gender.startsWith("m")) return false;
    if (group.gender === "o" && !(gender.startsWith("o") || gender === "other")) return false;
  }
  if (group.countries.length && !group.countries.includes(String(provider.country).toUpperCase())) return false;
  return true;
}

function providerGroupMemberships(provider) {
  return customGroups().filter((group) => providerMatchesGroup(group, provider));
}

function labelColorForProvider(provider) {
  const memberships = providerGroupMemberships(provider);
  return memberships[0]?.color || colors.muted;
}

function linkedOpacity(element) {
  const base = num(element.dataset.baseOpacity, 1);
  const groupId = element.dataset.groupId;
  const hasGroupIds = element.hasAttribute("data-group-ids");
  const groupIds = element.dataset.groupIds ? element.dataset.groupIds.split(",") : [];
  const providerLabel = element.dataset.providerLabel;
  let opacity = base;
  if (state.hoverGroupId && groupId && groupId !== state.hoverGroupId) opacity = Math.min(opacity, 0.16);
  if (state.hoverGroupId && hasGroupIds && state.hoverGroupId !== "all" && !groupIds.includes(state.hoverGroupId)) opacity = Math.min(opacity, 0.16);
  if (state.hoverProviderLabel && providerLabel && providerLabel !== state.hoverProviderLabel) opacity = Math.min(opacity, 0.16);
  return opacity;
}

function applyLinkedHover() {
  d3.selectAll("[data-linked='true']").style("opacity", function() {
    return linkedOpacity(this);
  });
}

function setHoverGroup(groupId) {
  state.hoverGroupId = groupId;
  applyLinkedHover();
}

function setHoverProvider(providerLabel) {
  state.hoverProviderLabel = providerLabel;
  applyLinkedHover();
}

function clearHover() {
  state.hoverGroupId = null;
  state.hoverProviderLabel = null;
  applyLinkedHover();
}

function membershipColors(memberships) {
  return memberships.length ? memberships.map((group) => group.color) : [colors.avg];
}

function pieBackground(colorsList, fallback = colors.avg) {
  if (!colorsList.length) return fallback;
  if (colorsList.length === 1) return colorsList[0];
  const step = 100 / colorsList.length;
  const stops = colorsList.flatMap((color, index) => [`${color} ${index * step}%`, `${color} ${(index + 1) * step}%`]);
  return `conic-gradient(${stops.join(", ")})`;
}

function translucent(color, alpha = "33") {
  return /^#[0-9a-f]{6}$/i.test(color) ? `${color}${alpha}` : color;
}

function stripedBackground(colorsList, fallback = colors.avg) {
  if (!colorsList.length) return translucent(fallback, "40");
  if (colorsList.length === 1) return translucent(colorsList[0], "42");
  const stripe = 12;
  const stops = colorsList.flatMap((color, index) => {
    const start = index * stripe;
    const end = start + stripe / 2;
    return [`${translucent(color, "66")} ${start}px`, `${translucent(color, "66")} ${end}px`, `#fbfcfa ${end}px`, `#fbfcfa ${start + stripe}px`];
  });
  return `repeating-linear-gradient(135deg, ${stops.join(", ")})`;
}

function drawMembershipGlyph(selection, memberships, radius, opacity = 0.75) {
  const cols = membershipColors(memberships);
  if (cols.length <= 1) {
    selection.append("circle")
      .attr("r", radius)
      .attr("fill", cols[0])
      .attr("opacity", opacity);
    return;
  }
  const arc = d3.arc().innerRadius(0).outerRadius(radius);
  const pie = d3.pie().value(1).sort(null);
  selection.selectAll("path.membership-slice")
    .data(pie(cols))
    .join("path")
    .attr("class", "membership-slice")
    .attr("d", arc)
    .attr("fill", (d) => d.data)
    .attr("opacity", opacity);
}

function rowsForGroup(model, group) {
  return model.users.filter((user) => groupMatches(group, user));
}

function groupRunMetric(model, group, iteration) {
  const rows = rowsForGroup(model, group).map((user) => user.runs.get(iteration)).filter(Boolean);
  return {
    modelId: model.id,
    groupId: group.id,
    group,
    iteration,
    users: rows.length,
    ndcg: d3.mean(rows, (row) => row.ndcg),
    drift: d3.mean(rows, (row) => row.drift),
    diversity: d3.mean(rows, (row) => row.diversity),
    popularity: d3.mean(rows, (row) => row.popularity)
  };
}

function allGroupMetrics() {
  return visibleModels().flatMap((model) => state.groups.flatMap((group) => currentIterations(model).map((iteration) => groupRunMetric(model, group, iteration))));
}

function focusGroup() {
  return state.groups.find((group) => group.id === state.focusGroupId) || state.groups[0];
}

function updateModelControls() {
  els.modelView.innerHTML = "";
  state.models.forEach((model, index) => {
    const option = document.createElement("option");
    option.value = model.id;
    option.textContent = `${model.runName || model.label || model.id} (${model.runIds.length} iterations)`;
    els.modelView.appendChild(option);
  });
  els.modelView.value = state.activeModelId;
  els.modelRunList.innerHTML = state.models.map((model, index) => `
    <button type="button" class="model-run-chip ${model.id === state.activeModelId ? "is-selected" : ""}" data-model-run="${model.id}">
      <span class="swatch" style="background:${index === 0 ? colors.avg : palette[index % palette.length]}"></span>
      <span><strong>${model.runName || model.label || model.id}</strong>${model.runIds.length} iterations</span>
    </button>
  `).join("");
  els.modelRunList.querySelectorAll("[data-model-run]").forEach((button) => {
    button.addEventListener("click", () => {
      state.activeModelId = button.dataset.modelRun;
      state.selectedUser = null;
      renderAll();
    });
  });
  els.compare.disabled = state.models.length < 2;
  els.compare.textContent = state.compare ? "Single model view" : "Compare models";
  els.compare.classList.toggle("is-active", state.compare);
}

function renderGroupControls() {
  const model = activeModel();
  els.groupList.innerHTML = state.groups.map((group) => `
    <div class="group-chip selectable ${group.id === state.focusGroupId ? "is-selected" : ""}" data-focus-group="${group.id}" data-group-id="${group.id}" data-linked="true" data-base-opacity="1">
      <span class="swatch" style="background:${colorForGroup(group)}"></span>
      <span><strong>${group.name}</strong>${groupLabel(group)}</span>
      <span class="member-count">${rowsForGroup(model, group).length}</span>
      ${group.id === "all" ? "<span></span>" : `<button class="tiny-button" data-remove-group="${group.id}">x</button>`}
    </div>
  `).join("");
  els.groupList.querySelectorAll("[data-focus-group]").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.focusGroupId = state.focusGroupId === chip.dataset.focusGroup ? "all" : chip.dataset.focusGroup;
      state.selectedUser = null;
      renderAll();
    });
    chip.addEventListener("mouseenter", () => setHoverGroup(chip.dataset.focusGroup));
    chip.addEventListener("mouseleave", clearHover);
  });
  els.groupList.querySelectorAll("[data-remove-group]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      state.groups = state.groups.filter((group) => group.id !== button.dataset.removeGroup);
      if (!state.groups.some((group) => group.id === state.focusGroupId)) state.focusGroupId = "all";
      renderAll();
    });
  });
}

function groupLabel(group) {
  if (group.id === "all") return "average reference";
  if (group.userIds?.length) return `${group.userIds.length} brushed users`;
  const bits = [];
  if (group.gender !== "any") bits.push(group.gender === "f" ? "female" : (group.gender === "m" ? "male" : "other gender"));
  if (group.countries.length) bits.push(group.countries.join(", "));
  if (group.ageMin !== null || group.ageMax !== null) bits.push(`${group.ageMin ?? 0}-${group.ageMax ?? "max"}`);
  return bits.join(" / ") || "all filters open";
}

function updateMetrics() {
  const model = activeModel();
  const group = focusGroup();
  const iteration = latestIteration(model);
  const metric = groupRunMetric(model, group, iteration);
  document.querySelector("#metricUsers").textContent = d3.format(",")(metric.users);
  document.querySelector("#metricRuns").textContent = d3.format(",")(model.runIds.length);
  document.querySelector("#metricNdcg").textContent = fmt(metric.ndcg);
  document.querySelector("#metricBias").textContent = fmt(metric.drift);
}

function installPanelExpanders() {
  const modal = document.querySelector("#panelModal");
  const body = document.querySelector("#panelModalBody");
  if (!modal || !body) return;
  document.querySelectorAll(".app-shell .panel").forEach((panel) => {
    const title = panel.querySelector(".panel-title");
    if (!title || title.querySelector(".panel-expand")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "panel-expand";
    button.setAttribute("aria-label", "Enlarge panel");
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      body.innerHTML = "";
      const clone = panel.cloneNode(true);
      clone.querySelectorAll(".panel-expand").forEach((node) => node.remove());
      body.appendChild(clone);
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
    });
    title.appendChild(button);
  });
  modal.querySelectorAll("[data-close-modal]").forEach((control) => {
    if (control.dataset.boundClose) return;
    control.dataset.boundClose = "true";
    control.addEventListener("click", () => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      body.innerHTML = "";
    });
  });
}

function renderTrajectory() {
  const frame = chartFrame("#trajectoryChart", { top: 22, right: 44, bottom: 46, left: 70 });
  const data = allGroupMetrics().filter((row) => row.users);
  const metricKeys = [
    { key: "drift", label: "Drift", lane: 0 },
    { key: "ndcg", label: "NDCG@10", lane: 1 },
    { key: "diversity", label: "Diversity", lane: 2 }
  ];
  const iterations = [...new Set(data.map((row) => row.iteration))].sort(d3.ascending);
  const x = d3.scalePoint().domain(iterations).range([0, frame.innerWidth]).padding(0.45);
  const lane = d3.scaleBand().domain(metricKeys.map((d) => d.key)).range([0, frame.innerHeight]).paddingInner(0.2);
  const yByMetric = new Map(metricKeys.map((metric) => [
    metric.key,
    d3.scaleLinear()
      .domain(d3.extent(data, (row) => row[metric.key])).nice()
      .range([lane(metric.key) + lane.bandwidth(), lane(metric.key)])
  ]));

  frame.g.append("g").selectAll("rect")
    .data(metricKeys)
    .join("rect")
    .attr("x", 0)
    .attr("y", (d) => lane(d.key))
    .attr("width", frame.innerWidth)
    .attr("height", lane.bandwidth())
    .attr("fill", (_, i) => i % 2 ? "#f8faf6" : "#ffffff")
    .attr("stroke", colors.line);

  metricKeys.forEach((metric) => {
    const scale = yByMetric.get(metric.key);
    const [minValue, maxValue] = scale.domain();
    const midValue = (minValue + maxValue) / 2;
    const tickValues = [...new Set([minValue, midValue, maxValue].map((value) => Number(value.toFixed(3))))];
    frame.g.append("text")
      .attr("x", 8)
      .attr("y", lane(metric.key) + 14)
      .attr("fill", colors.muted)
      .attr("font-size", 11)
      .attr("font-weight", 760)
      .text(metric.label);
    const metricAxis = d3.axisLeft(scale).tickValues(tickValues).tickFormat(d3.format(".3~f"));
    frame.g.append("g")
      .attr("class", "axis")
      .attr("transform", "translate(0,0)")
      .call(metricAxis)
      .call((g) => g.selectAll(".domain").remove())
      .call((g) => g.selectAll("line").attr("x2", 4))
      .call((g) => g.selectAll("text").attr("font-size", 10));
  });

  const line = (metric) => d3.line()
    .x((d) => x(d.iteration))
    .y((d) => yByMetric.get(metric.key)(d[metric.key]))
    .curve(d3.curveCatmullRom.alpha(0.55));

  const grouped = d3.group(data, (d) => `${d.modelId}-${d.groupId}`);
  [...grouped].forEach(([, rows]) => {
    const group = rows[0].group;
    const isFocused = state.focusGroupId === "all" || group.id === state.focusGroupId;
    metricKeys.forEach((metric) => {
      const values = rows.filter((row) => Number.isFinite(row[metric.key]));
      frame.g.append("path")
        .datum(values)
        .attr("data-linked", "true")
        .attr("data-group-id", group.id)
        .attr("data-base-opacity", group.id === "all" ? 0.94 : (isFocused ? 0.92 : 0.34))
        .attr("fill", "none")
        .attr("stroke", strokeForGroup(group))
        .attr("stroke-width", group.id === "all" ? 2.8 : (isFocused ? 3.2 : 1.8))
        .attr("stroke-opacity", 1)
        .attr("stroke-dasharray", state.compare && rows[0].modelId !== state.activeModelId ? "5 5" : null)
        .attr("d", line(metric));
    });
  });

  frame.g.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${frame.innerHeight})`)
    .call(d3.axisBottom(x).tickFormat((d) => `run ${d}`));
  addAxisLabels(frame, "model run", "metric value");

  const brush = d3.brushX()
    .extent([[0, 0], [frame.innerWidth, frame.innerHeight]])
    .on("end", (event) => {
      if (!event.selection) {
        state.iterationRange = null;
      } else {
        const [a, b] = event.selection;
        const selected = iterations.filter((iteration) => {
          const pos = x(iteration);
          return pos >= a && pos <= b;
        });
        state.iterationRange = selected.length ? [d3.min(selected), d3.max(selected)] : null;
      }
      renderAll();
    });
  frame.g.append("g").attr("class", "brush").call(brush);
  applyLinkedHover();
}

function renderGroupLens() {
  const customGroups = state.groups.filter((group) => group.id !== "all");
  const node = document.querySelector("#groupLens");
  const frame = chartFrame("#groupLens", { top: 28, right: 34, bottom: 54, left: 58 });
  const model = activeModel();
  const iteration = latestIteration(model);
  const average = groupRunMetric(model, state.groups[0], iteration);
  const data = [average, ...customGroups.map((group) => groupRunMetric(model, group, iteration))].filter((row) => row.users);
  const x = d3.scaleLinear().domain([0, d3.max([...data, average], (d) => d.drift) || 1]).nice().range([0, frame.innerWidth]);
  const y = d3.scaleLinear().domain(d3.extent([...data, average], (d) => d.ndcg)).nice().range([frame.innerHeight, 0]);
  const r = d3.scaleSqrt().domain([0, d3.max(data, (d) => d.users) || 1]).range([8, 34]);

  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(5).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g").attr("class", "axis").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).ticks(5));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(5));
  addAxisLabels(frame, "recommendation drift from training profile", "NDCG@10");

  frame.g.append("line")
    .attr("x1", x(average.drift)).attr("x2", x(average.drift))
    .attr("y1", 0).attr("y2", frame.innerHeight)
    .attr("stroke", colors.avg).attr("stroke-dasharray", "4 4").attr("opacity", 0.6);
  frame.g.append("line")
    .attr("x1", 0).attr("x2", frame.innerWidth)
    .attr("y1", y(average.ndcg)).attr("y2", y(average.ndcg))
    .attr("stroke", colors.avg).attr("stroke-dasharray", "4 4").attr("opacity", 0.6);
  frame.g.append("text")
    .attr("class", "metric-label")
    .attr("x", Math.min(frame.innerWidth - 82, x(average.drift) + 6))
    .attr("y", Math.max(12, y(average.ndcg) - 6))
    .text("average reference");

  const nodes = frame.g.selectAll("g.node").data(data).join("g")
    .attr("class", "node")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.group.id)
    .attr("data-base-opacity", (d) => d.group.id === "all" ? 0.96 : (state.focusGroupId === "all" || d.group.id === state.focusGroupId ? 0.9 : 0.34))
    .attr("transform", (d) => `translate(${x(d.drift)},${y(d.ndcg)})`)
    .on("click", (_, d) => {
      state.focusGroupId = state.focusGroupId === d.group.id ? "all" : d.group.id;
      renderAll();
    })
    .on("mouseenter", (_, d) => setHoverGroup(d.group.id))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.group.name}</strong><br>${d.users} users<br>drift ${fmt(d.drift)}<br>NDCG ${fmt(d.ndcg)}<br>diversity ${fmt(d.diversity)}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });

  nodes.append("circle")
    .attr("r", (d) => r(d.users))
    .attr("fill", (d) => colorForGroup(d.group))
    .attr("fill-opacity", (d) => d.group.id === "all" ? 0.84 : 0.78)
    .attr("stroke", (d) => d.group.id === "all" ? colors.avgInk : colors.ink)
    .attr("stroke-width", (d) => d.group.id === "all" || d.group.id === state.focusGroupId ? 2 : 0.6);

  nodes.append("text")
    .attr("x", (d) => {
      const cx = x(d.drift);
      return cx > frame.innerWidth - 90 ? -(r(d.users) + 7) : r(d.users) + 7;
    })
    .attr("y", 4)
    .attr("text-anchor", (d) => x(d.drift) > frame.innerWidth - 90 ? "end" : "start")
    .attr("fill", colors.ink)
    .attr("font-size", 11)
    .attr("font-weight", 700)
    .text((d) => d.group.name);
  applyLinkedHover();
}

function userPointColor(user) {
  return membershipColors(userGroupMemberships(user))[0];
}

function renderUserScatter() {
  const model = activeModel();
  const iteration = latestIteration(model);
  const rows = model.users.map((user) => ({ user, run: user.runs.get(iteration) })).filter((d) => d.run);
  const frame = chartFrame("#userScatter", { top: 18, right: 22, bottom: 54, left: 58 });
  const xAxis = sketchAxes.find((axis) => axis.key === state.sketchX) || sketchAxes[0];
  const yAxis = sketchAxes.find((axis) => axis.key === state.sketchY) || sketchAxes[1];
  const plotRows = rows.map((d) => ({
    ...d,
    xValue: userAxisValue(d.user, d.run, xAxis.key),
    yValue: userAxisValue(d.user, d.run, yAxis.key)
  })).filter((d) => Number.isFinite(d.xValue) && Number.isFinite(d.yValue));
  const x = d3.scaleLinear().domain(d3.extent(plotRows, (d) => d.xValue)).nice().range([0, frame.innerWidth]);
  const y = d3.scaleLinear().domain(d3.extent(plotRows, (d) => d.yValue)).nice().range([frame.innerHeight, 0]);

  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(5).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g").attr("class", "axis").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).ticks(5));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(5));
  addAxisLabels(frame, xAxis.label, yAxis.label);

  const points = frame.g.selectAll("g.user-point").data(plotRows).join("g")
    .attr("class", "user-point")
    .attr("data-linked", "true")
    .attr("data-group-ids", (d) => ["all", ...userGroupMemberships(d.user).map((group) => group.id)].join(","))
    .attr("data-base-opacity", (d) => state.brushedUserIds.has(d.user.user_id) ? 0.95 : (groupMatches(focusGroup(), d.user) ? 0.78 : 0.18))
    .attr("transform", (d) => `translate(${x(d.xValue)},${y(d.yValue)})`)
    .on("click", (_, d) => {
      state.selectedUser = state.selectedUser?.user_id === d.user.user_id ? null : d.user;
      renderUserScatter();
      renderUserPanel();
    })
    .on("mousemove", (event, d) => showTip(event, `<strong>User ${d.user.user_id}</strong><br>${d.user.country}, ${d.user.gender}, ${d.user.age}<br>${xAxis.label}: ${fmt(d.xValue)}<br>${yAxis.label}: ${fmt(d.yValue)}`))
    .on("mouseleave", hideTip);
  points.each(function(d) {
    const node = d3.select(this);
    const radius = state.brushedUserIds.has(d.user.user_id) ? 4.4 : 3.4;
    drawMembershipGlyph(node, userGroupMemberships(d.user), radius, 0.82);
    node.append("circle")
      .attr("r", radius + 0.8)
      .attr("fill", "none")
      .attr("stroke", state.selectedUser?.user_id === d.user.user_id ? colors.ink : "#fff")
      .attr("stroke-width", state.selectedUser?.user_id === d.user.user_id ? 2.3 : 0.8);
  });

  const brush = d3.brush()
    .extent([[0, 0], [frame.innerWidth, frame.innerHeight]])
    .on("end", (event) => {
      if (!event.selection) {
        state.brushedUserIds.clear();
      } else {
        const [[x0, y0], [x1, y1]] = event.selection;
        state.brushedUserIds = new Set(plotRows.filter((d) => {
          const px = x(d.xValue);
          const py = y(d.yValue);
          return px >= x0 && px <= x1 && py >= y0 && py <= y1;
        }).map((d) => d.user.user_id));
      }
      updateBrushCount();
      renderUserScatter();
    });
  frame.g.append("g").attr("class", "brush").call(brush);
  applyLinkedHover();
}

function renderArtistScatter() {
  const model = activeModel();
  const iteration = latestIteration(model);
  const artists = model.artistExposureByRun.get(iteration) || [];
  const maxExposure = d3.max(artists, (d) => d.exposure) || 1;
  const rows = artists.filter((d) => d.exposure > 0).sort((a, b) => d3.descending(a.exposure, b.exposure)).slice(0, 420);
  const frame = chartFrame("#artistScatter", { top: 18, right: 20, bottom: 50, left: 60 });
  const positiveTrain = rows.map((d) => Math.max(0.0001, d.trainPopularity)).filter((d) => d > 0);
  const positiveExposure = rows.map((d) => Math.max(0.0001, d.exposure)).filter((d) => d > 0);
  const xDomain = d3.extent(positiveTrain);
  const yDomain = d3.extent(positiveExposure);
  if (xDomain[0] === xDomain[1]) xDomain[0] /= 10;
  if (yDomain[0] === yDomain[1]) yDomain[0] /= 10;
  const x = d3.scaleLog().domain(xDomain).range([0, frame.innerWidth]);
  const y = d3.scaleLog().domain(yDomain).range([frame.innerHeight, 0]);
  const tickFormat = (value) => d3.format(value < 0.01 ? ".4~f" : ".3~f")(value);
  const compactLogTicks = (domain) => {
    const [min, max] = domain;
    const middle = Math.sqrt(min * max);
    return [...new Set([min, middle, max].map((value) => Number(value.toPrecision(4))))];
  };
  const xTicks = compactLogTicks(xDomain);
  const yTicks = compactLogTicks(yDomain);

  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).tickValues(yTicks).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g").attr("class", "grid").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).tickValues(xTicks).tickSize(-frame.innerHeight).tickFormat(""));
  frame.g.append("g").attr("class", "axis").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).tickValues(xTicks).tickFormat(tickFormat));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickValues(yTicks).tickFormat(tickFormat));
  addAxisLabels(frame, "training popularity (log scale)", "recommendation exposure (log scale)");
  const providerPoints = frame.g.selectAll("g.provider-point").data(rows).join("g")
    .attr("class", "provider-point")
    .attr("data-linked", "true")
    .attr("data-provider-label", (d) => d.artist)
    .attr("data-group-ids", (d) => providerGroupMemberships(d).map((group) => group.id).join(","))
    .attr("data-base-opacity", 0.86)
    .attr("transform", (d) => `translate(${x(Math.max(0.0001, d.trainPopularity))},${y(Math.max(0.0001, d.exposure))})`)
    .on("mouseenter", (_, d) => setHoverProvider(d.artist))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.artist}</strong><br>${d.country}, ${d.gender}<br>exposure ${fmt(d.exposure)}<br>train popularity ${fmt(d.trainPopularity, 5)}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  providerPoints.each(function(d) {
    const radius = 3 + 6 * (d.exposure / maxExposure);
    const node = d3.select(this);
    drawMembershipGlyph(node, providerGroupMemberships(d), radius, 0.72);
    node.append("circle")
      .attr("r", radius + 0.7)
      .attr("fill", "none")
      .attr("stroke", "#fff")
      .attr("stroke-width", 0.8);
  });
  const labelRows = rows.slice(0, 10);
  frame.g.selectAll("text.provider-label").data(labelRows).join("text")
    .attr("class", "provider-label")
    .attr("data-linked", "true")
    .attr("data-provider-label", (d) => d.artist)
    .attr("data-group-ids", (d) => providerGroupMemberships(d).map((group) => group.id).join(","))
    .attr("data-base-opacity", 1)
    .attr("x", (d) => x(Math.max(0.0001, d.trainPopularity)) + 6)
    .attr("y", (d) => y(Math.max(0.0001, d.exposure)) - 5)
    .attr("fill", labelColorForProvider)
    .attr("font-size", 9)
    .attr("font-weight", 720)
    .attr("pointer-events", "all")
    .style("cursor", "pointer")
    .text((d) => d.artist.length > 15 ? `${d.artist.slice(0, 14)}.` : d.artist)
    .on("mouseenter", (_, d) => setHoverProvider(d.artist))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.artist}</strong><br>${d.country}, ${d.gender}<br>exposure ${fmt(d.exposure)}<br>train popularity ${fmt(d.trainPopularity, 5)}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  applyLinkedHover();
}

function renderProviderGlyphs() {
  const model = activeModel();
  const iteration = latestIteration(model);
  const groups = state.groups;
  const rankedByGroup = new Map(groups.map((group) => {
    const ranked = [...groupTopExposure(model, group, iteration, 10, "artist").values()]
      .sort((a, b) => d3.descending(a.exposure, b.exposure))
      .slice(0, 10)
      .map((item, index) => ({ ...item, rank: index + 1, group }));
    return [group.id, ranked];
  }));
  const artistRows = new Map();
  groups.forEach((group) => {
    (rankedByGroup.get(group.id) || []).forEach((item) => {
      if (!artistRows.has(item.label)) {
        artistRows.set(item.label, {
          label: item.label,
          country: item.country,
          gender: item.gender,
          total: 0,
          groups: new Map()
        });
      }
      const row = artistRows.get(item.label);
      row.total += item.exposure;
      row.groups.set(group.id, item);
    });
  });
  const artists = [...artistRows.values()]
    .sort((a, b) => d3.descending(a.groups.size, b.groups.size) || d3.ascending(
      a.groups.get("all")?.rank ?? 99,
      b.groups.get("all")?.rank ?? 99
    ) || d3.descending(a.total, b.total))
    .slice(0, 24);
  if (!artists.length) {
    document.querySelector("#providerGlyphs").innerHTML = `<div class="empty-state">No top-10 artists available for the current run.</div>`;
    return;
  }
  const frame = chartFrame("#providerGlyphs", { top: 8, right: 10, bottom: 68, left: 76 });
  const x = d3.scaleBand().domain(artists.map((d) => d.label)).range([0, frame.innerWidth]).padding(0.15);
  const y = d3.scaleBand().domain(groups.map((d) => d.id)).range([0, frame.innerHeight]).padding(0.22);
  const shortLabel = (label) => label.length > 13 ? `${label.slice(0, 12)}.` : label;

  frame.g.append("g").attr("class", "grid")
    .selectAll("line.rank-column")
    .data(artists)
    .join("line")
    .attr("x1", (d) => x(d.label) + x.bandwidth() / 2)
    .attr("x2", (d) => x(d.label) + x.bandwidth() / 2)
    .attr("y1", 0)
    .attr("y2", frame.innerHeight)
    .attr("stroke", colors.line)
    .attr("stroke-opacity", 0.55);
  frame.g.append("g").attr("class", "grid")
    .selectAll("line.rank-row")
    .data(groups)
    .join("line")
    .attr("x1", 0)
    .attr("x2", frame.innerWidth)
    .attr("y1", (d) => y(d.id) + y.bandwidth() / 2)
    .attr("y2", (d) => y(d.id) + y.bandwidth() / 2)
    .attr("stroke", colors.line)
    .attr("stroke-opacity", 0.75);
  frame.g.append("g")
    .attr("class", "axis")
    .call(d3.axisLeft(y).tickSize(0).tickFormat((id) => groups.find((group) => group.id === id)?.name || id))
    .selectAll("text")
    .attr("class", "linked-label")
    .attr("data-linked", "true")
    .attr("data-group-id", (id) => id)
    .attr("data-base-opacity", 1)
    .style("fill", (id) => strokeForGroup(groups.find((group) => group.id === id) || state.groups[0]))
    .on("mouseenter", (_, id) => setHoverGroup(id))
    .on("mouseleave", clearHover);
  frame.g.append("g")
    .attr("class", "axis artist-tick")
    .attr("transform", `translate(0,${frame.innerHeight})`)
    .call(d3.axisBottom(x).tickSize(0).tickFormat(shortLabel))
    .selectAll("text")
    .attr("class", "linked-label")
    .attr("data-linked", "true")
    .attr("data-provider-label", (label) => label)
    .attr("data-group-ids", (label) => providerGroupMemberships(artists.find((artist) => artist.label === label) || {}).map((group) => group.id).join(","))
    .attr("data-base-opacity", 1)
    .style("fill", (label) => labelColorForProvider(artists.find((artist) => artist.label === label) || {}))
    .attr("text-anchor", "end")
    .attr("dx", "-0.45em")
    .attr("dy", "0.15em")
    .attr("transform", "rotate(-68)")
    .on("mouseenter", (_, label) => setHoverProvider(label))
    .on("mouseleave", clearHover);
  frame.g.selectAll(".domain").remove();

  const cells = groups.flatMap((group) => artists.map((artist) => ({
    group,
    artist,
    match: artist.groups.get(group.id)
  }))).filter((cell) => cell.match);
  const nodes = frame.g.selectAll("g.rank-cell").data(cells).join("g")
    .attr("class", "rank-cell")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.group.id)
    .attr("data-provider-label", (d) => d.artist.label)
    .attr("data-base-opacity", 1)
    .attr("transform", (d) => `translate(${x(d.artist.label) + x.bandwidth() / 2},${y(d.group.id) + y.bandwidth() / 2})`)
    .on("mouseenter", (_, d) => {
      state.hoverGroupId = d.group.id;
      state.hoverProviderLabel = d.artist.label;
      applyLinkedHover();
    })
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.artist.label}</strong><br>${d.group.name}: rank ${d.match.rank}<br>${d.match.country}, exposure ${fmt(d.match.exposure)}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  nodes.append("circle")
    .attr("class", "provider-rank-node")
    .attr("r", Math.max(6, Math.min(10, x.bandwidth() * 0.38, y.bandwidth() * 0.38)))
    .attr("fill", (d) => colorForGroup(d.group))
    .attr("fill-opacity", (d) => d.group.id === "all" ? 0.78 : 0.86)
    .attr("stroke", colors.ink)
    .attr("stroke-width", (d) => d.group.id === state.focusGroupId ? 1.8 : 0.6);
  nodes.append("text")
    .attr("class", "rank-cell-label")
    .attr("text-anchor", "middle")
    .attr("dominant-baseline", "central")
    .text((d) => d.match.rank);
  addAxisLabels(frame, "artist in top-10 union", "group");
  applyLinkedHover();
}

function groupTopExposure(model, group, iteration, rankLimit = 10, mode = "artist") {
  const exposure = new Map();
  rowsForGroup(model, group).forEach((user) => {
    const run = user.runs.get(iteration);
    (run?.topItems || []).forEach((item) => {
      if (!item.track || num(item.rank) > rankLimit) return;
      const title = item.track.title || `item ${item.track.track_id}`;
      const artist = item.track.artist || "unknown artist";
      const key = mode === "song" ? `${title} - ${artist}` : artist;
      if (!exposure.has(key)) {
        exposure.set(key, {
          label: key,
          artist,
          title,
          country: item.track.country,
          gender: item.track.gender,
          exposure: 0,
          songs: new Set()
        });
      }
      const record = exposure.get(key);
      record.exposure += item.exposure;
      record.songs.add(title);
    });
  });
  return exposure;
}

function renderSetOverlap() {
  const customGroups = state.groups.filter((group) => group.id !== "all");
  const node = document.querySelector("#setOverlap");
  if (customGroups.length < 1) {
    node.innerHTML = `<div class="empty-state">Create a group to compare its top-10 recommendations against the average reference.</div>`;
    return;
  }
  const model = activeModel();
  const iteration = latestIteration(model);
  const mode = state.overlapMode || "artist";
  const modeLabel = mode === "song" ? "song" : "artist";
  const groups = [state.groups[0], ...customGroups];
  const groupMaps = new Map(groups.map((group) => [group.id, groupTopExposure(model, group, iteration, 10, mode)]));
  const itemRows = new Map();
  groups.forEach((group) => {
    const top = [...groupMaps.get(group.id).values()]
      .sort((a, b) => d3.descending(a.exposure, b.exposure))
      .slice(0, 10);
    top.forEach((item) => {
      if (!itemRows.has(item.label)) {
        itemRows.set(item.label, {
          label: item.label,
          artist: item.artist,
          title: item.title,
          country: item.country,
          gender: item.gender,
          groups: new Map(),
          total: 0,
          maxExposure: 0
        });
      }
      const row = itemRows.get(item.label);
      row.groups.set(group.id, item.exposure);
      row.total += item.exposure;
      row.maxExposure = Math.max(row.maxExposure, item.exposure);
    });
  });
  const rows = [...itemRows.values()]
    .sort((a, b) => d3.descending(a.maxExposure, b.maxExposure) || d3.descending(a.total, b.total))
    .slice(0, 16);
  if (!rows.length) {
    node.innerHTML = `<div class="empty-state">No top-10 ${modeLabel} overlap for the current groups.</div>`;
    return;
  }
  const frame = chartFrame("#setOverlap", { top: 16, right: 90, bottom: 72, left: 82 });
  const summaryWidth = 72;
  const plotWidth = Math.max(120, frame.innerWidth - summaryWidth - 18);
  const x = d3.scaleBand().domain(rows.map((d) => d.label)).range([0, plotWidth]).padding(0.16);
  const y = d3.scaleBand().domain(groups.map((d) => d.id)).range([0, frame.innerHeight]).padding(0.24);
  const maxExposure = d3.max(rows, (row) => d3.max(groups, (group) => row.groups.get(group.id) || 0)) || 1;
  const radius = d3.scaleSqrt().domain([0, maxExposure]).range([2.2, Math.min(11, x.bandwidth() * 0.45, y.bandwidth() * 0.45)]);
  const groupTotals = groups.map((group) => ({
    group,
    value: d3.sum(rows, (row) => row.groups.get(group.id) || 0)
  }));
  const bar = d3.scaleLinear().domain([0, d3.max(groupTotals, (d) => d.value) || 1]).range([0, summaryWidth - 14]);

  frame.g.append("g").attr("class", "grid")
    .selectAll("line.overlap-row")
    .data(groups)
    .join("line")
    .attr("x1", 0)
    .attr("x2", plotWidth)
    .attr("y1", (d) => y(d.id) + y.bandwidth() / 2)
    .attr("y2", (d) => y(d.id) + y.bandwidth() / 2)
    .attr("stroke", colors.line)
    .attr("stroke-opacity", 0.65);
  frame.g.append("g").attr("class", "grid")
    .selectAll("line.overlap-column")
    .data(rows)
    .join("line")
    .attr("x1", (d) => x(d.label) + x.bandwidth() / 2)
    .attr("x2", (d) => x(d.label) + x.bandwidth() / 2)
    .attr("y1", 0)
    .attr("y2", frame.innerHeight)
    .attr("stroke", colors.line)
    .attr("stroke-opacity", 0.36);

  frame.g.append("g").attr("class", "axis")
    .call(d3.axisLeft(y).tickSize(0).tickFormat((id) => groups.find((group) => group.id === id)?.name || id))
    .selectAll("text")
    .attr("class", "linked-label")
    .attr("data-linked", "true")
    .attr("data-group-id", (id) => id)
    .attr("data-base-opacity", 1)
    .style("fill", (id) => strokeForGroup(groups.find((group) => group.id === id) || state.groups[0]))
    .on("mouseenter", (_, id) => setHoverGroup(id))
    .on("mouseleave", clearHover);
  frame.g.append("g")
    .attr("class", "axis artist-tick")
    .attr("transform", `translate(0,${frame.innerHeight})`)
    .call(d3.axisBottom(x).tickSize(0).tickFormat((label) => label.length > 13 ? `${label.slice(0, 12)}.` : label))
    .selectAll("text")
    .attr("class", "linked-label")
    .attr("data-linked", "true")
    .attr("data-provider-label", (label) => label)
    .attr("data-group-ids", (label) => providerGroupMemberships(rows.find((row) => row.label === label) || {}).map((group) => group.id).join(","))
    .attr("data-base-opacity", 1)
    .style("fill", (label) => labelColorForProvider(rows.find((row) => row.label === label) || {}))
    .attr("text-anchor", "end")
    .attr("dx", "-0.45em")
    .attr("dy", "0.12em")
    .attr("transform", "rotate(-68)")
    .on("mouseenter", (_, label) => setHoverProvider(label))
    .on("mouseleave", clearHover);
  frame.g.selectAll(".domain").remove();

  const dots = groups.flatMap((group) => rows.map((row) => ({
    row,
    group,
    value: row.groups.get(group.id) || 0,
    present: row.groups.has(group.id)
  })));
  frame.g.selectAll("circle.overlap-dot").data(dots).join("circle")
    .attr("class", "overlap-dot")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.group.id)
    .attr("data-provider-label", (d) => d.row.label)
    .attr("data-base-opacity", (d) => d.present ? 0.88 : 0.18)
    .attr("cx", (d) => x(d.row.label) + x.bandwidth() / 2)
    .attr("cy", (d) => y(d.group.id) + y.bandwidth() / 2)
    .attr("r", (d) => d.present ? radius(d.value) : 2)
    .attr("fill", (d) => d.present ? colorForGroup(d.group) : colors.pale)
    .attr("stroke", colors.line)
    .on("mouseenter", (_, d) => {
      state.hoverGroupId = d.group.id;
      state.hoverProviderLabel = d.row.label;
      applyLinkedHover();
    })
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.row.label}</strong><br>${d.group.name}: ${d.present ? fmt(d.value) : "not top-10"}<br>${d.row.country}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });

  const summaryX = plotWidth + 18;
  frame.g.append("line")
    .attr("x1", summaryX)
    .attr("x2", summaryX)
    .attr("y1", 0)
    .attr("y2", frame.innerHeight)
    .attr("stroke", colors.line);
  frame.g.selectAll("rect.exposure-summary").data(groupTotals).join("rect")
    .attr("class", "exposure-summary")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.group.id)
    .attr("data-base-opacity", 0.82)
    .attr("x", summaryX + 8)
    .attr("y", (d) => y(d.group.id) + y.bandwidth() / 2 - 4)
    .attr("width", (d) => bar(d.value))
    .attr("height", 8)
    .attr("rx", 4)
    .attr("fill", (d) => colorForGroup(d.group))
    .on("mouseenter", (_, d) => setHoverGroup(d.group.id))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.group.name}</strong><br>summed top exposure ${fmt(d.value)}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  frame.g.selectAll("text.summary-value").data(groupTotals).join("text")
    .attr("class", "summary-value")
    .attr("x", (d) => summaryX + 12 + bar(d.value))
    .attr("y", (d) => y(d.group.id) + y.bandwidth() / 2 + 3)
    .attr("fill", colors.muted)
    .attr("font-size", 8)
    .attr("font-weight", 700)
    .text((d) => fmt(d.value, 1));
  frame.g.append("text")
    .attr("class", "axis-label")
    .attr("x", plotWidth)
    .attr("y", frame.innerHeight + frame.margin.bottom - 5)
    .attr("text-anchor", "end")
    .text(`${modeLabel} ranked by highest group exposure`);
  frame.g.append("text")
    .attr("class", "axis-label")
    .attr("x", summaryX + 8)
    .attr("y", frame.innerHeight + frame.margin.bottom - 5)
    .text("summed exposure");
  applyLinkedHover();
}

function renderGroupBars() {
  const customGroups = state.groups.filter((group) => group.id !== "all");
  const node = document.querySelector("#groupBars");
  if (customGroups.length < 2) {
    node.innerHTML = `<div class="empty-state">Create at least two groups to compare group bars. The average reference will be added automatically.</div>`;
    return;
  }
  const model = activeModel();
  const iteration = latestIteration(model);
  const groups = [state.groups[0], ...customGroups];
  const data = groups.map((group) => groupRunMetric(model, group, iteration));
  const frame = chartFrame("#groupBars", { top: 26, right: 20, bottom: 52, left: 52 });
  const metrics = [
    { key: "ndcg", label: "NDCG@10", format: (v) => fmt(v) },
    { key: "drift", label: "drift", format: (v) => fmt(v) },
    { key: "diversity", label: "country diversity", format: (v) => fmt(v) }
  ];
  const x0 = d3.scaleBand().domain(metrics.map((d) => d.key)).range([0, frame.innerWidth]).padding(0.18);
  const x1 = d3.scaleBand().domain(data.map((d) => d.group.id)).range([0, x0.bandwidth()]).padding(0.08);
  const y = d3.scaleLinear().domain([0, d3.max(data, (row) => d3.max(metrics, (metric) => row[metric.key])) || 1]).nice().range([frame.innerHeight, 0]);
  const rows = metrics.flatMap((metric) => data.map((groupRow) => ({ ...groupRow, metric, value: groupRow[metric.key] })));

  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(5).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g").attr("class", "axis").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x0).tickFormat((key) => metrics.find((metric) => metric.key === key).label));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(5));
  addAxisLabels(frame, "metric", "metric value");

  frame.g.selectAll("rect.group-bar").data(rows).join("rect")
    .attr("class", "group-bar")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.group.id)
    .attr("data-base-opacity", (d) => d.group.id === "all" ? 0.76 : 0.84)
    .attr("x", (d) => x0(d.metric.key) + x1(d.group.id))
    .attr("y", (d) => y(d.value))
    .attr("width", x1.bandwidth())
    .attr("height", (d) => frame.innerHeight - y(d.value))
    .attr("rx", 3)
    .attr("fill", (d) => colorForGroup(d.group))
    .on("mouseenter", (_, d) => setHoverGroup(d.group.id))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.group.name}</strong><br>${d.metric.label}: ${d.metric.format(d.value)}<br>${d.users} users`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });

  const legend = frame.svg.append("g").attr("transform", `translate(${frame.margin.left + 4},${frame.margin.top - 10})`);
  data.forEach((d, i) => {
    const xPos = i * 118;
    legend.append("rect").attr("x", xPos).attr("y", -8).attr("width", 10).attr("height", 10).attr("rx", 2).attr("fill", colorForGroup(d.group)).attr("opacity", d.group.id === "all" ? 0.72 : 0.82);
    legend.append("text").attr("x", xPos + 14).attr("y", 1).attr("fill", colors.muted).attr("font-size", 10).text(`${d.group.name} (${d.users})`);
  });
  applyLinkedHover();
}

function renderUserPanel() {
  const model = activeModel();
  const iteration = latestIteration(model);
  const user = state.selectedUser || rowsForGroup(model, focusGroup())[0];
  if (!user) {
    document.querySelector("#userPanel").innerHTML = `<div class="empty-state">No users match the focused group.</div>`;
    return;
  }
  state.selectedUser = user;
  const run = user.runs.get(iteration);
  const songs = (run?.topItems || []).slice(0, 10);
  const userMemberships = userGroupMemberships(user);
  const userColors = membershipColors(userMemberships);
  const userBg = stripedBackground(userColors, colors.avg);
  document.querySelector("#selectedUserLabel").textContent = `user ${user.user_id}`;
  document.querySelector("#userPanel").innerHTML = `
    <div class="user-card" style="--user-bg:${userBg}">
      <div><strong>${fmt(run?.ndcg)}</strong>NDCG@10</div>
      <div><strong>${fmt(run?.drift)}</strong>drift</div>
      <div><strong>${fmt(run?.diversity)}</strong>diversity</div>
    </div>
    <div>${user.country}, ${user.gender}, age ${user.age}. Training popularity ${fmt(user.trainPopularity, 5)}.</div>
    <div class="song-list">
      ${songs.map((song) => `
        <div class="song-row" style="--provider-bg:${pieBackground(membershipColors(providerGroupMemberships(song.track || {})), "#fbfcfa")}">
          <span>#${song.rank}</span>
          <span>${song.track?.artist || "unknown"}</span>
          <span>${song.track?.country || "-"} / ${song.track?.gender || "-"}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderAll() {
  if (!state.models.length) return;
  updateModelControls();
  renderGroupControls();
  updateMetrics();
  renderTrajectory();
  renderGroupLens();
  renderUserScatter();
  renderArtistScatter();
  renderProviderGlyphs();
  renderGroupBars();
  renderSetOverlap();
  renderUserPanel();
}

function addGroupFromControls() {
  const name = els.groupName.value.trim() || `Group ${state.groups.length}`;
  const id = `g-${Date.now()}`;
  const countries = parseCountries(els.groupCountry.value);
  const ageMin = els.groupAgeMin.value === "" ? null : num(els.groupAgeMin.value);
  const ageMax = els.groupAgeMax.value === "" ? null : num(els.groupAgeMax.value);
  state.groups.push({
    id,
    name,
    color: els.groupColor.value || palette[state.groups.length % palette.length],
    gender: els.groupGender.value,
    countries,
    ageMin,
    ageMax
  });
  state.focusGroupId = id;
  els.groupName.value = `Group ${state.groups.length}`;
  els.groupColor.value = palette[state.groups.length % palette.length];
  els.groupGender.value = "any";
  els.groupCountry.value = "";
  els.groupAgeMin.value = "";
  els.groupAgeMax.value = "";
  renderAll();
}

function addBrushedGroupFromSketch() {
  if (!state.brushedUserIds.size) return;
  const name = els.groupName.value.trim() || `Brushed group ${state.groups.length}`;
  const id = `g-${Date.now()}`;
  state.groups.push({
    id,
    name,
    color: els.groupColor.value || palette[state.groups.length % palette.length],
    gender: "any",
    countries: [],
    ageMin: null,
    ageMax: null,
    userIds: [...state.brushedUserIds]
  });
  state.focusGroupId = id;
  state.brushedUserIds.clear();
  els.groupName.value = `Group ${state.groups.length}`;
  els.groupColor.value = palette[state.groups.length % palette.length];
  updateBrushCount();
  renderAll();
}

function initializeSketchControls() {
  [els.sketchX, els.sketchY].forEach((select) => {
    select.innerHTML = sketchAxes.map((axis) => `<option value="${axis.key}">${axis.label}</option>`).join("");
  });
  els.sketchX.value = state.sketchX;
  els.sketchY.value = state.sketchY;
}

async function boot() {
  const config = await VistaApi.loadConfig();
  applyRuntimeConfig(config);
  state.experiment = await VistaApi.loadExperiment(els.dataset.value);
  state.models = prepareModels(state.experiment.models);
  buildCountryOptions(state.models);
  state.activeModelId = state.models[0]?.id;
  state.groups = [{ id: "all", name: "Average", color: colors.avg, gender: "any", countries: [], ageMin: null, ageMax: null }];
  initializeSketchControls();
  updateRangeLabels();
  updateBrushCount();
  installPanelExpanders();
  els.apiStatus.textContent = state.experiment.source === "api" ? "api connected" : "sample data";
  renderAll();
}

els.modelView.addEventListener("change", () => {
  state.activeModelId = els.modelView.value;
  state.selectedUser = null;
  renderAll();
});

els.dataset.addEventListener("change", async () => {
  els.apiStatus.textContent = "loading...";
  state.experiment = await VistaApi.loadExperiment(els.dataset.value);
  state.models = prepareModels(state.experiment.models);
  buildCountryOptions(state.models);
  state.activeModelId = state.models[0]?.id;
  state.compare = false;
  state.selectedUser = null;
  els.apiStatus.textContent = state.experiment.source === "api" ? "api connected" : "sample data";
  renderAll();
});

els.compare.addEventListener("click", () => {
  state.compare = !state.compare;
  renderAll();
});

els.addGroup.addEventListener("click", addGroupFromControls);
els.addBrushedGroup.addEventListener("click", addBrushedGroupFromSketch);
els.groupCountry.addEventListener("input", renderCountrySuggestions);
els.sketchX.addEventListener("change", () => {
  state.sketchX = els.sketchX.value;
  state.brushedUserIds.clear();
  updateBrushCount();
  renderUserScatter();
});
els.sketchY.addEventListener("change", () => {
  state.sketchY = els.sketchY.value;
  state.brushedUserIds.clear();
  updateBrushCount();
  renderUserScatter();
});
els.overlapMode.addEventListener("change", () => {
  state.overlapMode = els.overlapMode.value;
  renderSetOverlap();
});

[els.exposureWeight, els.accuracyWeight, els.popularityWeight].forEach((input) => {
  input.addEventListener("input", () => {
    updateRangeLabels();
    els.interventionName.value = els.interventionName.value || "Intervention";
  });
});

els.runLoop.addEventListener("click", async () => {
  els.runLoop.disabled = true;
  els.runLoop.textContent = "Creating...";
  try {
    const payload = await VistaApi.runLoop({
      n: num(els.runs.value, 1),
      dataset: els.dataset.value,
      model: els.model.value,
      choice_model: els.choiceModel.value,
      config: els.configFile.value,
      artists_to_exclude: parseArtistsToExclude(els.artistsExclude.value)
    });
    if (payload.models) {
      const returnedIds = new Set(payload.models.map((model) => model.id || model.label));
      const existingIds = new Set((state.experiment?.models || []).map((model) => model.id || model.label));
      const isSingleNewModel = payload.models.length === 1 && !existingIds.has([...returnedIds][0]);
      state.experiment = isSingleNewModel
        ? { ...payload, models: [...state.experiment.models, payload.models[0]] }
        : payload;
    } else {
      state.experiment = await VistaApi.loadExperiment(els.dataset.value);
    }
    state.models = prepareModels(state.experiment.models);
    state.activeModelId = state.models[state.models.length - 1]?.id || state.activeModelId;
    state.compare = state.models.length > 1;
    els.apiStatus.textContent = "api connected";
    renderAll();
  } catch (error) {
    els.apiStatus.textContent = "api unavailable";
    alert(`The recommender backend did not create a model run yet.\n\nExpected POST dictionary:\n{ n, dataset, model, choice_model, config, artists_to_exclude }\n\n${error.message}`);
  } finally {
    els.runLoop.disabled = false;
    els.runLoop.textContent = "Create model run";
  }
});

els.touchBackend.addEventListener("click", async () => {
  els.touchBackend.disabled = true;
  els.touchBackend.textContent = "Touching...";
  try {
    const result = await VistaApi.touchBackend();
    els.apiStatus.textContent = result.ok ? "backend reachable" : "backend unavailable";
    alert(`Backend touch ${result.ok ? "succeeded" : "failed"}\n${result.backendBaseUrl || ""}\nstatus: ${result.status ?? "unknown"}`);
  } catch (error) {
    els.apiStatus.textContent = "backend unavailable";
    alert(`Backend touch failed.\n\n${error.message}`);
  } finally {
    els.touchBackend.disabled = false;
    els.touchBackend.textContent = "Touch backend";
  }
});

window.addEventListener("resize", () => {
  clearTimeout(window.__vistaResize);
  window.__vistaResize = setTimeout(renderAll, 120);
});

boot().catch((error) => {
  document.body.innerHTML = `<pre style="padding:24px;color:#b35a4a">${error.stack || error.message}</pre>`;
});
