const state = {
  experiment: null,
  models: [],
  activeModelId: null,
  compare: false,
  runControlOpen: false,
  groups: [],
  userGroups: [],
  focusGroupId: "all",
  focusUserGroupId: "all-users",
  iterationRange: null,
  selectedIteration: null,
  selectedUser: null,
  selectedArtistKeys: new Set(),
  countryOptions: [],
  brushedUserIds: new Set(),
  sketchX: "ndcg",
  sketchY: "drift",
  overlapMode: "artist",
  hoverGroupId: null,
  hoverUserGroupId: null,
  hoverProviderLabel: null,
  showExtendedArtistGenders: false,
  atlasOrder: "salience",
  atlasGrouping: "region",
  atlasX: "country",
  atlasY: "gender",
  atlasRelativeEncoding: true,
  trajectoryMode: "bias",
  userEvolutionMode: "exposure",
  targetDistribution: "training",
  userPlotX: "popularityBias",
  userPlotY: "ndcg",
  tourOpen: false,
  tourStep: 0,
  pendingRunCounter: 0,
  runControlAnchor: null,
  excludedArtists: []
};

const palette = ["#0072B2", "#D55E00", "#009E73", "#CC79A7", "#E69F00", "#56B4E9", "#785EF0"];
const colors = { ink: "#1f2528", muted: "#667075", line: "#d8ddd7", avg: "#c3cac5", avgInk: "#77827b", pale: "#eef0ec", paper: "#fbfcfa", blue: "#2f6f9f", red: "#b35a4a" };
const countryNames = {
  AM: "Armenia", AQ: "Antarctica", AR: "Argentina", AT: "Austria", AU: "Australia", AZ: "Azerbaijan",
  BA: "Bosnia and Herzegovina", BB: "Barbados", BE: "Belgium", BG: "Bulgaria", BR: "Brazil",
  BS: "Bahamas", BY: "Belarus", CA: "Canada", CH: "Switzerland", CL: "Chile", CN: "China",
  CO: "Colombia", CR: "Costa Rica", CU: "Cuba", CV: "Cape Verde", CZ: "Czechia", DE: "Germany",
  DK: "Denmark", DZ: "Algeria", EE: "Estonia", ES: "Spain", FI: "Finland", FR: "France",
  GE: "Georgia", GH: "Ghana", GR: "Greece", HK: "Hong Kong", HR: "Croatia", HU: "Hungary",
  ID: "Indonesia", IE: "Ireland", IL: "Israel", IN: "India", IR: "Iran", IS: "Iceland",
  IT: "Italy", JM: "Jamaica", JP: "Japan", KE: "Kenya", KR: "South Korea", LT: "Lithuania",
  LV: "Latvia", MC: "Monaco", MK: "North Macedonia", MT: "Malta", MX: "Mexico", MY: "Malaysia",
  NG: "Nigeria", NL: "Netherlands", NO: "Norway", NP: "Nepal", NU: "Niue", NZ: "New Zealand",
  OM: "Oman", PE: "Peru", PH: "Philippines", PL: "Poland", PS: "Palestine", PT: "Portugal",
  PY: "Paraguay", RO: "Romania", RS: "Serbia", RU: "Russia", SE: "Sweden", SG: "Singapore",
  SI: "Slovenia", SK: "Slovakia", SN: "Senegal", SV: "El Salvador", SY: "Syria", TR: "Turkey",
  UA: "Ukraine", UK: "United Kingdom", US: "United States", UY: "Uruguay", UZ: "Uzbekistan",
  VA: "Vatican City", VE: "Venezuela", VN: "Vietnam", ZA: "South Africa"
};
const countryAliases = {
  SP: "ES", SPAIN: "ES",
  ENGLAND: "UK", BRITAIN: "UK", "GREAT BRITAIN": "UK", "UNITED KINGDOM": "UK", GB: "UK", GBR: "UK",
  USA: "US", AMERICA: "US", "UNITED STATES": "US", "UNITED STATES OF AMERICA": "US", US: "US"
};
Object.entries(countryNames).forEach(([code, name]) => {
  countryAliases[String(name).toUpperCase()] = code;
});
const countryRegions = {
  AR: "Americas", BB: "Americas", BR: "Americas", BS: "Americas", CA: "Americas", CL: "Americas", CO: "Americas", CR: "Americas", CU: "Americas", JM: "Americas", MX: "Americas", PE: "Americas", PY: "Americas", SV: "Americas", US: "Americas", UY: "Americas", VE: "Americas",
  AT: "Europe", BA: "Europe", BE: "Europe", BG: "Europe", BY: "Europe", CH: "Europe", CZ: "Europe", DE: "Europe", DK: "Europe", EE: "Europe", ES: "Europe", FI: "Europe", FR: "Europe", GR: "Europe", HR: "Europe", HU: "Europe", IE: "Europe", IS: "Europe", IT: "Europe", LT: "Europe", LV: "Europe", MC: "Europe", MK: "Europe", MT: "Europe", NL: "Europe", NO: "Europe", PL: "Europe", PT: "Europe", RO: "Europe", RS: "Europe", RU: "Europe", SE: "Europe", SI: "Europe", SK: "Europe", UA: "Europe", UK: "Europe", VA: "Europe",
  AM: "Asia", AZ: "Asia", CN: "Asia", GE: "Asia", HK: "Asia", ID: "Asia", IL: "Asia", IN: "Asia", IR: "Asia", JP: "Asia", KR: "Asia", MY: "Asia", NP: "Asia", OM: "Asia", PH: "Asia", PS: "Asia", SG: "Asia", SY: "Asia", TR: "Asia", UZ: "Asia", VN: "Asia",
  CV: "Africa", DZ: "Africa", GH: "Africa", KE: "Africa", NG: "Africa", SN: "Africa", ZA: "Africa",
  AU: "Oceania", NU: "Oceania", NZ: "Oceania",
  AQ: "Other regions"
};
function countryCode(value) {
  const code = String(value || "").trim().toUpperCase();
  return countryAliases[code] || code;
}

function countryLabel(value) {
  const code = countryCode(value);
  if (!code || code === "UNKNOWN") return "unknown country";
  return countryNames[code] || code;
}

function countryRegion(value) {
  return countryRegions[countryCode(value)] || "Other regions";
}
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
  modelTabs: document.querySelector("#modelTabs"),
  runControlDrawer: document.querySelector("#runControlDrawer"),
  closeRunControl: document.querySelector("#closeRunControlButton"),
  modelRunList: document.querySelector("#modelRunList"),
  runs: document.querySelector("#iterationInput"),
  model: document.querySelector("#modelSelect"),
  choiceModel: document.querySelector("#choiceModelSelect"),
  configFile: document.querySelector("#configFileSelect"),
  artistsExclude: document.querySelector("#artistsExcludeInput"),
  artistsExcludeChips: document.querySelector("#artistsExcludeChips"),
  clearExcludedArtists: document.querySelector("#clearExcludedArtistsButton"),
  exportConfig: document.querySelector("#exportConfigButton"),
  importConfig: document.querySelector("#importConfigInput"),
  runLoop: document.querySelector("#runLoopButton"),
  backendDiagnostic: document.querySelector("#backendDiagnostic"),
  activeSummary: document.querySelector("#activeSummary"),
  groupName: document.querySelector("#groupNameInput"),
  groupGender: document.querySelector("#groupGenderSelect"),
  groupPopularity: document.querySelector("#groupPopularitySelect"),
  groupContinent: document.querySelector("#groupContinentSelect"),
  groupColor: document.querySelector("#groupColorInput"),
  groupCountry: document.querySelector("#groupCountryInput"),
  groupLanguage: document.querySelector("#groupLanguageInput"),
  countrySuggestions: document.querySelector("#countrySuggestions"),
  groupAgeMin: document.querySelector("#groupAgeMinInput"),
  groupAgeMax: document.querySelector("#groupAgeMaxInput"),
  addGroup: document.querySelector("#addGroupButton"),
  addBrushedGroup: document.querySelector("#addBrushedGroupButton"),
groupList: document.querySelector("#groupList"),
  userGroupName: document.querySelector("#userGroupNameInput"),
  userGroupGender: document.querySelector("#userGroupGenderSelect"),
  userGroupPattern: document.querySelector("#userGroupPatternSelect"),
  userPopularity: document.querySelector("#userPopularitySelect"),
  userContinent: document.querySelector("#userContinentSelect"),
  userGroupCountry: document.querySelector("#userGroupCountryInput"),
  userLanguage: document.querySelector("#userLanguageInput"),
  userCountrySuggestions: document.querySelector("#userCountrySuggestions"),
  userGroupAgeMin: document.querySelector("#userGroupAgeMinInput"),
  userGroupAgeMax: document.querySelector("#userGroupAgeMaxInput"),
  addUserGroup: document.querySelector("#addUserGroupButton"),
  userGroupList: document.querySelector("#userGroupList"),
  sketchX: document.querySelector("#sketchXSelect"),
  sketchY: document.querySelector("#sketchYSelect"),
  overlapMode: document.querySelector("#overlapModeSelect"),
  brushCount: document.querySelector("#brushCount"),
  interventionName: document.querySelector("#interventionNameInput"),
  ppWeight: document.querySelector("#ppWeightSelect"),
  ppDimension: document.querySelector("#ppDimensionSelect"),
  atlasOrder: document.querySelector("#atlasOrderSelect"),
  atlasGrouping: document.querySelector("#atlasGroupingSelect"),
  atlasX: document.querySelector("#atlasXDimensionSelect"),
  atlasY: document.querySelector("#atlasYDimensionSelect"),
  atlasRelativeEncoding: document.querySelector("#atlasRelativeEncodingToggle"),
  trajectoryMode: document.querySelector("#trajectoryModeSelect"),
  userEvolutionMode: document.querySelector("#userEvolutionModeSelect"),
  targetDistribution: document.querySelector("#targetDistributionSelect"),
  userPlotX: document.querySelector("#userPlotXSelect"),
  userPlotY: document.querySelector("#userPlotYSelect"),
  tourStart: document.querySelector("#tourStartButton"),
  tourOverlay: document.querySelector("#tourOverlay"),
  tourSpotlight: document.querySelector("#tourSpotlight"),
  tourCard: document.querySelector("#tourCard"),
  tourCount: document.querySelector("#tourCount"),
  tourTitle: document.querySelector("#tourTitle"),
  tourBody: document.querySelector("#tourBody"),
  tourBack: document.querySelector("#tourBackButton"),
  tourNext: document.querySelector("#tourNextButton"),
  tourClose: document.querySelector("#tourCloseButton"),
  tooltip: document.querySelector("#tooltip"),
  artistContextMenu: document.querySelector("#artistContextMenu")
};

const tourSteps = [
  {
    selector: ".brand",
    title: "VAIFAIR overview",
    body: "VAIFAIR supports visual analysis of creator representativeness in babyLFM5k recommender experiments. It compares recommendation exposure with catalog or training target proportions, then links creator-side bias to user-cohort effects."
  },
  {
    selector: ".model-tabs",
    title: "Model state and focus",
    body: "Each tab represents one model run. The tab records the currently focused creator group, selected iteration, creator count, and observed exposure-bias gap."
  },
  {
    selectors: [".artist-band-panel", ".artist-workspace"],
    title: "Creator-side analysis band",
    body: "The upper band supports the investigation of exposure bias and intersectionality among creators. It combines creator-group construction with linked views for representativeness, exposure, and temporal bias development."
  },
  {
    selector: ".artist-band-panel",
    title: "Define creator groups",
    body: "Construct analytical creator groups from gender, country, or selected individual creators. The assigned color encodes creator-group identity consistently across the creator-side views."
  },
  {
    selector: ".group-map",
    title: "Assess representativeness",
    body: "The atlas provides the primary diagnostic overview. Each cell contrasts catalog presence, historical training presence, and recommendation exposure; color encodes proportional under- or over-exposure."
  },
  {
    selector: ".provider-overview",
    title: "Inspect creator-level exposure",
    body: "The exposure field relates recommendation exposure to training popularity at the creator level. Click a creator to create a focused group, or hold Shift to add creators to the active group."
  },
  {
    selector: ".group-trajectory",
    title: "Trace bias over iterations",
    body: "The evolution view shows cumulative creator-group exposure bias across iterations. Selecting an iteration updates all linked views to the corresponding model state."
  },
  {
    selectors: [".user-band-panel", ".user-workspace"],
    title: "User-side dependency band",
    body: "The lower band examines how exposure bias depends on user cohorts. Its views are conditioned on the previously defined creator groups, making user-side consequences of creator representativeness visible."
  },
  {
    selector: ".user-band-panel",
    title: "Define user cohorts",
    body: "User groups are specified independently from creator groups. Pattern encodings distinguish user cohorts while preserving color for creator-group identity."
  },
  {
    selector: ".user-artist-bars",
    title: "Relate creator and user groups",
    body: "This matrix compares all created creator groups against all user cohorts. Mark size encodes the share of recommendation exposure directed toward the selected creator group."
  },
  {
    selector: ".user-artist-outcome",
    title: "Relate exposure and outcome",
    body: "This view links selected-creator exposure to recommendation quality. It supports assessing whether representativeness differences coincide with user-side performance changes."
  },
  {
    selector: ".user-artist-evolution",
    title: "Evaluate user-side dynamics",
    body: "The lower evolution view tracks cumulative selected-creator exposure for user cohorts across iterations, making temporal differences between cohorts visible."
  },
  {
    selector: ".model-tab-add",
    title: "Create an intervention run",
    body: "Open Intervention from the plus tab to configure a mitigation setting and request a new model run. Existing creator and user group definitions remain available for subsequent comparison."
  }
];

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function finiteNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function fmt(value, digits = 3) {
  return d3.format(`.${digits}f`)(num(value));
}

function pct(value) {
  return d3.format(".1%")(num(value));
}

function exposureRadiusScale(maxValue, range = [3, 12]) {
  return d3.scaleSqrt().domain([0, Math.max(0.00001, maxValue || 0)]).range(range);
}

function logExposureRadiusScale(maxValue, range = [3, 12]) {
  return d3.scaleLog().domain([0.0001, Math.max(0.00011, maxValue || 0)]).range(range).clamp(true);
}

function cleanId(value) {
  return String(value);
}

function creatorName(row) {
  return String(row?.artist ?? row?.creator ?? row?.name ?? row ?? "").trim();
}

function creatorKey(row) {
  return creatorName(row).toLowerCase();
}

function creatorKeySet(names) {
  const values = names instanceof Set ? [...names] : (Array.isArray(names) ? names : [names]);
  return new Set(values.map((name) => creatorKey(name)).filter(Boolean));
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
  els.tooltip.style.left = "0px";
  els.tooltip.style.top = "0px";
  const pad = 12;
  const rect = els.tooltip.getBoundingClientRect();
  let left = event.clientX + 14;
  let top = event.clientY + 14;
  if (left + rect.width > window.innerWidth - pad) left = event.clientX - rect.width - 14;
  if (top + rect.height > window.innerHeight - pad) top = event.clientY - rect.height - 14;
  if (top + rect.height > window.innerHeight - pad) top = window.innerHeight - rect.height - pad;
  els.tooltip.style.left = `${Math.max(pad, left)}px`;
  els.tooltip.style.top = `${Math.max(pad, top)}px`;
}

function hideTip() {
  els.tooltip.style.opacity = 0;
}

function showBackendDiagnostic(kind, title, detail = "") {
  if (!els.backendDiagnostic) return;
  els.backendDiagnostic.className = `backend-diagnostic is-visible ${kind === "ok" ? "is-ok" : "is-error"}`;
  els.backendDiagnostic.innerHTML = `<strong>${title}</strong>${detail}`;
}

function setApiStatus(text, kind = "") {
  if (!els.apiStatus) return;
  els.apiStatus.textContent = text;
  els.apiStatus.classList.toggle("is-ready", kind === "ready");
  els.apiStatus.classList.toggle("is-error", kind === "error");
}

async function checkBackendReady() {
  setApiStatus("checking backend");
  try {
    const result = await VistaApi.touchBackend();
    if (result.ok) {
      setApiStatus("backend ready", "ready");
      if (els.backendDiagnostic) els.backendDiagnostic.className = "backend-diagnostic";
    } else {
      setApiStatus("backend unavailable", "error");
    }
  } catch (error) {
    setApiStatus("backend unavailable", "error");
    showBackendDiagnostic("error", "Backend check failed", error.message);
  }
}

function motionDuration(animate = false) {
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  return animate && !reduced ? 460 : 0;
}

const chartMotionSnapshots = new Map();

function previousMotionPoint(snapshot, seriesId, iteration) {
  return snapshot?.get(seriesId)?.points?.get(iteration);
}

function chartFrame(selector, margin = { top: 20, right: 24, bottom: 34, left: 48 }) {
  const node = document.querySelector(selector);
  node.innerHTML = "";
  node.classList.remove("viz-fade");
  void node.offsetWidth;
  node.classList.add("viz-fade");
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

function squareChartFrame(selector, margin = { top: 20, right: 24, bottom: 34, left: 48 }) {
  const node = document.querySelector(selector);
  node.innerHTML = "";
  node.classList.remove("viz-fade");
  void node.offsetWidth;
  node.classList.add("viz-fade");
  const width = node.clientWidth || 320;
  const height = node.clientHeight || 320;
  const size = Math.max(120, Math.min(width, height));
  const svg = d3.select(node).append("svg")
    .attr("viewBox", [0, 0, size, size])
    .attr("width", size)
    .attr("height", size);
  return {
    svg,
    width: size,
    height: size,
    margin,
    innerWidth: size - margin.left - margin.right,
    innerHeight: size - margin.top - margin.bottom,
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
    model.users.forEach((user) => codes.add(countryCode(user.country)));
    model.tracks.forEach((track) => codes.add(countryCode(track.country)));
  });
  state.countryOptions = [...codes].filter(Boolean).sort().map((code) => ({
    code,
    name: countryLabel(code),
    search: `${code} ${countryLabel(code)}`.toUpperCase()
  }));
}

function buildArtistLanguageOptions(models) {
  if (!els.groupLanguage) return;
  const languages = [...new Set(models.flatMap((model) => (model.artists || []).map((artist) => artist.language).filter(Boolean)))]
    .sort(d3.ascending);
  els.groupLanguage.innerHTML = `<option value="">Any language</option>${languages.map((language) => `<option value="${language}">${language}</option>`).join("")}`;
}

function parseCountries(raw) {
  return raw.split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      const upper = value.toUpperCase();
      const exact = state.countryOptions.find((option) => option.code === upper || option.name.toUpperCase() === upper);
      return countryAliases[upper] || exact?.code || upper;
    });
}

function countrySet(values = []) {
  return new Set(values.map(countryCode).filter(Boolean));
}

function renderCountrySuggestions() {
  renderCountrySuggestionsFor(els.groupCountry, els.countrySuggestions);
}

function renderUserCountrySuggestions() {
  renderCountrySuggestionsFor(els.userGroupCountry, els.userCountrySuggestions);
}

function renderCountrySuggestionsFor(input, container) {
  if (!input || !container) return;
  const parts = input.value.split(",");
  const query = parts[parts.length - 1].trim().toUpperCase();
  if (!query) {
    container.innerHTML = "";
    return;
  }
  const aliased = countryAliases[query];
  const matches = state.countryOptions
    .filter((option) => option.search.includes(query) || option.code === aliased)
    .sort((a, b) => {
      const aExact = a.code === query || a.name.toUpperCase() === query || a.code === aliased;
      const bExact = b.code === query || b.name.toUpperCase() === query || b.code === aliased;
      if (aExact !== bExact) return aExact ? -1 : 1;
      const aStarts = a.code.startsWith(query) || a.name.toUpperCase().startsWith(query);
      const bStarts = b.code.startsWith(query) || b.name.toUpperCase().startsWith(query);
      if (aStarts !== bStarts) return aStarts ? -1 : 1;
      return d3.ascending(a.name, b.name);
    })
    .slice(0, 6);
  container.innerHTML = matches.map((option) => (
    `<button type="button" class="suggestion-button" data-country="${option.code}">${option.name} (${option.code})</button>`
  )).join("");
  container.querySelectorAll("[data-country]").forEach((button) => {
    button.addEventListener("click", () => {
      parts[parts.length - 1] = ` ${button.dataset.country}`;
      input.value = parts.map((part) => part.trim()).filter(Boolean).join(", ");
      container.innerHTML = "";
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

const userPlotAxes = {
  x: {
    popularityBias: { label: "popularity bias", value: (row) => row.popularityBias, format: d3.format("+.2%") },
    userTrainPopularity: { label: "avg. user train popularity", value: (row) => row.userTrainPopularity, format: (value) => fmt(value, 5) },
    userActivity: { label: "user activity", value: (row) => row.userActivity, format: (value) => fmt(value, 2) }
  },
  y: {
    ndcg: { label: "NDCG@10", value: (row) => row.ndcg, format: (value) => fmt(value) },
    popularityBias: { label: "popularity bias", value: (row) => row.popularityBias, format: d3.format("+.2%") },
    longTailRatio: { label: "long-tail ratio", value: (row) => row.longTailRatio, format: pct }
  }
};

function updateRangeLabels() {
  updatePpControls();
}

function updatePpControls() {
  const active = Number(els.ppWeight?.value || 0) > 0;
  if (els.ppDimension) els.ppDimension.disabled = !active;
  els.ppDimension?.closest("label")?.classList.toggle("is-disabled", !active);
}

function resetArtistGroups() {
  state.groups = [{ id: "all", name: "All creators", color: colors.avg, gender: "any", countries: [], continent: "any", language: "", popularity: "any", ageMin: null, ageMax: null }];
  state.focusGroupId = "all";
}

function resetUserGroups() {
  state.userGroups = [{ id: "all-users", name: "All users", pattern: "solid", gender: "any", countries: [], continent: "any", language: "", popularity: "any", ageMin: null, ageMax: null }];
  state.focusUserGroupId = "all-users";
}

function updateBrushCount() {
  if (els.brushCount) els.brushCount.textContent = `${state.brushedUserIds.size} brushed`;
  if (els.addBrushedGroup) els.addBrushedGroup.disabled = state.brushedUserIds.size === 0;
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
  state.excludedArtists = Array.isArray(config.defaults.artists_to_exclude) ? [...config.defaults.artists_to_exclude] : [];
  syncArtistRunLists();
}

function parseArtistsToExclude(raw) {
  const values = raw.split(",").map((value) => value.trim()).filter(Boolean);
  return values.length ? values : null;
}

function parseArtistList(raw) {
  return [...new Set(String(raw || "").split(/[\n,;]/).map((value) => value.trim()).filter(Boolean))];
}

function syncArtistRunLists() {
  if (els.artistsExclude) els.artistsExclude.value = state.excludedArtists.join(", ");
  renderArtistTokens(els.artistsExcludeChips, state.excludedArtists, "exclude");
}

function renderArtistTokens(container, artists, kind) {
  if (!container) return;
  container.innerHTML = artists.slice(0, 18).map((artist) => `
    <span class="artist-token" title="${artist}">${artist.length > 18 ? `${artist.slice(0, 17)}.` : artist}<button type="button" data-remove-${kind}="${artist}" aria-label="Remove ${artist}">x</button></span>
  `).join("") + (artists.length > 18 ? `<span class="artist-token">+${artists.length - 18}</span>` : "");
  container.querySelectorAll(`[data-remove-${kind}]`).forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset[`remove${kind[0].toUpperCase()}${kind.slice(1)}`];
      state.excludedArtists = state.excludedArtists.filter((artist) => artist !== target);
      syncArtistRunLists();
    });
  });
}

function addArtistsToRunList(artists, kind = "exclude") {
  state.excludedArtists = [...new Set([...state.excludedArtists, ...artists.filter(Boolean)])];
  syncArtistRunLists();
  state.runControlOpen = true;
  renderAll();
}

function closeArtistContextMenu() {
  if (!els.artistContextMenu) return;
  els.artistContextMenu.classList.remove("is-open");
  els.artistContextMenu.setAttribute("aria-hidden", "true");
}

function openArtistContextMenu(event, artists) {
  if (!els.artistContextMenu) return;
  const list = [...new Set(artists.filter(Boolean))];
  if (!list.length) return;
  const label = list.length === 1 ? list[0] : `${list.length} creators`;
  els.artistContextMenu.innerHTML = `
    <button type="button" data-context-action="exclude">Exclude ${label}</button>
  `;
  els.artistContextMenu.style.left = `${Math.min(window.innerWidth - 170, event.clientX)}px`;
  els.artistContextMenu.style.top = `${Math.min(window.innerHeight - 80, event.clientY)}px`;
  els.artistContextMenu.classList.add("is-open");
  els.artistContextMenu.setAttribute("aria-hidden", "false");
  els.artistContextMenu.querySelectorAll("[data-context-action]").forEach((button) => {
    button.addEventListener("click", () => {
      addArtistsToRunList(list, button.dataset.contextAction);
      closeArtistContextMenu();
    });
  });
}

function currentRunRequest() {
  const ppWeight = Number(els.ppWeight?.value || 0);
  return {
    n: Number(els.runs.value),
    dataset: els.dataset.value,
    model: els.model.value,
    choice_model: els.choiceModel.value,
    config: els.configFile.value,
    artists_to_exclude: state.excludedArtists.length ? state.excludedArtists : null,
    pp: ppWeight > 0,
    pp_dimension: els.ppDimension?.value || "country",
    pp_l: ppWeight,
    pp_target_distribution: state.targetDistribution === "catalog" ? "catalog" : "interactions",
    pp_seed: 42
  };
}

function exportRunConfig() {
  downloadTextFile(JSON.stringify({
    exportedAt: new Date().toISOString(),
    activeModelId: state.activeModelId,
    focusGroupId: state.focusGroupId,
    focusUserGroupId: state.focusUserGroupId,
    selectedIteration: latestIteration(activeModel()),
    artistGroups: state.groups,
    userGroups: state.userGroups,
    runRequest: currentRunRequest()
  }, null, 2), "vaifair-run-config.json", "application/json");
}

async function importRunConfig(file) {
  if (!file) return;
  const config = JSON.parse(await file.text());
  const request = config.runRequest || config;
  if (request.n != null) els.runs.value = request.n;
  if (request.dataset && [...els.dataset.options].some((option) => option.value === request.dataset)) els.dataset.value = request.dataset;
  if (request.model && [...els.model.options].some((option) => option.value === request.model)) els.model.value = request.model;
  if (request.choice_model && [...els.choiceModel.options].some((option) => option.value === request.choice_model)) els.choiceModel.value = request.choice_model;
  if (request.config && [...els.configFile.options].some((option) => option.value === request.config)) els.configFile.value = request.config;
  state.excludedArtists = Array.isArray(request.artists_to_exclude) ? request.artists_to_exclude : [];
  if (request.pp_l != null && els.ppWeight) els.ppWeight.value = String(request.pp_l);
  if (request.pp_dimension && els.ppDimension && [...els.ppDimension.options].some((option) => option.value === request.pp_dimension)) els.ppDimension.value = request.pp_dimension;
  if (request.pp_target_distribution) state.targetDistribution = request.pp_target_distribution === "catalog" ? "catalog" : "training";
  if (request.intervention?.label) els.interventionName.value = request.intervention.label;
  if (Array.isArray(config.artistGroups)) state.groups = config.artistGroups;
  if (Array.isArray(config.userGroups)) state.userGroups = config.userGroups;
  state.focusGroupId = config.focusGroupId || state.focusGroupId;
  state.focusUserGroupId = config.focusUserGroupId || state.focusUserGroupId;
  updateRangeLabels();
  syncArtistRunLists();
  renderAll();
}

function genderCode(value) {
  const gender = String(value || "").toLowerCase();
  if (gender.startsWith("f")) return "f";
  if (gender.startsWith("m")) return "m";
  if (gender.startsWith("o")) return "o";
  return gender || "unknown";
}

function genderLabel(value) {
  const code = genderCode(value);
  if (code === "f") return "female";
  if (code === "m") return "male";
  if (code === "o") return "other";
  return value || "unknown";
}

function countryGroupLabel(country, row = {}) {
  if (state.atlasGrouping === "region") return countryRegion(country);
  if (state.atlasGrouping === "direction") {
    const gap = row.gapTarget ?? targetGap(row);
    if (gap < -0.002) return "under-exposed";
    if (gap > 0.002) return "over-exposed";
    return "near baseline";
  }
  return "";
}

function compareAtlasCountries(a, b) {
  const gapKey = state.atlasRelativeEncoding ? "proportionalGap" : "gapTarget";
  if (state.atlasOrder === "under") return d3.ascending(a[gapKey], b[gapKey]) || d3.ascending(a.country, b.country);
  if (state.atlasOrder === "over") return d3.descending(a[gapKey], b[gapKey]) || d3.ascending(a.country, b.country);
  if (state.atlasOrder === "exposure") return d3.descending(a.recShare, b.recShare) || d3.ascending(a.country, b.country);
  if (state.atlasOrder === "artists") return d3.descending(a.artists, b.artists) || d3.ascending(a.country, b.country);
  if (state.atlasOrder === "name") return d3.ascending(countryLabel(a.country), countryLabel(b.country));
  return d3.descending(a.salience, b.salience) || d3.ascending(a.country, b.country);
}

const atlasDimensions = {
  country: {
    label: "creator country",
    value: (artist) => countryCode(artist.country || "unknown"),
    format: countryLabel,
    order: (a, b) => d3.ascending(countryLabel(a), countryLabel(b))
  },
  region: {
    label: "creator region",
    value: (artist) => countryRegion(artist.country),
    format: (value) => value,
    order: d3.ascending
  },
  gender: {
    label: "creator gender",
    value: (artist) => genderCode(artist.gender),
    format: genderLabel,
    order: (a, b) => {
      const order = ["f", "m", "o", "unknown"];
      return d3.ascending(order.indexOf(a) < 0 ? 99 : order.indexOf(a), order.indexOf(b) < 0 ? 99 : order.indexOf(b));
    }
  },
  trainingBand: {
    label: "training popularity",
    value: (artist, exposure, model) => popularityBand(artist.trainingPopularity, model?.popularityThresholds?.creator),
    format: (value) => value,
    order: bandOrder
  },
  language: {
    label: "creator language",
    value: (artist) => String(artist.language || "unknown").toLowerCase(),
    format: (value) => value || "unknown",
    order: d3.ascending
  }
};

function popularityThresholds(values) {
  const sorted = values
    .map((value) => num(value, NaN))
    .filter(Number.isFinite)
    .sort(d3.ascending);
  if (!sorted.length) return null;
  return {
    lowMax: d3.quantileSorted(sorted, 1 / 3),
    middleMax: d3.quantileSorted(sorted, 2 / 3),
    count: sorted.length
  };
}

function popularityBand(value, thresholds) {
  const v = num(value, NaN);
  if (!Number.isFinite(v) || !thresholds) return "middle";
  if (thresholds.lowMax === thresholds.middleMax) {
    if (v < thresholds.lowMax) return "low";
    if (v > thresholds.middleMax) return "high";
    return "middle";
  }
  if (v <= thresholds.lowMax) return "low";
  if (v <= thresholds.middleMax) return "middle";
  return "high";
}

function attachPopularityBands(model) {
  const creatorThresholds = popularityThresholds((model.artists || []).map((artist) => artist.trainingPopularity));
  const userThresholds = popularityThresholds((model.users || []).map((user) => user.trainPopularity));
  model.popularityThresholds = {
    creator: creatorThresholds,
    user: userThresholds
  };
  (model.artists || []).forEach((artist) => {
    artist.popularityBand = popularityBand(artist.trainingPopularity, creatorThresholds);
  });
  (model.users || []).forEach((user) => {
    user.popularityBand = popularityBand(user.trainPopularity, userThresholds);
  });
  return model;
}

function bandOrder(a, b) {
  const order = ["low", "middle", "high"];
  return d3.ascending(order.indexOf(a) < 0 ? 99 : order.indexOf(a), order.indexOf(b) < 0 ? 99 : order.indexOf(b));
}

function languageValue(row) {
  return String(row.language || row.lang || row.locale || row.country || "").trim().toLowerCase();
}

function normalizeArtistExposureRows(rows) {
  const total = d3.sum(rows || [], (row) => num(row.exposure));
  if (!total) return rows || [];
  return (rows || []).map((row) => ({
    ...row,
    rawExposure: num(row.exposure),
    exposure: num(row.exposure) / total
  }));
}

function matchesLanguage(row, expected) {
  if (!expected) return true;
  return languageValue(row).includes(String(expected).trim().toLowerCase());
}

function continentValue(row) {
  return countryRegion(row.country);
}

function rawArray(value) {
  return Array.isArray(value) ? value : [];
}

function keyedDistribution(row, prefix = "_") {
  const dist = {};
  Object.entries(row || {}).forEach(([key, value]) => {
    if (key === "user_id") return;
    const amount = num(value, NaN);
    if (!Number.isFinite(amount) || amount <= 0) return;
    dist[String(key).replace(new RegExp(`^${prefix}`), "")] = amount;
  });
  return normalizeDist(dist);
}

function inferActivityFromDistribution(dist) {
  const values = Object.values(dist || {}).filter((value) => value > 0 && value < 1);
  if (!values.length) return null;
  for (let denominator = 1; denominator <= 1000; denominator += 1) {
    const fits = values.every((value) => Math.abs(Math.round(value * denominator) - value * denominator) < 1e-5);
    if (fits) return denominator;
  }
  return null;
}

function normalizeTrackRow(track) {
  return {
    ...track,
    track_id: cleanId(track.track_id ?? track.item_id),
    artist: track.artist || "unknown creator",
    title: track.title || track.track_title || track.item_title || "",
    country: countryCode(track.country || "unknown"),
    gender: track.gender || "unknown"
  };
}

function firstTrackForArtist(tracks, artistName, fallback = {}) {
  return tracks.find((track) => track.artist === artistName) || {
    track_id: `artist:${artistName}`,
    artist: artistName,
    title: artistName,
    country: countryCode(fallback.country || fallback.artist_country || "unknown"),
    gender: fallback.gender || fallback.artist_gender || "unknown"
  };
}

function atlasDim(key) {
  return atlasDimensions[key] || atlasDimensions.country;
}

function formatAtlasCellLabel(cell) {
  return `${atlasDim(cell.xKey).format(cell.x)} / ${atlasDim(cell.yKey).format(cell.y)}`;
}

function shortLabel(value, maxLength = 8) {
  const label = String(value ?? "");
  return label.length > maxLength ? `${label.slice(0, maxLength)}.` : label;
}

function shortAxisTick(dim, value) {
  return shortLabel(dim.format(value));
}

function atlasValueMatches(dimKey, row, expected, model = activeModel()) {
  if (expected == null || expected === "") return false;
  const normalizedExpected = dimKey === "country" ? countryCode(expected) : String(expected);
  const actual = atlasDim(dimKey).value(row, null, model);
  const normalizedActual = dimKey === "country" ? countryCode(actual) : String(actual);
  return normalizedActual === normalizedExpected;
}

function artistRowsForAtlasCell(model, cell) {
  if (!cell) return [];
  return (model?.artists || []).filter((artist) => (
    atlasValueMatches(cell.xKey, artist, cell.x, model)
    && atlasValueMatches(cell.yKey, artist, cell.y, model)
  ));
}

function canCreateAtlasGroup(cell) {
  return Boolean((cell.artistRows || []).length);
}

function prepareAggregatedModel(rawModel) {
  const trackRows = rawArray(rawModel.tracks || rawModel.items).map(normalizeTrackRow);
  const tracks = new Map(trackRows.map((track) => [track.track_id, track]));
  const artistLanguages = new Map(rawArray(rawModel.artistLanguageMatching || rawModel.artist_language_matching)
    .map((row) => [row.artist || "unknown creator", String(row.language || row.lang || "").trim().toLowerCase()]));
  const artistExposureStats = new Map(rawArray(rawModel.artistExposures || rawModel.artist_exposures)
    .map((row) => [row.artist || "unknown creator", row]));
  const artistCatalog = new Map();
  trackRows.forEach((track) => {
    if (!artistCatalog.has(track.artist)) {
      const exposureRow = artistExposureStats.get(track.artist) || {};
      artistCatalog.set(track.artist, {
        artist: track.artist,
        country: countryCode(exposureRow.country || track.country || "unknown"),
        gender: exposureRow.gender || track.gender || "unknown",
        language: artistLanguages.get(track.artist) || "",
        trackIds: new Set(),
        catalogTracks: 0,
        trainingCount: 0,
        trainingPopularity: num(exposureRow.train_popularity)
      });
    }
    const artist = artistCatalog.get(track.artist);
    artist.trackIds.add(track.track_id);
    artist.catalogTracks += 1;
  });
  artistExposureStats.forEach((row, artistName) => {
    if (!artistCatalog.has(artistName)) {
      artistCatalog.set(artistName, {
        artist: artistName,
        country: countryCode(row.country || "unknown"),
        gender: row.gender || "unknown",
        language: artistLanguages.get(artistName) || "",
        trackIds: new Set([`artist:${artistName}`]),
        catalogTracks: 1,
        trainingCount: 0,
        trainingPopularity: num(row.train_popularity)
      });
    }
  });
  const totalTrainingPopularity = d3.sum([...artistCatalog.values()], (artist) => num(artist.trainingPopularity)) || 1;
  artistCatalog.forEach((artist) => {
    artist.trainingCount = num(artist.trainingPopularity);
  });

  const trainCountryByUser = new Map(rawArray(rawModel.userCountryTrainProportions || rawModel.user_country_train_proportions)
    .map((row) => [cleanId(row.user_id), keyedDistribution(row, "_")]));
  const trainGenderByUser = new Map(rawArray(rawModel.userGenderTrainProportions || rawModel.user_gender_train_proportions)
    .map((row) => [cleanId(row.user_id), keyedDistribution(row, "_")]));
  const statsByUser = new Map(rawArray(rawModel.userStatistics || rawModel.user_statistics)
    .map((row) => [cleanId(row.user_id), row]));
  const demographics = new Map(rawArray(rawModel.demographics || rawModel.users).map((user) => [cleanId(user.user_id), {
    country: countryCode(user.country || user.user_country || "unknown"),
    age: num(user.age ?? user.user_age, null),
    gender: user.gender || user.user_gender || "unknown",
    user_id: cleanId(user.user_id)
  }]));
  statsByUser.forEach((row, userId) => {
    if (!demographics.has(userId)) {
      demographics.set(userId, {
        country: countryCode(row.user_country || "unknown"),
        age: num(row.user_age, null),
        gender: row.user_gender || "unknown",
        user_id: userId
      });
    }
  });

  const users = new Map([...demographics].map(([userId, user]) => {
    const stats = statsByUser.get(userId) || {};
    const trainGender = trainGenderByUser.get(userId) || {};
    const trainCountry = trainCountryByUser.get(userId) || {};
    const activityValue = stats.train_activity
      ?? stats.training_activity
      ?? stats.train_count
      ?? stats.train_interactions
      ?? stats.training_interactions
      ?? stats.n_train_interactions
      ?? stats.num_train_interactions
      ?? stats.profile_size
      ?? stats.user_activity
      ?? stats.activity
      ?? stats.interactions
      ?? stats.n_interactions;
    const inferredActivity = d3.max([
      inferActivityFromDistribution(trainCountry),
      inferActivityFromDistribution(trainGender)
    ].filter((value) => value !== null));
    return [userId, {
      ...user,
      trainGender,
      trainCountry,
      trainPopularity: num(stats.train_pop),
      trainActivity: finiteNumber(activityValue) ?? inferredActivity ?? null,
      runs: new Map()
    }];
  }));

  const artistExposureByRun = new Map();
  const runIds = [];
  const useReferenceExposureColumns = !rawModel.__artistExposureStatsFromReference;
  const useReferenceIterationStats = !rawModel.__userStatisticsFromReference;
  rawArray(rawModel.runs || rawModel.iterations).forEach((run, runIndex) => {
    const iteration = num(run.iteration ?? run.run ?? runIndex + 1);
    runIds.push(iteration);
    const accepted = rawArray(run.accepted || run.accepted_songs || run.topK || run.recommendations);
    const topByUser = d3.group(accepted, (row) => cleanId(row.user_id));
    const artistExposure = new Map();

    artistCatalog.forEach((artist, artistName) => {
      const exposureRow = artistExposureStats.get(artistName) || {};
      const exposure = useReferenceExposureColumns ? num(exposureRow[`iteration_${iteration}_exposure`]) : 0;
      if (exposure <= 0 && !artist.trainingPopularity) return;
      artistExposure.set(artistName, {
        ...artist,
        track_id: artist.trackIds.values().next().value || `artist:${artistName}`,
        exposure,
        trainPopularity: artist.trainingPopularity,
        trainingPopularity: artist.trainingPopularity
      });
    });

    topByUser.forEach((rows, userId) => {
      const user = users.get(userId);
      if (!user) return;
      const stats = statsByUser.get(userId) || {};
      const recGender = {};
      const recCountry = {};
      const recPopularity = [];
      const topItems = rows.map((row) => {
        const artistName = row.artist || "unknown creator";
        const fallback = {
          country: row.artist_country,
          artist_country: row.artist_country,
          gender: row.artist_gender,
          artist_gender: row.artist_gender
        };
        const baseTrack = firstTrackForArtist(trackRows, artistName, fallback);
        const artistMeta = artistCatalog.get(artistName);
        const track = {
          ...baseTrack,
          artist: artistName,
          country: countryCode(row.artist_country || artistMeta?.country || baseTrack.country || "unknown"),
          gender: row.artist_gender || artistMeta?.gender || baseTrack.gender || "unknown"
        };
        const exposure = num(row.exposure, 1 / Math.log2(1 + num(row.rank, 1)));
        addToDist(recGender, track.gender, exposure);
        addToDist(recCountry, track.country, exposure);
        recPopularity.push(num(artistMeta?.trainingPopularity) * exposure);
        const hasGlobalExposure = artistExposure.has(artistName);
        if (!hasGlobalExposure) {
          artistExposure.set(artistName, {
            ...track,
            artist: artistName,
            catalogTracks: artistMeta?.catalogTracks || 1,
            trainingCount: artistMeta?.trainingCount || 0,
            trainingPopularity: artistMeta?.trainingPopularity || 0,
            trainPopularity: artistMeta?.trainingPopularity || 0,
            exposure: 0
          });
        }
        artistExposure.get(artistName).exposure += exposure;
        return {
          user_id: userId,
          rank: num(row.rank),
          exposure,
          item_id: track.track_id,
          track
        };
      });
      const normalizedGender = normalizeDist(recGender);
      const normalizedCountry = normalizeDist(recCountry);
      user.runs.set(iteration, {
        iteration,
        ndcg: useReferenceIterationStats ? num(stats[`iteration_${iteration}_ndcg@10`], null) : null,
        recGender: normalizedGender,
        recCountry: normalizedCountry,
        drift: (l1(normalizedGender, user.trainGender) + l1(normalizedCountry, user.trainCountry)) / 2,
        diversity: entropy(normalizedCountry),
        popularity: useReferenceIterationStats ? num(stats[`iteration_${iteration}_average_pop`], d3.sum(recPopularity) / Math.max(1, rows.length)) : d3.sum(recPopularity) / Math.max(1, rows.length),
        topItems
      });
    });
    artistExposureByRun.set(iteration, normalizeArtistExposureRows([...artistExposure.values()]));
  });

  return {
    ...rawModel,
    runIds,
    tracks,
    artists: [...artistCatalog.values()].map((artist) => ({
      ...artist,
      trackIds: [...artist.trackIds]
    })),
    totalCatalogTracks: trackRows.length || 1,
    totalTrainingInteractions: totalTrainingPopularity,
    averageTrainPopularityAllItems: d3.mean(trackRows, (track) => num(artistCatalog.get(track.artist)?.trainingPopularity) / Math.max(1, artistCatalog.get(track.artist)?.catalogTracks || 1)) || 0,
    users: [...users.values()].filter((user) => user.runs.size),
    artistExposureByRun
  };
}

function prepareModel(rawModel) {
  if (rawModel?.artistExposures || rawModel?.artist_exposures || rawModel?.userStatistics || rawModel?.user_statistics) {
    return prepareAggregatedModel(rawModel);
  }
  rawModel = {
    demographics: rawArray(rawModel.demographics || rawModel.users),
    tracks: rawArray(rawModel.tracks || rawModel.items),
    trainingInteractions: rawArray(rawModel.trainingInteractions || rawModel.training_interactions || rawModel.interactions),
    runs: rawArray(rawModel.runs || rawModel.iterations),
    ...rawModel
  };
  rawModel.demographics = rawArray(rawModel.demographics || rawModel.users);
  rawModel.tracks = rawArray(rawModel.tracks || rawModel.items);
  rawModel.trainingInteractions = rawArray(rawModel.trainingInteractions || rawModel.training_interactions || rawModel.interactions);
  rawModel.runs = rawArray(rawModel.runs || rawModel.iterations);

  const tracks = new Map(rawModel.tracks.map((track) => [cleanId(track.track_id || track.item_id), {
    ...track,
    track_id: cleanId(track.track_id || track.item_id)
  }]));
  const demographics = new Map(rawModel.demographics.map((user) => [cleanId(user.user_id), {
    ...user,
    user_id: cleanId(user.user_id),
    age: num(user.age, null)
  }]));

  const itemCounts = d3.rollup(rawModel.trainingInteractions, (rows) => rows.length, (row) => cleanId(row["item_id:token"] ?? row.item_id));
  const totalInteractions = rawModel.trainingInteractions.length || 1;
  const averageTrainPopularityAllItems = d3.mean([...tracks.keys()], (trackId) => num(itemCounts.get(trackId)) / totalInteractions) || 0;
  const artistCatalog = new Map();
  tracks.forEach((track) => {
    const key = track.artist || "unknown creator";
    if (!artistCatalog.has(key)) {
      artistCatalog.set(key, {
        artist: key,
        country: track.country,
        gender: track.gender,
        language: track.language || track.lang || "",
        trackIds: new Set(),
        catalogTracks: 0,
        trainingCount: 0,
        trainingPopularity: 0
      });
    }
    const artist = artistCatalog.get(key);
    artist.trackIds.add(track.track_id);
    artist.catalogTracks += 1;
    artist.trainingCount += num(itemCounts.get(track.track_id));
  });
  artistCatalog.forEach((artist) => {
    artist.trainingPopularity = artist.trainingCount / totalInteractions;
  });
  const trainByUser = new Map();

  rawModel.trainingInteractions.forEach((row) => {
    const userId = cleanId(row["user_id:token"] ?? row.user_id);
    const track = tracks.get(cleanId(row["item_id:token"] ?? row.item_id));
    if (!track) return;
    if (!trainByUser.has(userId)) {
      trainByUser.set(userId, { gender: {}, country: {}, popularity: [], activity: 0 });
    }
    const dist = trainByUser.get(userId);
    addToDist(dist.gender, track.gender);
    addToDist(dist.country, track.country);
    dist.popularity.push(num(itemCounts.get(track.track_id)) / totalInteractions);
    dist.activity += 1;
  });

  const users = new Map([...demographics].map(([userId, user]) => [userId, {
    ...user,
    trainGender: normalizeDist(trainByUser.get(userId)?.gender || {}),
    trainCountry: normalizeDist(trainByUser.get(userId)?.country || {}),
    trainPopularity: d3.mean(trainByUser.get(userId)?.popularity || [], num) || 0,
    trainActivity: num(trainByUser.get(userId)?.activity),
    runs: new Map()
  }]));

  const artistExposureByRun = new Map();
  const runIds = [];
  rawModel.runs.forEach((run, runIndex) => {
    run.topK = rawArray(run.topK || run.top_k || run.recommendations);
    run.accepted = rawArray(run.accepted || run.accepted_songs);
    run.ndcg = rawArray(run.ndcg || run.ndcg_per_user);
    run.iteration = num(run.iteration ?? run.run ?? runIndex + 1);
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
            const catalogArtist = artistCatalog.get(key);
            artistExposure.set(key, {
              ...track,
              artist: key,
              catalogTracks: catalogArtist?.catalogTracks || 1,
              trainingCount: catalogArtist?.trainingCount || num(itemCounts.get(track.track_id)),
              trainingPopularity: catalogArtist?.trainingPopularity || num(itemCounts.get(track.track_id)) / totalInteractions,
              exposure: 0,
              trainPopularity: catalogArtist?.trainingPopularity || num(itemCounts.get(track.track_id)) / totalInteractions
            });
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
    artistExposureByRun.set(run.iteration, normalizeArtistExposureRows([...artistExposure.values()]));
  });

  return {
    ...rawModel,
    runIds,
    tracks,
    artists: [...artistCatalog.values()].map((artist) => ({
      ...artist,
      trackIds: [...artist.trackIds]
    })),
    totalCatalogTracks: tracks.size || 1,
    totalTrainingInteractions: totalInteractions,
    averageTrainPopularityAllItems,
    users: [...users.values()].filter((user) => user.runs.size),
    artistExposureByRun
  };
}

function modelHasStaticData(rawModel) {
  return rawArray(rawModel?.tracks || rawModel?.items).length
    || rawArray(rawModel?.demographics || rawModel?.users).length
    || rawArray(rawModel?.artistExposures || rawModel?.artist_exposures).length
    || rawArray(rawModel?.userStatistics || rawModel?.user_statistics).length
    || rawArray(rawModel?.trainingInteractions || rawModel?.training_interactions || rawModel?.interactions).length;
}

function hydrateModelWithReference(rawModel, referenceModel) {
  if (!rawModel || !referenceModel) return rawModel;
  const staticKeys = [
    "demographics",
    "users",
    "tracks",
    "items",
    "trainingInteractions",
    "training_interactions",
    "interactions",
    "userStatistics",
    "user_statistics",
    "artistExposures",
    "artist_exposures",
    "artistLanguageMatching",
    "artist_language_matching",
    "userCountryTrainProportions",
    "user_country_train_proportions",
    "userGenderTrainProportions",
    "user_gender_train_proportions"
  ];
  const hydrated = { ...referenceModel, ...rawModel };
  if (rawModel.runs == null && rawModel.iterations != null) hydrated.runs = rawModel.iterations;
  staticKeys.forEach((key) => {
    if (rawModel[key] == null && referenceModel[key] != null) {
      hydrated[key] = referenceModel[key];
      if (key === "artistExposures" || key === "artist_exposures") hydrated.__artistExposureStatsFromReference = true;
      if (key === "userStatistics" || key === "user_statistics") hydrated.__userStatisticsFromReference = true;
    }
  });
  hydrated.id = rawModel.id || rawModel.label || rawModel.model || `model-${Date.now()}`;
  hydrated.label = rawModel.label || rawModel.runName || rawModel.id || referenceModel.label;
  return hydrated;
}

function logPreparedModel(rawModel, model) {
  console.groupCollapsed(`[VAIFAIR data] prepared model ${model.runName || model.label || model.id}`);
  console.log("raw keys", Object.keys(rawModel || {}));
  console.log("raw run count", rawArray(rawModel?.runs || rawModel?.iterations).length);
  console.log("prepared", {
    id: model.id,
    backendId: model.backendId,
    runIds: model.runIds,
    creators: model.artists?.length || 0,
    users: model.users?.length || 0,
    exposureRowsByIteration: Object.fromEntries((model.runIds || []).map((iteration) => [
      iteration,
      model.artistExposureByRun?.get(iteration)?.filter((row) => num(row.exposure) > 0).length || 0
    ])),
    popularityThresholds: model.popularityThresholds,
    hydratedArtistExposureStats: Boolean(rawModel?.__artistExposureStatsFromReference),
    hydratedUserStatistics: Boolean(rawModel?.__userStatisticsFromReference)
  });
  console.groupEnd();
}

function prepareModels(rawModels) {
  const seenIds = new Map();
  const models = rawArray(rawModels);
  const referenceModel = models.find(modelHasStaticData);
  return models.map((rawModel, index) => {
    rawModel = hydrateModelWithReference(rawModel, referenceModel);
    const model = prepareModel(rawModel);
    const backendId = rawModel.id || rawModel.label || model.id || model.label || `model-${index + 1}`;
    const baseId = cleanId(backendId || `model-${index + 1}`) || `model-${index + 1}`;
    const count = (seenIds.get(baseId) || 0) + 1;
    seenIds.set(baseId, count);
    const uniqueId = count === 1 ? baseId : `${baseId}-${count}`;
    const runName = index === 0 ? "Initial" : (rawModel.runName || rawModel.label || rawModel.id || `Model run ${index + 1}`);
    const prepared = attachPopularityBands({
      ...model,
      backendId,
      id: uniqueId,
      runName,
      runIndex: index + 1,
      loadedAt: rawModel.loadedAt || new Date().toISOString()
    });
    logPreparedModel(rawModel, prepared);
    return prepared;
  });
}

function completedModels() {
  return state.models.filter((model) => !model.pending);
}

function activeModel() {
  const models = completedModels();
  return models.find((model) => model.id === state.activeModelId) || models[0] || state.models[0];
}

function visibleModels() {
  return state.compare ? completedModels() : [activeModel()].filter((model) => model && !model.pending);
}

function currentIterations(model) {
  const ids = model.runIds.slice();
  if (!state.iterationRange) return ids;
  const [min, max] = state.iterationRange;
  return ids.filter((id) => id >= min && id <= max);
}

function latestIteration(model) {
  if (state.selectedIteration != null && model.runIds.includes(state.selectedIteration)) {
    return state.selectedIteration;
  }
  const ids = currentIterations(model);
  return ids[ids.length - 1] || model.runIds[model.runIds.length - 1];
}

function groupMatches(group, user, model = activeModel()) {
  if (group.id === "all") return true;
  if (group.userIds?.length) return group.userIds.includes(user.user_id);
  if (group.gender !== "any") {
    const gender = String(user.gender || "").toLowerCase();
    if (group.gender === "f" && !gender.startsWith("f")) return false;
    if (group.gender === "m" && !gender.startsWith("m")) return false;
    if (group.gender === "o" && !(gender.startsWith("o") || gender === "other")) return false;
  }
  if (group.countries.length && !countrySet(group.countries).has(countryCode(user.country))) return false;
  if (group.continent && group.continent !== "any" && continentValue(user) !== group.continent) return false;
  if (group.language && !matchesLanguage(user, group.language)) return false;
  if (group.popularity && group.popularity !== "any" && popularityBand(user.trainPopularity, model?.popularityThresholds?.user) !== group.popularity) return false;
  if (group.ageMin !== null && num(user.age, -1) < group.ageMin) return false;
  if (group.ageMax !== null && num(user.age, 999) > group.ageMax) return false;
  return true;
}

function userGroupMatches(group, user, model = activeModel()) {
  if (group.id === "all-users") return true;
  if (group.gender !== "any") {
    const gender = String(user.gender || "").toLowerCase();
    if (group.gender === "f" && !gender.startsWith("f")) return false;
    if (group.gender === "m" && !gender.startsWith("m")) return false;
    if (group.gender === "o" && !(gender.startsWith("o") || gender === "other")) return false;
  }
  if (group.countries.length && !countrySet(group.countries).has(countryCode(user.country))) return false;
  if (group.continent && group.continent !== "any" && continentValue(user) !== group.continent) return false;
  if (group.language && !matchesLanguage(user, group.language)) return false;
  if (group.popularity && group.popularity !== "any" && popularityBand(user.trainPopularity, model?.popularityThresholds?.user) !== group.popularity) return false;
  if (group.ageMin !== null && num(user.age, -1) < group.ageMin) return false;
  if (group.ageMax !== null && num(user.age, 999) > group.ageMax) return false;
  return true;
}

function customGroups() {
  return state.groups.filter((group) => group.id !== "all");
}

function userGroupMemberships(user, model = activeModel()) {
  return customGroups().filter((group) => groupMatches(group, user, model));
}

function providerMatchesGroup(group, provider, model = activeModel()) {
  if (group.id === "all" || group.userIds?.length) return false;
  const explicitArtistMatch = creatorKeySet([...(group.creatorKeys || []), ...(group.artistNames || [])]).has(creatorKey(provider));
  const hasAttributeFilters = group.gender !== "any" || Boolean(group.countries?.length);
  if (explicitArtistMatch) return true;
  if (group.artistNames?.length && !hasAttributeFilters) return false;
  if (group.gender !== "any") {
    const gender = genderCode(provider.gender);
    const selected = genderCode(group.gender);
    if (selected === "f" && gender !== "f") return false;
    if (selected === "m" && gender !== "m") return false;
    if (selected === "o" && gender !== "o") return false;
    if (!["f", "m", "o"].includes(selected) && gender !== selected) return false;
  }
  if (group.countries.length && !countrySet(group.countries).has(countryCode(provider.country))) return false;
  if (group.continent && group.continent !== "any" && continentValue(provider) !== group.continent) return false;
  if (group.language && !matchesLanguage(provider, group.language)) return false;
  if (group.popularity && group.popularity !== "any" && popularityBand(provider.trainingPopularity || provider.trainPopularity, model?.popularityThresholds?.creator) !== group.popularity) return false;
  return true;
}

function providerGroupMemberships(provider, model = activeModel()) {
  return customGroups().filter((group) => providerMatchesGroup(group, provider, model));
}

function artistRowsForGroup(model, group) {
  if (group.id === "all") return model.artists || [];
  return (model.artists || []).filter((artist) => providerMatchesGroup(group, artist, model));
}

function updateSelectedArtistsStatus() {}

function setSelectedArtists(artists, append = false) {
  if (!append) state.selectedArtistKeys.clear();
  artists.forEach((artist) => {
    const key = artist?.artist || artist;
    if (key) state.selectedArtistKeys.add(key);
  });
  updateSelectedArtistsStatus();
}

function toggleSelectedArtist(artist, append = false) {
  const key = artist?.artist || artist;
  if (!key) return;
  if (!append) state.selectedArtistKeys.clear();
  if (append && state.selectedArtistKeys.has(key)) {
    state.selectedArtistKeys.delete(key);
  } else {
    state.selectedArtistKeys.add(key);
  }
  updateSelectedArtistsStatus();
}

function createArtistGroupFromSelection(artists, appendToFocusedGroup = false) {
  const names = [...new Set(artists.map(creatorName).filter(Boolean))];
  const keys = names.map(creatorKey).filter(Boolean);
  if (!names.length) return;
  let group = appendToFocusedGroup
    ? state.groups.find((item) => item.id === state.focusGroupId && item.id !== "all")
    : null;
  if (!group) {
    const firstName = names[0];
    const id = `g-${Date.now()}`;
    group = {
      id,
      name: appendToFocusedGroup
        ? `Creator group ${state.groups.length}`
        : (names.length === 1 ? firstName : (els.groupName.value.trim() || `Window creator group ${state.groups.length}`)),
      color: els.groupColor.value || palette[state.groups.length % palette.length],
      gender: "any",
      countries: [],
      ageMin: null,
      ageMax: null,
      artistNames: [],
      creatorKeys: []
    };
    state.groups.push(group);
  }
  group.artistNames = [...new Set([...(group.artistNames || []), ...names])];
  group.creatorKeys = [...new Set([...(group.creatorKeys || []), ...keys])];
  state.focusGroupId = group.id;
  state.selectedArtistKeys = new Set(group.artistNames);
  updateSelectedArtistsStatus();
}

function artistExposureForRun(model, iteration) {
  return model.artistExposureByRun.get(iteration) || [];
}

function cumulativeArtistExposureForRun(model, iteration) {
  const cumulativeIterations = iterationsUntil(model, iteration);
  const byCreator = new Map((model.artists || []).map((artist) => [creatorKey(artist), { ...artist, exposure: 0 }]));
  let totalExposure = 0;
  cumulativeIterations.forEach((runId) => {
    artistExposureForRun(model, runId).forEach((row) => {
      const key = creatorKey(row);
      if (!key) return;
      const existing = byCreator.get(key) || { ...row, exposure: 0 };
      const exposure = num(row.exposure);
      totalExposure += exposure;
      byCreator.set(key, {
        ...existing,
        ...row,
        exposure: num(existing.exposure) + exposure
      });
    });
  });
  const denominator = totalExposure || 1;
  return [...byCreator.values()].map((row) => ({
    ...row,
    rawCumulativeExposure: num(row.exposure),
    exposure: num(row.exposure) / denominator,
    cumulativeIterations: cumulativeIterations.length
  }));
}

function targetShare(row) {
  return state.targetDistribution === "catalog" ? row.catalogShare : row.trainingShare;
}

function targetGap(row) {
  return row.recShare - targetShare(row);
}

function proportionalTargetGap(row) {
  return targetGap(row) / Math.max(targetShare(row), 0.00001);
}

function paddedZeroDomain(values, minSpan = 0.002) {
  const finite = values.map((value) => num(value, NaN)).filter(Number.isFinite);
  if (!finite.length) return [-minSpan, minSpan];
  let lo = Math.min(0, d3.min(finite));
  let hi = Math.max(0, d3.max(finite));
  if (lo === hi) {
    lo -= minSpan / 2;
    hi += minSpan / 2;
  }
  const span = hi - lo;
  if (span < minSpan) {
    const mid = (lo + hi) / 2;
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
    if (lo > 0) lo = 0;
    if (hi < 0) hi = 0;
  }
  const pad = Math.max((hi - lo) * 0.16, minSpan * 0.18);
  return [lo - pad, hi + pad];
}

function paddedPositiveDomain(values, minSpan = 0.005) {
  const finite = values.map((value) => num(value, NaN)).filter(Number.isFinite);
  if (!finite.length) return [0, minSpan];
  const hi = Math.max(0, d3.max(finite));
  const paddedHi = hi + Math.max(hi * 0.12, minSpan);
  return [0, Math.max(minSpan, paddedHi)];
}

function paddedExtentDomain(values, minSpan = 0.01, { min = -Infinity, max = Infinity } = {}) {
  const finite = values.map((value) => num(value, NaN)).filter(Number.isFinite);
  if (!finite.length) return [Math.max(min, 0), Math.min(max, minSpan)];
  let lo = d3.min(finite);
  let hi = d3.max(finite);
  if (lo === hi) {
    lo -= minSpan / 2;
    hi += minSpan / 2;
  }
  if ((hi - lo) < minSpan) {
    const mid = (lo + hi) / 2;
    lo = mid - minSpan / 2;
    hi = mid + minSpan / 2;
  }
  const pad = Math.max((hi - lo) * 0.18, minSpan * 0.14);
  return [Math.max(min, lo - pad), Math.min(max, hi + pad)];
}

function biasTickFormat(value) {
  return Math.abs(value) < 0.01 ? d3.format("+.2%")(value) : d3.format("+.1%")(value);
}

function artistRepresentationMetric(model, group, iteration) {
  const artists = artistRowsForGroup(model, group);
  const exposureRows = artistExposureForRun(model, iteration);
  const exposureByArtist = new Map(exposureRows.map((artist) => [creatorKey(artist), artist]));
  const totalCatalog = model.totalCatalogTracks || d3.sum(model.artists || [], (artist) => artist.catalogTracks) || 1;
  const totalTraining = model.totalTrainingInteractions || d3.sum(model.artists || [], (artist) => artist.trainingCount) || 1;
  const totalExposure = d3.sum(exposureRows, (artist) => artist.exposure) || 1;
  const catalogTracks = d3.sum(artists, (artist) => artist.catalogTracks);
  const trainingCount = d3.sum(artists, (artist) => artist.trainingCount);
  const recExposure = d3.sum(artists, (artist) => exposureByArtist.get(creatorKey(artist))?.exposure || 0);
  const catalogShare = catalogTracks / totalCatalog;
  const trainingShare = trainingCount / totalTraining;
  const recShare = recExposure / totalExposure;
  const target = state.targetDistribution === "catalog" ? catalogShare : trainingShare;
  return {
    modelId: model.id,
    groupId: group.id,
    group,
    iteration,
    artists: artists.length,
    catalogTracks,
    trainingCount,
    recExposure,
    catalogShare,
    trainingShare,
    recShare,
    gapTraining: recShare - trainingShare,
    gapCatalog: recShare - catalogShare,
    gapTarget: recShare - target,
    proportionalGap: (recShare - target) / Math.max(target, 0.00001),
    absGapTraining: Math.abs(recShare - trainingShare)
  };
}

function iterationsUntil(model, iteration) {
  const iterations = (model.runIds || []).slice().sort(d3.ascending);
  const index = iterations.indexOf(iteration);
  return index >= 0 ? iterations.slice(0, index + 1) : iterations.filter((runId) => runId <= iteration);
}

function cumulativeArtistRepresentationMetric(model, group, iteration) {
  const artists = artistRowsForGroup(model, group);
  const artistNames = new Set(artists.map(creatorKey));
  const cumulativeIterations = iterationsUntil(model, iteration);
  const totalCatalog = model.totalCatalogTracks || d3.sum(model.artists || [], (artist) => artist.catalogTracks) || 1;
  const totalTraining = model.totalTrainingInteractions || d3.sum(model.artists || [], (artist) => artist.trainingCount) || 1;
  const catalogTracks = d3.sum(artists, (artist) => artist.catalogTracks);
  const trainingCount = d3.sum(artists, (artist) => artist.trainingCount);
  let recExposure = 0;
  let totalExposure = 0;
  cumulativeIterations.forEach((runId) => {
    const exposureRows = artistExposureForRun(model, runId);
    totalExposure += d3.sum(exposureRows, (artist) => artist.exposure);
    recExposure += d3.sum(exposureRows, (artist) => artistNames.has(creatorKey(artist)) ? artist.exposure : 0);
  });
  totalExposure = totalExposure || 1;
  const catalogShare = catalogTracks / totalCatalog;
  const trainingShare = trainingCount / totalTraining;
  const recShare = recExposure / totalExposure;
  const target = state.targetDistribution === "catalog" ? catalogShare : trainingShare;
  return {
    modelId: model.id,
    groupId: group.id,
    group,
    iteration,
    cumulativeIterations: cumulativeIterations.length,
    artists: artists.length,
    catalogTracks,
    trainingCount,
    recExposure,
    catalogShare,
    trainingShare,
    recShare,
    gapTraining: recShare - trainingShare,
    gapCatalog: recShare - catalogShare,
    gapTarget: recShare - target,
    proportionalGap: (recShare - target) / Math.max(target, 0.00001),
    absGapTraining: Math.abs(recShare - trainingShare)
  };
}

function aggregateArtistCells(cells, key, value) {
  const rows = cells.filter((cell) => cell[key] === value && cell.artists);
  const catalogShare = d3.sum(rows, (row) => row.catalogShare);
  const trainingShare = d3.sum(rows, (row) => row.trainingShare);
  const recShare = d3.sum(rows, (row) => row.recShare);
  const catalogTracks = d3.sum(rows, (row) => row.catalogTracks);
  const trainingCount = d3.sum(rows, (row) => row.trainingCount);
  const recExposure = d3.sum(rows, (row) => row.recExposure);
  const selectedTarget = state.targetDistribution === "catalog" ? catalogShare : trainingShare;
  const baseline = Math.max(selectedTarget, 0.00001);
  return {
    key,
    value,
    artists: d3.sum(rows, (row) => row.artists),
    catalogTracks,
    trainingCount,
    recExposure,
    catalogShare,
    trainingShare,
    recShare,
    gapTraining: recShare - trainingShare,
    gapTarget: recShare - selectedTarget,
    proportionalGap: (recShare - selectedTarget) / baseline
  };
}

function allArtistMetrics() {
  return visibleModels().flatMap((model) => state.groups.flatMap((group) => currentIterations(model).map((iteration) => artistRepresentationMetric(model, group, iteration))));
}

function allCumulativeArtistMetrics() {
  return visibleModels().flatMap((model) => state.groups.flatMap((group) => currentIterations(model).map((iteration) => cumulativeArtistRepresentationMetric(model, group, iteration))));
}

function artistDistributionCells(model, iteration, xKey = "country", yKey = "gender") {
  const exposureRows = cumulativeArtistExposureForRun(model, iteration);
  const exposureByArtist = new Map(exposureRows.map((artist) => [creatorKey(artist), artist]));
  const xDim = atlasDim(xKey);
  const yDim = atlasDim(yKey);
  const byCell = d3.rollup(model.artists || [], (artists) => {
    const catalogTracks = d3.sum(artists, (artist) => artist.catalogTracks);
    const trainingCount = d3.sum(artists, (artist) => artist.trainingCount);
    const recExposure = d3.sum(artists, (artist) => exposureByArtist.get(creatorKey(artist))?.exposure || 0);
    return {
      artists: artists.length,
      artistRows: artists,
      catalogTracks,
      trainingCount,
      recExposure
    };
  }, (artist) => xDim.value(artist, exposureByArtist.get(creatorKey(artist)), model), (artist) => yDim.value(artist, exposureByArtist.get(creatorKey(artist)), model));
  const totalCatalog = model.totalCatalogTracks || 1;
  const totalTraining = model.totalTrainingInteractions || 1;
  const totalExposure = d3.sum(exposureRows, (artist) => artist.exposure) || 1;
  return [...byCell].flatMap(([x, yMap]) => [...yMap].map(([y, value]) => {
    const artistGaps = value.artistRows.map((artist) => {
      const artistTrainingShare = num(artist.trainingCount) / totalTraining;
      const artistCatalogShare = num(artist.catalogTracks) / totalCatalog;
      const artistRecShare = num(exposureByArtist.get(creatorKey(artist))?.exposure) / totalExposure;
      return artistRecShare - (state.targetDistribution === "catalog" ? artistCatalogShare : artistTrainingShare);
    });
    const gapExtent = d3.extent(artistGaps);
    const first = value.artistRows[0] || {};
    const catalogShare = value.catalogTracks / totalCatalog;
    const trainingShare = value.trainingCount / totalTraining;
    const recShare = value.recExposure / totalExposure;
    const selectedTarget = state.targetDistribution === "catalog" ? catalogShare : trainingShare;
    return {
      x,
      y,
      xKey,
      yKey,
      artistRows: value.artistRows,
      country: xKey === "country" ? x : (yKey === "country" ? y : countryCode(first.country || "unknown")),
      gender: xKey === "gender" ? x : (yKey === "gender" ? y : genderCode(first.gender)),
      artists: value.artists,
      catalogTracks: value.catalogTracks,
      trainingCount: value.trainingCount,
      recExposure: value.recExposure,
      catalogShare,
      trainingShare,
      recShare,
      gapTraining: recShare - trainingShare,
      gapTarget: recShare - selectedTarget,
      proportionalGap: (recShare - selectedTarget) / Math.max(selectedTarget, 0.00001),
      gapStd: d3.deviation(artistGaps) || 0,
      gapMin: gapExtent[0] || 0,
      gapMax: gapExtent[1] || 0,
      exposedArtists: value.artistRows.filter((artist) => num(exposureByArtist.get(creatorKey(artist))?.exposure) > 0).length
    };
  }));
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
  const userGroupId = element.dataset.userGroupId;
  let opacity = base;
  if (state.hoverGroupId && groupId && groupId !== state.hoverGroupId) opacity = Math.min(opacity, 0.16);
  if (state.hoverGroupId && hasGroupIds && state.hoverGroupId !== "all" && !groupIds.includes(state.hoverGroupId)) opacity = Math.min(opacity, 0.16);
  if (state.hoverUserGroupId && userGroupId && userGroupId !== state.hoverUserGroupId) opacity = Math.min(opacity, 0.16);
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
  state.hoverUserGroupId = null;
  state.hoverProviderLabel = null;
  applyLinkedHover();
}

function setHoverArtistUserPair(artistGroupId, userGroupId) {
  state.hoverGroupId = artistGroupId;
  state.hoverUserGroupId = userGroupId;
  state.hoverProviderLabel = null;
  applyLinkedHover();
}

function clearFocusedArtistGroup() {
  if (state.focusGroupId === "all" && !state.selectedArtistKeys.size) return;
  state.focusGroupId = "all";
  state.selectedArtistKeys.clear();
  state.selectedUser = null;
  renderAll();
}

function isInteractiveClickTarget(target) {
  return Boolean(target.closest([
    "button",
    "input",
    "select",
    "textarea",
    "label",
    "a",
    ".group-chip",
    ".model-run-chip",
    ".panel-expand",
    ".panel-download",
    ".panel-modal",
    ".provider-point",
    ".provider-label",
    ".iteration-band",
    ".artist-atlas-cell",
    ".artist-cell",
    ".user-artist-cell",
    ".user-relation-bar",
    ".user-outcome-dot",
    ".user-evolution-line",
    ".user-evolution-point",
    ".artist-context-menu",
    ".user-band",
    ".artist-window-brush .selection",
    ".artist-window-brush .handle",
    ".artist-window-brush .overlay"
  ].join(",")));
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
  return model.users.filter((user) => groupMatches(group, user, model));
}

function rowsForUserGroup(model, group) {
  return model.users.filter((user) => userGroupMatches(group, user, model));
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

function focusUserGroup() {
  return state.userGroups.find((group) => group.id === state.focusUserGroupId) || state.userGroups[0];
}

function modelTabMeta(model) {
  if (model?.pending) return `${model.status || "queued"} | waiting`;
  const group = focusGroup();
  if (!model || !group) return "not loaded";
  const iteration = model.runIds.includes(state.selectedIteration) ? state.selectedIteration : latestIteration(model);
  const metric = cumulativeArtistRepresentationMetric(model, group, iteration);
  return `${model.runIds.length} iter. | ${d3.format(",")(model.artists?.length || 0)} creators | exposure bias ${biasTickFormat(targetGap(metric))} | rec. exposure ${d3.format(".1%")(metric.recShare || 0)}`;
}

function modelBiasSpread(model, iteration = latestIteration(model)) {
  const cells = artistDistributionCells(model, iteration, state.atlasX, state.atlasY)
    .filter((cell) => cell.artists && (cell.catalogTracks || cell.trainingCount || cell.recExposure));
  if (!cells.length) {
    return { absSpread: 0, under: 0, over: 0, exposedShare: 0 };
  }
  const gaps = cells.map((cell) => targetGap(cell));
  const absSpread = d3.sum(gaps, (gap) => Math.abs(gap)) / 2;
  const under = Math.abs(Math.min(0, d3.min(gaps) || 0));
  const over = Math.max(0, d3.max(gaps) || 0);
  const exposedCreators = d3.sum(cells, (cell) => cell.exposedArtists || 0);
  const creators = d3.sum(cells, (cell) => cell.artists || 0) || 1;
  return { absSpread, under, over, exposedShare: exposedCreators / creators };
}

function modelTabBars(model) {
  if (model?.pending) return `<span class="model-tab-waitbar"><span></span></span>`;
  const iteration = model.runIds.includes(state.selectedIteration) ? state.selectedIteration : latestIteration(model);
  const group = focusGroup();
  const metric = cumulativeArtistRepresentationMetric(model, group, iteration);
  const focusWidth = Math.min(100, Math.abs(targetGap(metric)) * 600);
  const exposureWidth = Math.min(100, metric.recShare * 100);
  return `
    <span class="model-tab-bars" aria-hidden="true">
      <span class="tab-mini-row"><b>exp. bias</b><span><i style="width:${focusWidth}%;--bar:${targetGap(metric) < 0 ? colors.red : colors.blue}"></i></span></span>
      <span class="tab-mini-row"><b>rec. exp.</b><span><i style="width:${exposureWidth}%;--bar:${colorForGroup(group)}"></i></span></span>
    </span>
  `;
}

function modelTabGlyph() {
  const artistGroup = focusGroup();
  return `<span class="model-tab-glyph" style="--tab-color:${colorForGroup(artistGroup || state.groups[0])}" aria-hidden="true"></span>`;
}

function selectedArtistNameSet(model) {
  return new Set(artistRowsForGroup(model, focusGroup()).map(creatorKey));
}

function distributionShare(dist = {}, selectedValues = [], normalizeKey = (value) => value) {
  const selected = new Set(selectedValues.map(normalizeKey).filter(Boolean));
  if (!selected.size) return null;
  return d3.sum(Object.entries(dist || {}), ([key, value]) => (
    selected.has(normalizeKey(key)) ? num(value) : 0
  ));
}

function userCohortCreatorTargetShare(model, artistGroup, userGroup) {
  if (!artistGroup || artistGroup.id === "all") return 1;
  const users = rowsForUserGroup(model, userGroup);
  if (!users.length) return 0;
  const artists = artistRowsForGroup(model, artistGroup);
  if (!artists.length) return 0;
  const countries = [...new Set(artists.map((artist) => countryCode(artist.country)).filter((value) => value && value !== "UNKNOWN"))];
  const genders = [...new Set(artists.map((artist) => genderCode(artist.gender)).filter((value) => value && value !== "unknown"))];
  const countryTarget = countries.length
    ? d3.mean(users, (user) => distributionShare(user.trainCountry, countries, countryCode) ?? 0)
    : null;
  const genderTarget = genders.length
    ? d3.mean(users, (user) => distributionShare(user.trainGender, genders, genderCode) ?? 0)
    : null;
  const components = [countryTarget, genderTarget].filter((value) => Number.isFinite(num(value, NaN)));
  if (!components.length) return targetShare(cumulativeArtistRepresentationMetric(model, artistGroup, latestIteration(model)));
  return Math.max(0, Math.min(1, components.reduce((product, value) => product * Math.max(0, num(value)), 1)));
}

function creatorPopularityBandForRecommendation(item, model) {
  const track = item?.track || {};
  const artistName = track.artist;
  const artist = artistName ? (model.artists || []).find((row) => row.artist === artistName) : null;
  const popularity = track.trainingPopularity ?? track.trainPopularity ?? artist?.trainingPopularity ?? artist?.trainPopularity;
  return popularityBand(popularity, model?.popularityThresholds?.creator);
}

function userArtistRelationMetric(model, userGroup, iteration, artistNames = selectedArtistNameSet(model)) {
  const users = rowsForUserGroup(model, userGroup);
  let totalExposure = 0;
  let selectedExposure = 0;
  let affectedUsers = 0;
  let popularityDeltaSum = 0;
  let popularityDeltaCount = 0;
  const recommendedCreators = new Set();
  const lowTailCreators = new Set();
  const rows = [];
  users.forEach((user) => {
    const run = user.runs.get(iteration);
    if (!run) return;
    let userTotal = 0;
    let userSelected = 0;
    (run.topItems || []).forEach((item) => {
      const exposure = num(item.exposure);
      userTotal += exposure;
      if (artistNames.has(creatorKey(item.track))) userSelected += exposure;
      if (item.track?.artist) {
        recommendedCreators.add(item.track.artist);
        if (creatorPopularityBandForRecommendation(item, model) === "low") lowTailCreators.add(item.track.artist);
      }
    });
    if (userSelected > 0) affectedUsers += 1;
    totalExposure += userTotal;
    selectedExposure += userSelected;
    const averageRunPopularity = d3.mean((model.runIds || []).map((runId) => user.runs.get(runId)?.popularity).filter((value) => Number.isFinite(num(value, NaN))), num);
    if (Number.isFinite(num(averageRunPopularity, NaN)) && Number.isFinite(num(user.trainPopularity, NaN))) {
      popularityDeltaSum += num(averageRunPopularity) - num(user.trainPopularity);
      popularityDeltaCount += 1;
    }
    rows.push({ user, run, userTotal, userSelected });
  });
  const exposureShare = totalExposure ? selectedExposure / totalExposure : 0;
  const iterationShares = (model.runIds || []).map((runId) => {
    let iterTotal = 0;
    let iterSelected = 0;
    users.forEach((user) => {
      const run = user.runs.get(runId);
      if (!run) return;
      (run.topItems || []).forEach((item) => {
        const exposure = num(item.exposure);
        iterTotal += exposure;
        if (artistNames.has(creatorKey(item.track))) iterSelected += exposure;
      });
    });
    return iterTotal ? iterSelected / iterTotal : 0;
  });
  const cumulativeAverageExposureShare = d3.mean(iterationShares, num) || 0;
  const activityValues = users
    .map((user) => finiteNumber(user.trainActivity))
    .filter((value) => value !== null);
  return {
    modelId: model.id,
    groupId: userGroup.id,
    group: userGroup,
    iteration,
    users: users.length,
    affectedUsers,
    totalExposure,
    selectedExposure,
    exposureShare,
    normalizedUserExposure: users.length ? selectedExposure / users.length : 0,
    exposureBias: exposureShare - cumulativeAverageExposureShare,
    cumulativeAverageExposureShare,
    popularityBias: popularityDeltaCount ? popularityDeltaSum / popularityDeltaCount : 0,
    userTrainPopularity: d3.mean(users, (user) => num(user.trainPopularity, NaN)) || 0,
    userActivity: activityValues.length ? d3.mean(activityValues) : null,
    hasUserActivity: activityValues.length > 0,
    longTailRatio: recommendedCreators.size ? lowTailCreators.size / recommendedCreators.size : 0,
    affectedShare: users.length ? affectedUsers / users.length : 0,
    ndcg: d3.mean(rows, (row) => row.run.ndcg) || 0,
    drift: d3.mean(rows, (row) => row.run.drift) || 0,
    diversity: d3.mean(rows, (row) => row.run.diversity) || 0
  };
}

function userArtistRelationWithBaseline(model, artistGroup, userGroup, iteration) {
  const artistNames = new Set(artistRowsForGroup(model, artistGroup).map(creatorKey));
  const relation = userArtistRelationMetric(model, userGroup, iteration, artistNames);
  const artistMetric = artistRepresentationMetric(model, artistGroup, iteration);
  const target = userCohortCreatorTargetShare(model, artistGroup, userGroup);
  return {
    ...relation,
    artistGroup,
    targetShare: target,
    exposureBias: relation.exposureShare - target,
    proportionalExposureBias: (relation.exposureShare - target) / Math.max(target, 0.00001),
    globalExposureBias: targetGap(artistMetric)
  };
}

function cumulativeUserArtistRelationMetric(model, userGroup, iteration, artistNames = selectedArtistNameSet(model)) {
  const users = rowsForUserGroup(model, userGroup);
  const cumulativeIterations = iterationsUntil(model, iteration);
  let totalExposure = 0;
  let selectedExposure = 0;
  let affectedUsers = 0;
  const affectedUserIds = new Set();
  users.forEach((user) => {
    cumulativeIterations.forEach((runId) => {
      const run = user.runs.get(runId);
      if (!run) return;
      let userSelected = 0;
      (run.topItems || []).forEach((item) => {
        const exposure = num(item.exposure);
        totalExposure += exposure;
        if (artistNames.has(creatorKey(item.track))) {
          selectedExposure += exposure;
          userSelected += exposure;
        }
      });
      if (userSelected > 0) affectedUserIds.add(user.user_id);
    });
  });
  affectedUsers = affectedUserIds.size;
  const exposureShare = totalExposure ? selectedExposure / totalExposure : 0;
  return {
    modelId: model.id,
    groupId: userGroup.id,
    group: userGroup,
    iteration,
    cumulativeIterations: cumulativeIterations.length,
    users: users.length,
    affectedUsers,
    totalExposure,
    selectedExposure,
    exposureShare,
    normalizedUserExposure: users.length ? selectedExposure / users.length : 0,
    affectedShare: users.length ? affectedUsers / users.length : 0
  };
}

function cumulativeUserArtistRelationWithBaseline(model, artistGroup, userGroup, iteration) {
  const artistNames = new Set(artistRowsForGroup(model, artistGroup).map(creatorKey));
  const relation = cumulativeUserArtistRelationMetric(model, userGroup, iteration, artistNames);
  const artistMetric = cumulativeArtistRepresentationMetric(model, artistGroup, iteration);
  const target = userCohortCreatorTargetShare(model, artistGroup, userGroup);
  return {
    ...relation,
    artistGroup,
    targetShare: target,
    exposureBias: relation.exposureShare - target,
    proportionalExposureBias: (relation.exposureShare - target) / Math.max(target, 0.00001),
    globalExposureBias: targetGap(artistMetric)
  };
}

function updateModelControls() {
  els.modelView.innerHTML = "";
  completedModels().forEach((model, index) => {
    const option = document.createElement("option");
    option.value = model.id;
    option.textContent = `${model.runName || model.label || model.id} (${model.runIds.length} iterations)`;
    els.modelView.appendChild(option);
  });
  els.modelView.value = state.activeModelId;
  if (els.modelTabs) {
    els.modelTabs.innerHTML = state.models.map((model, index) => `
      <button type="button" class="model-tab ${model.id === state.activeModelId ? "is-active" : ""} ${model.pending ? "is-pending" : ""}" data-model-tab="${model.id}" title="${model.runName || model.label || model.id}" ${model.pending ? "aria-busy=\"true\"" : ""}>
        <span class="model-tab-name">${index === 0 ? "Initial" : (model.runName || model.label || `Model ${index + 1}`)}${model.pending ? `<span class="tab-spinner" aria-hidden="true"></span>` : modelTabGlyph()}</span>
        <span class="model-tab-meta">${modelTabMeta(model)}</span>
        ${modelTabBars(model)}
      </button>
    `).join("") + `
      <button type="button" class="model-tab-add" data-add-model-tab aria-label="Create another model run">+</button>
    `;
    els.modelTabs.querySelectorAll("[data-model-tab]").forEach((button) => {
      button.addEventListener("click", () => {
        const targetModel = state.models.find((model) => model.id === button.dataset.modelTab);
        if (targetModel?.pending) return;
        state.activeModelId = button.dataset.modelTab;
        if (!activeModel().runIds.includes(state.selectedIteration)) state.selectedIteration = null;
        state.selectedArtistKeys.clear();
        state.selectedUser = null;
        state.compare = false;
        state.runControlOpen = false;
        renderAll();
      });
    });
    els.modelTabs.querySelector("[data-add-model-tab]")?.addEventListener("click", (event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const drawerWidth = Math.min(360, window.innerWidth - 24);
      state.runControlAnchor = {
        top: Math.min(window.innerHeight - 66, rect.bottom + 6),
        left: Math.max(12, Math.min(window.innerWidth - drawerWidth - 12, rect.left))
      };
      state.runControlOpen = true;
      renderAll();
    });
  }
  els.modelRunList.innerHTML = state.models.map((model, index) => `
    <button type="button" class="model-run-chip ${model.id === state.activeModelId ? "is-selected" : ""} ${model.pending ? "is-pending" : ""}" data-model-run="${model.id}">
      <span class="swatch" style="background:${index === 0 ? colors.avg : palette[index % palette.length]}"></span>
      <span><strong>${model.runName || model.label || model.id}</strong>${model.pending ? model.status || "queued" : `${model.runIds.length} iterations`}</span>
    </button>
  `).join("");
  els.modelRunList.querySelectorAll("[data-model-run]").forEach((button) => {
    button.addEventListener("click", () => {
      const targetModel = state.models.find((model) => model.id === button.dataset.modelRun);
      if (targetModel?.pending) return;
      state.activeModelId = button.dataset.modelRun;
      if (!activeModel().runIds.includes(state.selectedIteration)) state.selectedIteration = null;
      state.selectedArtistKeys.clear();
      state.selectedUser = null;
      state.compare = false;
      renderAll();
    });
  });
  if (els.runControlDrawer) {
    els.runControlDrawer.classList.toggle("is-open", state.runControlOpen);
    els.runControlDrawer.setAttribute("aria-hidden", state.runControlOpen ? "false" : "true");
    if (state.runControlAnchor) {
      els.runControlDrawer.style.top = `${state.runControlAnchor.top}px`;
      els.runControlDrawer.style.left = `${state.runControlAnchor.left}px`;
      els.runControlDrawer.style.right = "auto";
    }
  }
}

function renderGroupControls() {
  const model = activeModel();
  els.groupList.innerHTML = state.groups.map((group) => `
    <div class="group-chip selectable ${group.id === state.focusGroupId ? "is-selected" : ""}" data-focus-group="${group.id}" data-group-id="${group.id}" data-linked="true" data-base-opacity="1">
      <span class="swatch" style="background:${colorForGroup(group)}"></span>
      <span><strong>${group.name}</strong>${groupLabel(group)}</span>
      <span class="member-count">${artistRowsForGroup(model, group).length}</span>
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
    chip.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      const group = state.groups.find((entry) => entry.id === chip.dataset.focusGroup);
      openArtistContextMenu(event, artistRowsForGroup(model, group).map((artist) => artist.artist));
    });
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
  if (group.id === "all") return "all creators reference";
  if (group.artistNames?.length) return `${d3.format(",")(group.artistNames.length)} selected creators`;
  const bits = [];
  if (group.gender !== "any") bits.push(genderLabel(group.gender));
  if (group.countries.length) bits.push(group.countries.map(countryLabel).join(", "));
  return bits.join(" / ") || "all creator filters open";
}

function userGroupLabel(group) {
  if (group.id === "all-users") return "all users reference";
  const bits = [];
  if (group.gender !== "any") bits.push(genderLabel(group.gender));
  if (group.countries.length) bits.push(group.countries.map(countryLabel).join(", "));
  if (group.ageMin !== null || group.ageMax !== null) bits.push(`${group.ageMin ?? 0}-${group.ageMax ?? "any"} years`);
  return bits.join(" / ") || "all user filters open";
}

function colorForUserGroup(group) {
  return group.id === "all-users" ? colors.avg : colors.ink;
}

function strokeForUserGroup(group) {
  return group.id === "all-users" ? colors.avgInk : colors.ink;
}

const userPatternKinds = ["diagonal", "vertical", "horizontal", "dots", "cross", "grid", "steep"];

function userPatternKind(group) {
  if (group.pattern) return group.pattern;
  if (group.id === "all-users") return "solid";
  const customIndex = Math.max(0, state.userGroups.filter((item) => item.id !== "all-users").findIndex((item) => item.id === group.id));
  return userPatternKinds[customIndex % userPatternKinds.length];
}

function userPatternId(group) {
  return `user-pattern-${String(group.id).replace(/[^a-z0-9_-]/gi, "-")}`;
}

function userLineDash(group) {
  const kind = userPatternKind(group);
  if (kind === "vertical") return "2 4";
  if (kind === "horizontal") return "7 3";
  if (kind === "dots") return "1 5";
  if (kind === "cross") return "8 3 2 3";
  if (kind === "grid") return "4 2 1 2";
  if (kind === "steep") return "10 3";
  return null;
}

function addUserPatternDefs(svg, userGroups, stroke = colors.ink) {
  const defs = svg.append("defs");
  userGroups.forEach((group) => {
    const pattern = defs.append("pattern")
      .attr("id", userPatternId(group))
      .attr("patternUnits", "userSpaceOnUse")
      .attr("width", 8)
      .attr("height", 8);
    const kind = userPatternKind(group);
    if (kind === "solid") {
      pattern.append("rect").attr("width", 8).attr("height", 8).attr("fill", "rgba(255,255,255,0.22)");
      return;
    }
    if (kind === "diagonal") {
      pattern.append("path").attr("d", "M-2,8 L8,-2 M2,10 L10,2").attr("stroke", stroke).attr("stroke-width", 1.2).attr("opacity", 0.62);
    } else if (kind === "vertical") {
      pattern.append("path").attr("d", "M2,0 V8 M6,0 V8").attr("stroke", stroke).attr("stroke-width", 1).attr("opacity", 0.58);
    } else if (kind === "horizontal") {
      pattern.append("path").attr("d", "M0,2 H8 M0,6 H8").attr("stroke", stroke).attr("stroke-width", 1).attr("opacity", 0.58);
    } else if (kind === "dots") {
      pattern.append("circle").attr("cx", 2).attr("cy", 2).attr("r", 1).attr("fill", stroke).attr("opacity", 0.64);
      pattern.append("circle").attr("cx", 6).attr("cy", 6).attr("r", 1).attr("fill", stroke).attr("opacity", 0.64);
    } else if (kind === "cross") {
      pattern.append("path").attr("d", "M-2,8 L8,-2 M2,10 L10,2 M-2,0 L8,10 M2,-2 L10,6").attr("stroke", stroke).attr("stroke-width", 0.9).attr("opacity", 0.52);
    } else if (kind === "grid") {
      pattern.append("path").attr("d", "M0,2 H8 M0,6 H8 M2,0 V8 M6,0 V8").attr("stroke", stroke).attr("stroke-width", 0.8).attr("opacity", 0.48);
    } else {
      pattern.append("path").attr("d", "M0,8 L4,0 M4,8 L8,0").attr("stroke", stroke).attr("stroke-width", 1.1).attr("opacity", 0.58);
    }
  });
  return defs;
}

function renderUserGroupControls() {
  if (!els.userGroupList) return;
  const model = activeModel();
  els.userGroupList.innerHTML = state.userGroups.map((group) => `
    <div class="group-chip selectable ${group.id === state.focusUserGroupId ? "is-selected" : ""}" data-focus-user-group="${group.id}" data-linked="true" data-user-group-id="${group.id}" data-base-opacity="1">
      <span class="swatch user-pattern-swatch pattern-${userPatternKind(group)}"></span>
      <span><strong>${group.name}</strong>${userGroupLabel(group)}</span>
      <span class="member-count">${rowsForUserGroup(model, group).length}</span>
      ${group.id === "all-users" ? "<span></span>" : `<button class="tiny-button" data-remove-user-group="${group.id}">x</button>`}
    </div>
  `).join("");
  els.userGroupList.querySelectorAll("[data-focus-user-group]").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.focusUserGroupId = state.focusUserGroupId === chip.dataset.focusUserGroup ? "all-users" : chip.dataset.focusUserGroup;
      renderAll();
    });
    chip.addEventListener("mouseenter", () => {
      state.hoverUserGroupId = chip.dataset.focusUserGroup;
      applyLinkedHover();
    });
    chip.addEventListener("mouseleave", clearHover);
  });
  els.userGroupList.querySelectorAll("[data-remove-user-group]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      state.userGroups = state.userGroups.filter((group) => group.id !== button.dataset.removeUserGroup);
      if (!state.userGroups.some((group) => group.id === state.focusUserGroupId)) state.focusUserGroupId = "all-users";
      renderAll();
    });
  });
}

function updateMetrics() {
  const model = activeModel();
  const group = focusGroup();
  const iteration = latestIteration(model);
  const metric = artistRepresentationMetric(model, group, iteration);
  document.querySelector("#metricUsers").textContent = d3.format(",")(metric.artists);
  document.querySelector("#metricRuns").textContent = d3.format(",")(model.runIds.length);
  document.querySelector("#metricNdcg").textContent = pct(metric.recShare);
  document.querySelector("#metricBias").textContent = d3.format("+.1%")(targetGap(metric));
}

function updateActiveSummary() {
  if (!els.activeSummary) return;
  const model = activeModel();
  const artistGroup = focusGroup();
  const userGroup = focusUserGroup();
  if (!model) {
    els.activeSummary.textContent = "No model loaded.";
    return;
  }
  const iteration = latestIteration(model);
  const metric = artistRepresentationMetric(model, artistGroup, iteration);
  els.activeSummary.textContent = `${model.runName || model.label || model.id} | ${model.runIds.length} iterations | ${d3.format(",")(model.artists?.length || 0)} creators | ${d3.format(",")(model.users?.length || 0)} users | iteration ${iteration} | creators: ${artistGroup.name} (${metric.artists}) | users: ${userGroup.name} | exposure bias ${biasTickFormat(targetGap(metric))}`;
}

function panelExportName(panel) {
  const title = panel.querySelector(".title-with-icon")?.textContent?.trim();
  const className = [...panel.classList].find((name) => !["panel", "compact", "panel-group", "panel-user", "panel-provider"].includes(name));
  return (title || className || "vista-panel")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "vista-panel";
}

async function downloadPanelPng(panel) {
  const svg = panel.querySelector("svg");
  if (!svg) throw new Error("No SVG chart was found in this panel.");
  const bounds = svg.getBoundingClientRect();
  const rawWidth = num(svg.getAttribute("width"), bounds.width || svg.clientWidth || 900);
  const rawHeight = num(svg.getAttribute("height"), bounds.height || svg.clientHeight || 520);
  const width = Math.max(1, rawWidth);
  const height = Math.max(1, rawHeight);
  const scale = 3;
  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.setAttribute("width", width);
  clone.setAttribute("height", height);
  clone.setAttribute("viewBox", svg.getAttribute("viewBox") || `0 0 ${width} ${height}`);
  const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  background.setAttribute("x", "0");
  background.setAttribute("y", "0");
  background.setAttribute("width", String(width));
  background.setAttribute("height", String(height));
  background.setAttribute("fill", "#ffffff");
  clone.insertBefore(background, clone.firstChild);
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = `
    .axis text{fill:#667075;font-size:10px;font-family:Aptos,Segoe UI,Arial,sans-serif}
    .axis path,.axis line,.grid line{stroke:#c9d0c8}
    .axis-label{fill:#667075;font-size:11px;font-weight:650;font-family:Aptos,Segoe UI,Arial,sans-serif}
    .metric-label{fill:#667075;font-size:11px;font-weight:760;font-family:Aptos,Segoe UI,Arial,sans-serif}
    text{font-family:Aptos,Segoe UI,Arial,sans-serif}
  `;
  clone.insertBefore(style, clone.firstChild);
  const serialized = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
  const svgBlob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("The chart SVG could not be converted into an image."));
      image.src = svgUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas rendering is unavailable in this browser.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pngBlob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The browser could not encode the PNG."));
      }, "image/png", 1);
    });
    const pngUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `${panelExportName(panel)}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

function downloadTextFile(text, filename, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function installPanelExpanders() {
  const modal = document.querySelector("#panelModal");
  const body = document.querySelector("#panelModalBody");
  if (!modal || !body) return;
  document.querySelectorAll(".main-grid > .panel:not(.group-bars):not(.set-overlap):not(.user-sketch):not(.user-detail):not(.provider-ranks), .user-grid > .panel").forEach((panel) => {
    const title = panel.querySelector(".panel-title");
    if (!title) return;
    if (panel.querySelector(".chart") && !title.querySelector(".panel-download")) {
      const download = document.createElement("button");
      download.type = "button";
      download.className = "panel-download";
      download.textContent = "PNG";
      download.setAttribute("aria-label", "Download high-resolution PNG");
      download.addEventListener("click", (event) => {
        event.stopPropagation();
        downloadPanelPng(panel).catch((error) => {
          const svg = panel.querySelector("svg");
          if (svg) {
            const clone = svg.cloneNode(true);
            clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
            const serialized = `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`;
            downloadTextFile(serialized, `${panelExportName(panel)}.svg`, "image/svg+xml;charset=utf-8");
            alert(`PNG export failed: ${error.message}\nExported SVG instead.`);
          } else {
            alert(`PNG export failed: ${error.message}`);
          }
        });
      });
      title.appendChild(download);
    }
    if (!title.querySelector(".panel-expand")) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "panel-expand";
      button.setAttribute("aria-label", "Enlarge panel");
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        body.innerHTML = "";
        const clone = panel.cloneNode(true);
        clone.querySelectorAll(".panel-expand,.panel-download").forEach((node) => node.remove());
        body.appendChild(clone);
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
      });
      title.appendChild(button);
    }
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
    .call(d3.axisBottom(x).tickFormat((d) => d));
  addAxisLabels(frame, "iteration", "metric value");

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
    .on("mousemove", (event, d) => showTip(event, `<strong>User ${d.user.user_id}</strong><br>${countryLabel(d.user.country)}, ${d.user.gender}, ${d.user.age}<br>${xAxis.label}: ${fmt(d.xValue)}<br>${yAxis.label}: ${fmt(d.yValue)}`))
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
  const artists = cumulativeArtistExposureForRun(model, iteration);
  const maxExposure = d3.max(artists, (d) => d.exposure) || 1;
  const focusedGroup = focusGroup();
  const focusedKeys = new Set(artistRowsForGroup(model, focusedGroup).map(creatorKey));
  const exposureByCreator = new Map(artists.map((artist) => [creatorKey(artist), artist]));
  const positiveRows = artists.filter((d) => d.exposure > 0);
  const topRows = positiveRows.sort((a, b) => d3.descending(a.exposure, b.exposure)).slice(0, 420);
  const focusedRows = focusedGroup.id === "all" ? [] : artistRowsForGroup(model, focusedGroup).map((artist) => {
    const exposureRow = exposureByCreator.get(creatorKey(artist));
    return {
      ...artist,
      ...exposureRow,
      artist: creatorName(exposureRow || artist),
      country: exposureRow?.country || artist.country,
      gender: exposureRow?.gender || artist.gender,
      trainPopularity: num(exposureRow?.trainPopularity ?? exposureRow?.trainingPopularity ?? artist.trainPopularity ?? artist.trainingPopularity, 0.0001),
      trainingPopularity: num(exposureRow?.trainingPopularity ?? exposureRow?.trainPopularity ?? artist.trainingPopularity ?? artist.trainPopularity, 0.0001),
      exposure: num(exposureRow?.exposure, 0)
    };
  })
    .sort((a, b) => d3.descending(a.exposure, b.exposure))
    .slice(0, 260);
  const rows = [...new Map([...topRows, ...focusedRows].map((d) => [creatorKey(d), d])).values()];
  const frame = chartFrame("#artistScatter", { top: 10, right: 86, bottom: 46, left: 58 });
  if (!rows.length) {
    frame.svg.append("text")
      .attr("x", frame.width / 2)
      .attr("y", frame.height / 2)
      .attr("text-anchor", "middle")
      .attr("fill", colors.muted)
      .attr("font-size", 12)
      .attr("font-weight", 700)
      .text("No positive creator exposure available for this iteration.");
    return;
  }
  const positiveTrain = rows.map((d) => Math.max(0.0001, num(d.trainPopularity, 0.0001))).filter(Number.isFinite);
  const positiveExposure = rows.map((d) => Math.max(0.0001, num(d.exposure, 0.0001))).filter(Number.isFinite);
  const xDomain = d3.extent(positiveTrain);
  const yDomain = d3.extent(positiveExposure);
  if (!Number.isFinite(xDomain[0]) || !Number.isFinite(xDomain[1])) xDomain.splice(0, 2, 0.0001, 0.001);
  if (!Number.isFinite(yDomain[0]) || !Number.isFinite(yDomain[1])) yDomain.splice(0, 2, 0.0001, 0.001);
  if (xDomain[0] <= 0) xDomain[0] = 0.0001;
  if (yDomain[0] <= 0) yDomain[0] = 0.0001;
  if (xDomain[0] === xDomain[1]) {
    xDomain[0] = Math.max(0.0001, xDomain[0] / 10);
    xDomain[1] = xDomain[1] * 10;
  }
  if (yDomain[0] === yDomain[1]) {
    yDomain[0] = Math.max(0.0001, yDomain[0] / 10);
    yDomain[1] = yDomain[1] * 10;
  }
  const x = d3.scaleLog().domain(xDomain).range([0, frame.innerWidth]);
  const y = d3.scaleLog().domain(yDomain).range([frame.innerHeight, 0]);
  const tickFormat = (value) => {
    if (value < 0.001) return d3.format(".4f")(value);
    if (value < 0.01) return d3.format(".3f")(value);
    if (value < 1) return d3.format(".2f")(value);
    return d3.format(".1f")(value);
  };
  const sensibleLogTicks = (domain) => {
    const [min, max] = domain;
    if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max <= 0) return [0.0001, 0.001, 0.01];
    const powers = d3.range(Math.floor(Math.log10(min)), Math.ceil(Math.log10(max)) + 1)
      .map((power) => Math.pow(10, power))
      .filter((value) => value >= min * 0.98 && value <= max * 1.02);
    if (powers.length >= 2) return powers;
    const middle = Math.pow(10, (Math.log10(min) + Math.log10(max)) / 2);
    return [...new Set([min, middle, max]
      .filter((value) => Number.isFinite(value) && value > 0)
      .map((value) => Number(value.toPrecision(2))))];
  };
  const xTicks = sensibleLogTicks(xDomain);
  const yTicks = sensibleLogTicks(yDomain);

  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).tickValues(yTicks).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g").attr("class", "grid").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).tickValues(xTicks).tickSize(-frame.innerHeight).tickFormat(""));
  frame.g.append("g").attr("class", "axis").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).tickValues(xTicks).tickFormat(tickFormat));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickValues(yTicks).tickFormat(tickFormat));
  addAxisLabels(frame, "training popularity (log scale)", "exposure share (log scale)");
  const diagonalStart = Math.max(xDomain[0], yDomain[0]);
  const diagonalEnd = Math.min(xDomain[1], yDomain[1]);
  if (diagonalStart < diagonalEnd) {
    frame.g.append("line")
      .attr("x1", x(diagonalStart))
      .attr("y1", y(diagonalStart))
      .attr("x2", x(diagonalEnd))
      .attr("y2", y(diagonalEnd))
      .attr("stroke", colors.ink)
      .attr("stroke-opacity", 0.42)
      .attr("stroke-width", 1.2)
      .attr("stroke-dasharray", "4 4")
      .attr("pointer-events", "none");
    frame.g.append("text")
      .attr("x", Math.min(frame.innerWidth - 72, x(diagonalEnd)))
      .attr("y", Math.max(10, y(diagonalEnd) - 6))
      .attr("text-anchor", "end")
      .attr("fill", colors.muted)
      .attr("font-size", 9)
      .attr("font-weight", 760)
      .text("exposure = popularity");
  }
  const artistBrush = d3.brush()
    .extent([[0, 0], [frame.innerWidth, frame.innerHeight]])
    .on("end", (event) => {
      if (!event.selection) return;
      const [[x0, y0], [x1, y1]] = event.selection;
      const brushed = rows.filter((d) => {
        const px = x(Math.max(0.0001, d.trainPopularity));
        const py = y(Math.max(0.0001, d.exposure));
        return px >= x0 && px <= x1 && py >= y0 && py <= y1;
      });
      createArtistGroupFromSelection(brushed, Boolean(event.sourceEvent?.shiftKey));
      renderAll();
    });
  frame.g.append("g").attr("class", "artist-window-brush").call(artistBrush);
  const providerPoints = frame.g.selectAll("g.provider-point").data(rows).join("g")
    .attr("class", "provider-point")
    .attr("data-linked", "true")
    .attr("data-provider-label", (d) => d.artist)
    .attr("data-group-ids", (d) => providerGroupMemberships(d, model).map((group) => group.id).join(","))
    .attr("data-base-opacity", 0.86)
    .attr("transform", (d) => `translate(${x(Math.max(0.0001, d.trainPopularity))},${y(Math.max(0.0001, d.exposure))})`)
    .on("mouseenter", (_, d) => setHoverProvider(d.artist))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.artist}</strong><br>${countryLabel(d.country)}, ${d.gender}<br>exposure share ${pct(d.exposure)}<br>train popularity ${fmt(d.trainPopularity, 5)}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    })
    .on("click", (event, d) => {
      event.stopPropagation();
      createArtistGroupFromSelection([d], event.shiftKey);
      renderAll();
    })
    .on("contextmenu", (event, d) => {
      event.preventDefault();
      openArtistContextMenu(event, [d.artist]);
    });
  const selectedCreatorKeys = creatorKeySet(state.selectedArtistKeys);
  providerPoints.each(function(d) {
    const radius = exposureRadiusScale(maxExposure, [3, 9])(d.exposure);
    const node = d3.select(this);
    drawMembershipGlyph(node, providerGroupMemberships(d, model), radius, 0.72);
    node.append("circle")
      .attr("r", radius + 0.7)
      .attr("fill", "none")
      .attr("stroke", "#fff")
      .attr("stroke-width", 0.8);
    if (selectedCreatorKeys.has(creatorKey(d))) {
      node.append("circle")
        .attr("class", "artist-selection-ring")
        .attr("r", radius + 3.2)
        .attr("fill", "none")
        .attr("stroke", colors.ink)
        .attr("stroke-width", 1.6);
    }
  });
  const placedLabels = [];
  const focusedNames = new Set(artistRowsForGroup(model, focusedGroup).map(creatorKey));
  const labelSource = focusedGroup.id === "all"
    ? rows.slice(0, 18)
    : rows.filter((row) => focusedNames.has(creatorKey(row))).slice(0, 10);
  const labelRows = labelSource.map((row) => {
    const label = row.artist.length > 15 ? `${row.artist.slice(0, 14)}.` : row.artist;
    const labelX = Math.max(2, Math.min(frame.innerWidth - 82, x(Math.max(0.0001, row.trainPopularity)) + 7));
    const labelY = Math.max(9, Math.min(frame.innerHeight - 6, y(Math.max(0.0001, row.exposure)) - 5));
    return { ...row, label, labelX, labelY, labelWidth: label.length * 5.2, labelHeight: 10 };
  }).filter((row) => {
    const box = { x0: row.labelX - 1, x1: row.labelX + row.labelWidth + 1, y0: row.labelY - 9, y1: row.labelY + 3 };
    const overlaps = placedLabels.some((other) => !(box.x1 < other.x0 || box.x0 > other.x1 || box.y1 < other.y0 || box.y0 > other.y1));
    if (!overlaps) placedLabels.push(box);
    return !overlaps;
  }).slice(0, 8);
  frame.g.selectAll("text.provider-label").data(labelRows).join("text")
    .attr("class", "provider-label")
    .attr("data-linked", "true")
    .attr("data-provider-label", (d) => d.artist)
    .attr("data-group-ids", (d) => providerGroupMemberships(d, model).map((group) => group.id).join(","))
    .attr("data-base-opacity", 1)
    .attr("x", (d) => d.labelX)
    .attr("y", (d) => d.labelY)
    .attr("fill", labelColorForProvider)
    .attr("font-size", 9)
    .attr("font-weight", 720)
    .attr("pointer-events", "all")
    .style("cursor", "pointer")
    .text((d) => d.label)
    .on("mouseenter", (_, d) => setHoverProvider(d.artist))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.artist}</strong><br>${countryLabel(d.country)}, ${d.gender}<br>exposure share ${pct(d.exposure)}<br>train popularity ${fmt(d.trainPopularity, 5)}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    })
    .on("click", (event, d) => {
      event.stopPropagation();
      createArtistGroupFromSelection([d], event.shiftKey);
      renderAll();
    })
    .on("contextmenu", (event, d) => {
      event.preventDefault();
      openArtistContextMenu(event, [d.artist]);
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
    document.querySelector("#providerGlyphs").innerHTML = `<div class="empty-state">No top-10 creators available for the current run.</div>`;
    return;
  }
  const frame = chartFrame("#providerGlyphs", { top: 8, right: 10, bottom: 68, left: 76 });
  const x = d3.scaleBand().domain(artists.map((d) => d.label)).range([0, frame.innerWidth]).padding(0.15);
  const y = d3.scaleBand().domain(groups.map((d) => d.id)).range([0, frame.innerHeight]).padding(0.22);
  const shortLabel = (label) => label.length > 8 ? `${label.slice(0, 8)}.` : label;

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
  addAxisLabels(frame, "creator in top-10 union", "group");
  applyLinkedHover();
}

function groupTopExposure(model, group, iteration, rankLimit = 10, mode = "artist") {
  const exposure = new Map();
  rowsForGroup(model, group).forEach((user) => {
    const run = user.runs.get(iteration);
    (run?.topItems || []).forEach((item) => {
      if (!item.track || num(item.rank) > rankLimit) return;
      const title = item.track.title || `item ${item.track.track_id}`;
      const artist = item.track.artist || "unknown creator";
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
  const modeLabel = mode === "song" ? "song" : "creator";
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
    .call(d3.axisBottom(x).tickSize(0).tickFormat((label) => label.length > 8 ? `${label.slice(0, 8)}.` : label))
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
  const panel = document.querySelector("#userPanel");
  const label = document.querySelector("#selectedUserLabel");
  if (!panel || !label) return;
  const model = activeModel();
  const iteration = latestIteration(model);
  const user = state.selectedUser || rowsForGroup(model, focusGroup())[0];
  if (!user) {
    panel.innerHTML = `<div class="empty-state">No users match the focused group.</div>`;
    return;
  }
  state.selectedUser = user;
  const run = user.runs.get(iteration);
  const songs = (run?.topItems || []).slice(0, 10);
  const userMemberships = userGroupMemberships(user);
  const userColors = membershipColors(userMemberships);
  const userBg = stripedBackground(userColors, colors.avg);
  label.textContent = `user ${user.user_id}`;
  panel.innerHTML = `
    <div class="user-card" style="--user-bg:${userBg}">
      <div><strong>${fmt(run?.ndcg)}</strong>NDCG@10</div>
      <div><strong>${fmt(run?.drift)}</strong>drift</div>
      <div><strong>${fmt(run?.diversity)}</strong>diversity</div>
    </div>
    <div>${countryLabel(user.country)}, ${user.gender}, age ${user.age}. Training popularity ${fmt(user.trainPopularity, 5)}.</div>
    <div class="song-list">
      ${songs.map((song) => `
        <div class="song-row" style="--provider-bg:${pieBackground(membershipColors(providerGroupMemberships(song.track || {})), "#fbfcfa")}">
          <span>#${song.rank}</span>
          <span>${song.track?.artist || "unknown"}</span>
          <span>${song.track?.country ? countryLabel(song.track.country) : "-"} / ${song.track?.gender || "-"}</span>
        </div>
      `).join("")}
    </div>
  `;
}

function renderArtistTrajectory(animate = false) {
  const frame = chartFrame("#trajectoryChart", { top: 10, right: 34, bottom: 46, left: 58 });
  const duration = motionDuration(animate);
  const previousSnapshot = chartMotionSnapshots.get("artistTrajectory");
  if (els.trajectoryMode) els.trajectoryMode.value = state.trajectoryMode;
  let data = allCumulativeArtistMetrics().filter((row) => row.artists);
  const groupedCreatorData = data.filter((row) => row.group?.id !== "all");
  if (groupedCreatorData.length) data = groupedCreatorData;
  const iterations = [...new Set(data.map((row) => row.iteration))].sort(d3.ascending);
  const x = d3.scalePoint().domain(iterations).range([0, frame.innerWidth]).padding(0.45);
  const activeIteration = latestIteration(activeModel());
  const trajectoryValue = (row) => state.trajectoryMode === "exposure" ? row.recShare || 0 : proportionalTargetGap(row);
  const trajectoryFormat = state.trajectoryMode === "exposure" ? pct : d3.format("+.0%");
  const trajectoryLabel = state.trajectoryMode === "exposure" ? "cumulative exposure share" : "proportional cumulative exposure gap";
  const y = d3.scaleLinear()
    .domain(state.trajectoryMode === "exposure"
      ? paddedPositiveDomain(data.map(trajectoryValue), 0.005)
      : paddedZeroDomain(data.map(trajectoryValue), 0.08))
    .nice()
    .range([frame.innerHeight, 0]);
  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(5).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g")
    .attr("class", "axis iteration-axis")
    .attr("transform", `translate(0,${frame.innerHeight})`)
    .call(d3.axisBottom(x).tickFormat((d) => d));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(5).tickFormat(trajectoryFormat));
  frame.g.append("line")
    .attr("x1", 0).attr("x2", frame.innerWidth)
    .attr("y1", y(0)).attr("y2", y(0))
    .attr("stroke", colors.ink)
    .attr("stroke-opacity", 0.45);
  addAxisLabels(frame, "iterations", trajectoryLabel);

  const step = iterations.length > 1 ? Math.abs(x(iterations[1]) - x(iterations[0])) : frame.innerWidth * 0.55;
  frame.g.selectAll("rect.iteration-band").data(iterations).join("rect")
    .attr("class", (d) => `iteration-band${d === activeIteration ? " is-active-iteration" : ""}`)
    .attr("x", (d) => x(d) - step / 2)
    .attr("y", 0)
    .attr("width", step)
    .attr("height", frame.innerHeight)
    .attr("rx", 5)
    .attr("fill", (d) => d === activeIteration ? "rgba(173, 211, 185, 0.34)" : "transparent")
    .attr("stroke", (d) => d === activeIteration ? colors.ink : "none")
    .attr("stroke-opacity", 0.2)
    .attr("pointer-events", "all")
    .style("cursor", "pointer")
    .on("click", (event, iteration) => {
      state.selectedIteration = iteration;
      renderAll();
    });

  const grouped = d3.group(data, (d) => `${d.modelId}-${d.groupId}`);
  const line = d3.line()
    .x((d) => x(d.iteration))
    .y((d) => y(trajectoryValue(d)))
    .curve(d3.curveCatmullRom.alpha(0.55));
  const previousLine = (seriesId) => d3.line()
    .x((d) => x(d.iteration))
    .y((d) => previousMotionPoint(previousSnapshot, seriesId, d.iteration)?.y ?? y(trajectoryValue(d)))
    .curve(d3.curveCatmullRom.alpha(0.55));
  [...grouped].forEach(([, rows]) => {
    const group = rows[0].group;
    const seriesId = `${rows[0].modelId}-${rows[0].groupId}`;
    const previousSeries = previousSnapshot?.get(seriesId);
    const targetStroke = strokeForGroup(group);
    const isFocused = state.focusGroupId === "all" || group.id === state.focusGroupId;
    const path = frame.g.append("path")
      .datum(rows)
      .attr("data-linked", "true")
      .attr("data-group-id", group.id)
      .attr("data-base-opacity", group.id === "all" ? 0.9 : (isFocused ? 0.9 : 0.28))
      .attr("fill", "none")
      .attr("stroke", duration ? (previousSeries?.color || targetStroke) : targetStroke)
      .attr("stroke-width", group.id === "all" ? 2.6 : (isFocused ? 3 : 1.8))
      .attr("stroke-dasharray", state.compare && rows[0].modelId !== state.activeModelId ? "5 5" : null)
      .attr("pointer-events", "stroke")
      .style("cursor", "pointer")
      .attr("stroke-opacity", duration ? 0.2 : 1)
      .attr("d", duration && previousSeries ? previousLine(seriesId)(rows) : line(rows))
      .on("click", (event, lineRows) => {
        event.stopPropagation();
        const groupId = lineRows[0]?.group?.id;
        if (!groupId) return;
        state.focusGroupId = state.focusGroupId === groupId ? "all" : groupId;
        renderAll();
      })
      .on("mouseenter", (_, lineRows) => {
        const groupId = lineRows[0]?.group?.id;
        if (groupId) setHoverGroup(groupId);
      })
      .on("mousemove", (event, lineRows) => {
        const d = lineRows.find((row) => row.iteration === activeIteration) || lineRows[lineRows.length - 1];
        if (!d) return;
        showTip(event, `<strong>${d.group.name}</strong><br>iteration ${d.iteration}<br>${d.cumulativeIterations} iterations accumulated<br>${d.artists} creators<br>target proportion ${pct(targetShare(d))}<br>cumulative recommendation exposure ${pct(d.recShare)}<br>${trajectoryFormat(trajectoryValue(d))} ${trajectoryLabel}`);
      })
      .on("mouseleave", () => {
        hideTip();
        clearHover();
      });
    if (duration) {
      path.transition()
        .duration(duration)
        .ease(d3.easeCubicOut)
        .attr("stroke-opacity", 1)
        .attr("stroke", targetStroke)
        .attr("d", line(rows));
    }
  });
  const points = frame.g.selectAll("circle.iteration-point").data(data.filter((row) => row.iteration === activeIteration)).join("circle")
    .attr("class", "iteration-point")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.group.id)
    .attr("data-base-opacity", 0.95)
    .attr("cx", (d) => x(d.iteration))
    .attr("cy", (d) => duration ? (previousMotionPoint(previousSnapshot, `${d.modelId}-${d.groupId}`, d.iteration)?.y ?? y(trajectoryValue(d))) : y(trajectoryValue(d)))
    .attr("r", (d) => duration ? (previousMotionPoint(previousSnapshot, `${d.modelId}-${d.groupId}`, d.iteration)?.r ?? 2.6) : (d.group.id === state.focusGroupId || state.focusGroupId === "all" ? 4 : 2.6))
    .attr("fill", (d) => duration ? (previousMotionPoint(previousSnapshot, `${d.modelId}-${d.groupId}`, d.iteration)?.color || strokeForGroup(d.group)) : strokeForGroup(d.group))
    .attr("stroke", colors.paper)
    .attr("stroke-width", 1.5)
    .on("mouseenter", (_, d) => setHoverGroup(d.group.id))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.group.name}</strong><br>iteration ${d.iteration}<br>${d.cumulativeIterations} iterations accumulated<br>${d.artists} creators<br>target proportion ${pct(targetShare(d))}<br>cumulative recommendation exposure ${pct(d.recShare)}<br>${trajectoryFormat(trajectoryValue(d))} ${trajectoryLabel}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  if (duration) {
    points.transition()
      .duration(duration)
      .ease(d3.easeCubicOut)
      .attr("cy", (d) => y(trajectoryValue(d)))
      .attr("r", (d) => d.group.id === state.focusGroupId || state.focusGroupId === "all" ? 4 : 2.6)
      .attr("fill", (d) => strokeForGroup(d.group));
  }
  chartMotionSnapshots.set("artistTrajectory", new Map([...grouped].map(([seriesId, rows]) => {
    const group = rows[0].group;
    const radius = group.id === state.focusGroupId || state.focusGroupId === "all" ? 4 : 2.6;
    const color = strokeForGroup(group);
    return [seriesId, {
      color,
      points: new Map(rows.map((row) => [row.iteration, { y: y(trajectoryValue(row)), r: radius, color }]))
    }];
  })));
  applyLinkedHover();
}

function renderArtistRepresentativenessAtlas() {
  const model = activeModel();
  const iteration = latestIteration(model);
  const node = document.querySelector("#groupLens");
  if (els.targetDistribution) els.targetDistribution.value = state.targetDistribution;
  if (els.atlasY) els.atlasY.value = state.atlasY;
  const xDim = atlasDim(state.atlasX);
  const yDim = atlasDim(state.atlasY);
  let rawCells = artistDistributionCells(model, iteration, state.atlasX, state.atlasY)
    .filter((cell) => cell.catalogTracks || cell.trainingCount || cell.recExposure)
    .map((cell) => ({
      ...cell,
      id: `${cell.x}-${cell.y}`,
      gapTarget: targetGap(cell),
      proportionalGap: proportionalTargetGap(cell),
      salience: state.atlasRelativeEncoding
        ? Math.abs(proportionalTargetGap(cell))
        : Math.max(Math.abs(targetGap(cell)), cell.recShare, cell.trainingShare, cell.catalogShare)
    }));
  const genderDimensionVisible = state.atlasX === "gender" || state.atlasY === "gender";
  const visibleGenderSet = state.showExtendedArtistGenders ? null : new Set(["f", "m"]);
  if (genderDimensionVisible && visibleGenderSet) {
    rawCells = rawCells.filter((cell) => (cell.xKey !== "gender" || visibleGenderSet.has(cell.x)) && (cell.yKey !== "gender" || visibleGenderSet.has(cell.y)));
  }
  if (!rawCells.length) {
    node.innerHTML = `<div class="empty-state">No creator distribution available for the selected dimensions.</div>`;
    return;
  }
  const xRows = [...d3.rollup(rawCells, (rows) => ({
    x: rows[0].x,
    country: rows[0].x,
    salience: state.atlasRelativeEncoding
      ? Math.abs((d3.sum(rows, (row) => row.recShare) - (state.targetDistribution === "catalog" ? d3.sum(rows, (row) => row.catalogShare) : d3.sum(rows, (row) => row.trainingShare))) / Math.max(state.targetDistribution === "catalog" ? d3.sum(rows, (row) => row.catalogShare) : d3.sum(rows, (row) => row.trainingShare), 0.00001))
      : d3.max(rows, (row) => row.salience) || 0,
    gapTraining: d3.sum(rows, (row) => row.recShare) - d3.sum(rows, (row) => row.trainingShare),
    gapTarget: d3.sum(rows, (row) => row.recShare) - (state.targetDistribution === "catalog" ? d3.sum(rows, (row) => row.catalogShare) : d3.sum(rows, (row) => row.trainingShare)),
    proportionalGap: (d3.sum(rows, (row) => row.recShare) - (state.targetDistribution === "catalog" ? d3.sum(rows, (row) => row.catalogShare) : d3.sum(rows, (row) => row.trainingShare))) / Math.max(state.targetDistribution === "catalog" ? d3.sum(rows, (row) => row.catalogShare) : d3.sum(rows, (row) => row.trainingShare), 0.00001),
    recShare: d3.sum(rows, (row) => row.recShare),
    artists: d3.sum(rows, (row) => row.artists)
  }), (row) => row.x).values()].filter((row) => row.artists > 0);
  if (!xRows.length) {
    node.innerHTML = `<div class="empty-state">No creator columns with catalog creators are available.</div>`;
    return;
  }
  xRows.forEach((row) => {
    row.groupLabel = state.atlasX === "country" ? countryGroupLabel(row.x, row) : "";
  });
  xRows.sort((a, b) => {
    if (state.atlasX === "country" && state.atlasGrouping !== "none") {
      const groupOrder = d3.ascending(a.groupLabel, b.groupLabel);
      if (groupOrder) return groupOrder;
    }
    if (state.atlasX === "country") return compareAtlasCountries(a, b);
    const gapKey = state.atlasRelativeEncoding ? "proportionalGap" : "gapTarget";
    if (state.atlasOrder === "under") return d3.ascending(a[gapKey], b[gapKey]) || xDim.order(a.x, b.x);
    if (state.atlasOrder === "over") return d3.descending(a[gapKey], b[gapKey]) || xDim.order(a.x, b.x);
    if (state.atlasOrder === "exposure") return d3.descending(a.recShare, b.recShare) || xDim.order(a.x, b.x);
    if (state.atlasOrder === "artists") return d3.descending(a.artists, b.artists) || xDim.order(a.x, b.x);
    if (state.atlasOrder === "name") return xDim.order(a.x, b.x);
    return d3.descending(a.salience, b.salience) || xDim.order(a.x, b.x);
  });
  const xRowsVisible = xRows;
  const xValues = xRowsVisible.map((row) => row.x);
  const yValues = [...new Set(rawCells.map((cell) => cell.y))]
    .sort(yDim.order);
  const availableExtendedGenders = genderDimensionVisible
    ? [...new Set(artistDistributionCells(model, iteration, state.atlasX, state.atlasY)
      .flatMap((cell) => [cell.xKey === "gender" ? cell.x : null, cell.yKey === "gender" ? cell.y : null])
      .filter(Boolean))]
      .filter((gender) => !["f", "m"].includes(gender))
    : [];
  const toggle = document.querySelector("#atlasGenderToggle");
  if (toggle) {
    toggle.hidden = !genderDimensionVisible;
    toggle.disabled = !availableExtendedGenders.length;
    toggle.title = availableExtendedGenders.length ? "" : "No hidden categories in the current matrix.";
    toggle.textContent = state.showExtendedArtistGenders ? "hide extra categories" : "show all categories";
    toggle.setAttribute("aria-pressed", String(state.showExtendedArtistGenders));
  }
  if (els.atlasRelativeEncoding) {
    els.atlasRelativeEncoding.checked = state.atlasRelativeEncoding;
  }
  const cellByKey = new Map(rawCells.map((cell) => [`${cell.x}-${cell.y}`, cell]));
  const cells = yValues.flatMap((y) => xValues.map((x) => cellByKey.get(`${x}-${y}`) || {
    id: `${x}-${y}`,
    x,
    y,
    xKey: state.atlasX,
    yKey: state.atlasY,
    country: state.atlasX === "country" ? x : (state.atlasY === "country" ? y : ""),
    gender: state.atlasX === "gender" ? x : (state.atlasY === "gender" ? y : ""),
    artistRows: [],
    artists: 0,
    catalogShare: 0,
    trainingShare: 0,
    recShare: 0,
    gapTraining: 0,
    gapTarget: 0,
    gapStd: 0,
    gapMin: 0,
    gapMax: 0,
    exposedArtists: 0
  }));
  const denseRows = yValues.length > 8;
  const atlasMargin = {
    top: state.atlasGrouping === "none" ? 48 : 82,
    right: 62,
    bottom: 42,
    left: state.atlasY === "country" ? 92 : 56
  };
  const targetCellHeight = state.atlasY === "gender" ? 36 : (denseRows ? 19 : 30);
  const targetRowGap = denseRows ? 2 : 5;
  const targetPlotHeight = Math.max(68, Math.min(560, (yValues.length * targetCellHeight) + (Math.max(0, yValues.length - 1) * targetRowGap)));
  node.style.flex = "0 0 auto";
  node.style.height = `${atlasMargin.top + targetPlotHeight + atlasMargin.bottom}px`;
  const frame = chartFrame("#groupLens", atlasMargin);
  const plotHeight = Math.max(68, Math.min(targetPlotHeight, frame.innerHeight));
  const xPadding = Math.max(0.03, Math.min(0.24, xValues.length > 26 ? 0.05 : 0.1));
  const yPadding = Math.max(0.02, Math.min(0.12, yValues.length > 8 ? 0.03 : 0.05));
  const x = d3.scaleBand().domain(xValues).range([0, frame.innerWidth]).padding(xPadding);
  const y = d3.scaleBand().domain(yValues).range([0, plotHeight]).padding(yPadding);
  rawCells.forEach((cell) => {
    cell.gapTarget = targetGap(cell);
    cell.proportionalGap = proportionalTargetGap(cell);
  });
  const maxGap = state.atlasRelativeEncoding
    ? Math.max(0.5, Math.min(4, d3.quantile(rawCells.map((cell) => Math.abs(cell.proportionalGap)).sort(d3.ascending), 0.92) || 1))
    : Math.max(0.04, d3.max(rawCells, (cell) => Math.abs(cell.gapTarget)) || 0.1);
  const biasColors = {
    under: "#c46a4a",
    neutral: "#d7cfad",
    over: "#3f7f93"
  };
  const gapColor = d3.scaleDiverging([-maxGap, 0, maxGap], [biasColors.under, biasColors.neutral, biasColors.over]);
  const cellHeight = Math.min(y.bandwidth(), state.atlasY === "gender" ? 36 : (denseRows ? 18 : 30));
  const barHeight = Math.max(9, cellHeight * 0.52);
  const barWidth = Math.max(2, Math.min(6, x.bandwidth() * 0.16));
  const globalBarScale = d3.scaleLinear().domain([0, 1]).range([0, barHeight]);

  const barCols = [
    { key: "catalogShare", label: "catalog", x: 0, opacity: 0.55 },
    { key: "trainingShare", label: "training", x: 0, opacity: 0.73 },
    { key: "recShare", label: "rec. exposure", x: 0, opacity: 0.96 }
  ];
  const drawTripletBars = (selection, maxHeight, width, horizontal = false) => {
    const gap = Math.max(1.5, width * 0.24);
    const markWidth = Math.max(2, (width - gap * 2) / 3);
    const localScale = d3.scaleLinear().domain([0, 1]).range([0, maxHeight]);
    selection.selectAll("rect.triplet-bar").data((datum) => {
      const values = barCols.map((bar) => datum[bar.key] || 0);
      const localMax = Math.max(...values, 0.00001);
      return barCols.map((bar, index) => ({ ...bar, index, value: values[index] / localMax }));
    }).join("rect")
      .attr("class", "triplet-bar")
      .attr("x", (d) => horizontal ? 0 : (d.index - 1) * (markWidth + gap))
      .attr("y", (d) => horizontal ? (d.index - 1) * (markWidth + gap) : -localScale(d.value))
      .attr("width", (d) => horizontal ? localScale(d.value) : markWidth)
      .attr("height", (d) => horizontal ? markWidth : localScale(d.value))
      .attr("rx", 1)
      .attr("fill", colors.ink)
      .attr("fill-opacity", (d) => d.opacity);
  };

  frame.g.append("g")
    .attr("class", "axis")
    .attr("transform", `translate(0,${plotHeight})`)
    .call(d3.axisBottom(x).tickSize(0).tickFormat((value) => shortAxisTick(xDim, value)))
    .selectAll("text")
    .attr("text-anchor", "end")
    .attr("dx", "-0.45em")
    .attr("dy", "0.12em")
    .attr("transform", "rotate(-58)")
    .each(function(value) {
      d3.select(this).append("title").text(xDim.format(value));
    });
  frame.g.append("g")
    .attr("class", "axis")
    .call(d3.axisLeft(y).tickSize(0).tickFormat((value) => shortAxisTick(yDim, value)))
    .selectAll("text")
    .each(function(value) {
      d3.select(this).append("title").text(yDim.format(value));
    });
  frame.g.selectAll(".domain").remove();
  frame.g.append("text")
    .attr("class", "axis-label")
    .attr("x", 0)
    .attr("y", plotHeight + frame.margin.bottom - 4)
    .attr("text-anchor", "start")
    .text(xDim.label);
  frame.g.append("text")
    .attr("class", "axis-label")
    .attr("x", -plotHeight / 2)
    .attr("y", -frame.margin.left + 12)
    .attr("transform", "rotate(-90)")
    .attr("text-anchor", "middle")
    .text(yDim.label);
  if (state.atlasX === "country" && state.atlasGrouping !== "none") {
    const segments = [];
    xRowsVisible.forEach((row, index) => {
      const last = segments[segments.length - 1];
      if (!last || last.label !== row.groupLabel) {
        segments.push({ label: row.groupLabel, start: index, end: index });
      } else {
        last.end = index;
      }
    });
    const groupLayer = frame.g.append("g").attr("class", "atlas-country-groups");
    segments.forEach((segment) => {
      const startX = x(xValues[segment.start]);
      const endX = x(xValues[segment.end]) + x.bandwidth();
      groupLayer.append("rect")
        .attr("x", startX)
        .attr("y", -62)
        .attr("width", Math.max(1, endX - startX))
        .attr("height", 15)
        .attr("rx", 4)
        .attr("fill", colors.pale)
        .attr("stroke", colors.line);
      groupLayer.append("text")
        .attr("x", (startX + endX) / 2)
        .attr("y", -51)
        .attr("text-anchor", "middle")
        .attr("fill", colors.ink)
        .attr("font-size", 10)
        .attr("font-weight", 800)
        .text(segment.label.toUpperCase());
      groupLayer.append("line")
        .attr("x1", startX)
        .attr("x2", endX)
        .attr("y1", -43)
        .attr("y2", -43)
        .attr("stroke", colors.ink)
        .attr("stroke-opacity", 0.32)
        .attr("stroke-width", 1.4)
        .attr("stroke-linecap", "round");
      if (segment.end < xValues.length - 1) {
        const boundaryX = x(xValues[segment.end]) + x.bandwidth() + x.step() * 0.05;
        groupLayer.append("line")
          .attr("x1", boundaryX)
          .attr("x2", boundaryX)
          .attr("y1", -38)
          .attr("y2", plotHeight)
          .attr("stroke", colors.line)
          .attr("stroke-dasharray", "3 4");
      }
    });
  }

  const xAggregates = xValues.map((value) => aggregateArtistCells(rawCells, "x", value));
  const yAggregates = yValues.map((value) => aggregateArtistCells(rawCells, "y", value));
  const topLayer = frame.g.append("g").attr("class", "atlas-column-aggregates");
  const columnSummaries = topLayer.selectAll("g.column-summary").data(xAggregates).join("g")
    .attr("transform", (d) => `translate(${x(d.value) + x.bandwidth() / 2},-10)`)
    .on("mousemove", (event, d) => showTip(event, `<strong>${xDim.format(d.value)} total</strong><br>catalog ${pct(d.catalogShare)}<br>training ${pct(d.trainingShare)}<br>recommendation ${pct(d.recShare)}<br>${state.targetDistribution} bias ${d3.format("+.1%")(d.gapTarget ?? targetGap(d))}`))
    .on("mouseleave", hideTip);
  columnSummaries.append("rect")
    .attr("x", -12)
    .attr("y", -25)
    .attr("width", 24)
    .attr("height", 28)
    .attr("rx", 4)
    .attr("fill", colors.paper)
    .attr("fill-opacity", 0.86)
    .attr("stroke", colors.line);
  columnSummaries.call((sel) => drawTripletBars(sel, 20, Math.min(18, x.bandwidth() * 0.78), false));
  topLayer.append("text")
    .attr("x", 0)
    .attr("y", -33)
    .attr("fill", colors.muted)
    .attr("font-size", 8)
    .attr("font-weight", 760)
    .text("column totals");

  const rowLayer = frame.g.append("g").attr("class", "atlas-row-aggregates");
  const rowSummaries = rowLayer.selectAll("g.row-summary").data(yAggregates).join("g")
    .attr("transform", (d) => `translate(${frame.innerWidth + 28},${y(d.value) + y.bandwidth() / 2 + 10})`)
    .on("mousemove", (event, d) => showTip(event, `<strong>${yDim.format(d.value)} total</strong><br>catalog ${pct(d.catalogShare)}<br>training ${pct(d.trainingShare)}<br>recommendation ${pct(d.recShare)}<br>${state.targetDistribution} bias ${d3.format("+.1%")(d.gapTarget ?? targetGap(d))}`))
    .on("mouseleave", hideTip);
  rowSummaries.append("rect")
    .attr("x", -12)
    .attr("y", -25)
    .attr("width", 24)
    .attr("height", 28)
    .attr("rx", 4)
    .attr("fill", colors.paper)
    .attr("fill-opacity", 0.86)
    .attr("stroke", colors.line);
  rowSummaries.call((sel) => drawTripletBars(sel, 20, 18, false));
  rowLayer.append("text")
    .attr("x", frame.innerWidth + 10)
    .attr("y", -8)
    .attr("fill", colors.muted)
    .attr("font-size", 8)
    .attr("font-weight", 760)
    .text("row totals");

  const isFocusedAtlasCell = (d) => {
    const focused = state.groups.find((group) => group.id === state.focusGroupId);
    return Boolean(focused && (d.artistRows || []).some((artist) => providerMatchesGroup(focused, artist, model)));
  };
  const atlasCellTooltip = (d) => `<strong>${formatAtlasCellLabel(d)}</strong><br>${d.artists} creators, ${d.exposedArtists || 0} exposed<br>catalog ${pct(d.catalogShare)} / ${d3.format(",")(Math.round(d.catalogTracks))} tracks<br>training ${pct(d.trainingShare)} / ${d3.format(",")(Math.round(d.trainingCount))} interactions<br>recommendation ${pct(d.recShare)} / ${fmt(d.recExposure)} share<br>target ${state.targetDistribution}<br>absolute gap ${d3.format("+.1%")(d.gapTarget ?? targetGap(d))}<br>proportional gap ${d3.format("+.0%")(d.proportionalGap || 0)}<br>within-group SD ${d3.format(".2%")(d.gapStd || 0)}<br>creator gap range ${d3.format("+.1%")(d.gapMin || 0)} to ${d3.format("+.1%")(d.gapMax || 0)}${canCreateAtlasGroup(d) ? "<br><small>click to create creator group</small>" : ""}`;
  const hoverAtlasCell = (event) => {
    d3.select(event.currentTarget.closest(".artist-atlas-cell")).classed("is-hovered", true);
    const groupId = event.currentTarget.closest(".artist-atlas-cell")?.dataset.groupIds?.split(",").filter(Boolean)[0];
    if (groupId) setHoverGroup(groupId);
  };
  const leaveAtlasCell = (event) => {
    d3.select(event.currentTarget.closest(".artist-atlas-cell")).classed("is-hovered", false);
    hideTip();
    clearHover();
  };
  const clickAtlasCell = (event, d) => {
    event.stopPropagation();
    addArtistGroupFromCell(d);
  };
  const nodes = frame.g.selectAll("g.artist-atlas-cell").data(cells).join("g")
    .attr("class", (d) => `artist-atlas-cell artist-cell${canCreateAtlasGroup(d) ? " is-interactive" : " is-empty"}${isFocusedAtlasCell(d) ? " is-focused" : ""}`)
    .attr("data-linked", "true")
    .attr("data-group-ids", (d) => {
      return state.groups
        .filter((group) => group.id !== "all" && (d.artistRows || []).some((artist) => providerMatchesGroup(group, artist, model)))
        .map((group) => group.id)
        .join(",");
    })
    .attr("data-base-opacity", 1)
    .attr("transform", (d) => `translate(${x(d.x) + x.bandwidth() / 2},${y(d.y) + y.bandwidth() / 2})`)
    .style("cursor", (d) => canCreateAtlasGroup(d) ? "pointer" : "default")
    .on("click", clickAtlasCell)
    .on("contextmenu", (event, d) => {
      event.preventDefault();
      openArtistContextMenu(event, (d.artistRows || []).map((artist) => artist.artist));
    })
    .on("mouseenter", hoverAtlasCell)
    .on("mousemove", (event, d) => showTip(event, atlasCellTooltip(d)))
    .on("mouseleave", leaveAtlasCell);
  nodes.append("rect")
    .attr("class", "atlas-cell-bg")
    .attr("x", -x.bandwidth() / 2)
    .attr("y", -cellHeight / 2)
    .attr("width", x.bandwidth())
    .attr("height", cellHeight)
    .attr("rx", 4)
    .attr("fill", (d) => d.artists ? gapColor(Math.max(-maxGap, Math.min(maxGap, state.atlasRelativeEncoding ? d.proportionalGap : d.gapTarget))) : "#ffffff")
    .attr("stroke", (d) => {
      return isFocusedAtlasCell(d) ? colors.ink : colors.line;
    })
    .attr("stroke-width", (d) => {
      return isFocusedAtlasCell(d) ? 2 : 1;
    });
  const barBase = cellHeight / 2 - 7;
  barCols[0].x = -barWidth * 1.8;
  barCols[1].x = 0;
  barCols[2].x = barWidth * 1.8;
  nodes.selectAll("rect.microbar-bg").data(barCols).join("rect")
    .attr("class", "microbar-bg")
    .attr("x", (d) => d.x - barWidth / 2)
    .attr("y", barBase - barHeight)
    .attr("width", barWidth)
    .attr("height", barHeight)
    .attr("rx", 1)
    .attr("fill", colors.paper)
    .attr("fill-opacity", 0.7);
  nodes.selectAll("rect.microbar").data((cell) => {
    const values = barCols.map((bar) => cell[bar.key] || 0);
    const localMax = Math.max(...values, 0.00001);
    return barCols.map((bar, index) => ({ ...bar, value: values[index] / localMax }));
  }).join("rect")
    .attr("class", "microbar")
    .attr("x", (d) => d.x - barWidth / 2)
    .attr("y", (d) => barBase - globalBarScale(d.value))
    .attr("width", barWidth)
    .attr("height", (d) => globalBarScale(d.value))
    .attr("rx", 1)
    .attr("fill", colors.ink)
    .attr("fill-opacity", (d) => d.opacity);
  nodes.append("rect")
    .attr("class", "artist-cell-hit-target")
    .attr("x", -x.bandwidth() / 2)
    .attr("y", -cellHeight / 2)
    .attr("width", x.bandwidth())
    .attr("height", cellHeight)
    .attr("rx", 4)
    .attr("fill", "#000")
    .attr("fill-opacity", 0.001)
    .attr("pointer-events", "all")
    .style("cursor", (d) => canCreateAtlasGroup(d) ? "pointer" : "default")
    .on("click", clickAtlasCell)
    .on("contextmenu", (event, d) => {
      event.preventDefault();
      openArtistContextMenu(event, (d.artistRows || []).map((artist) => artist.artist));
    })
    .on("mouseenter", hoverAtlasCell)
    .on("mousemove", (event, d) => showTip(event, atlasCellTooltip(d)))
    .on("mouseleave", leaveAtlasCell);
  applyLinkedHover();
}

function renderArtistGapBars() {
  const custom = customGroups();
  const groups = state.groups;
  const model = activeModel();
  const iteration = latestIteration(model);
  const data = groups.map((group) => artistRepresentationMetric(model, group, iteration)).filter((row) => row.artists);
  const node = document.querySelector("#groupBars");
  if (!custom.length) {
    node.innerHTML = `<div class="empty-state">Click a cell in the creator matrix or create a creator group to see bias bars.</div>`;
    return;
  }
  const frame = chartFrame("#groupBars", { top: 20, right: 18, bottom: 54, left: 72 });
  const metrics = [
    { key: "catalogShare", label: "catalog" },
    { key: "trainingShare", label: "training" },
    { key: "recShare", label: "recommendation" }
  ];
  const x0 = d3.scaleBand().domain(data.map((d) => d.group.id)).range([0, frame.innerWidth]).padding(0.18);
  const x1 = d3.scaleBand().domain(metrics.map((d) => d.key)).range([0, x0.bandwidth()]).padding(0.08);
  const y = d3.scaleLinear().domain([0, d3.max(data, (row) => d3.max(metrics, (metric) => row[metric.key])) || 1]).nice().range([frame.innerHeight, 0]);
  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(5).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(5).tickFormat(d3.format(".0%")));
  frame.g.append("g").attr("class", "axis").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x0).tickFormat((id) => data.find((d) => d.group.id === id)?.group.name || id));
  addAxisLabels(frame, "creator group", "share");
  const rows = data.flatMap((groupRow) => metrics.map((metric) => ({ ...groupRow, metric, value: groupRow[metric.key] })));
  const fills = { catalogShare: "#aeb7b1", trainingShare: "#6f7b74", recShare: "#2f6f9f" };
  frame.g.selectAll("rect.share-bar").data(rows).join("rect")
    .attr("class", "share-bar")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.group.id)
    .attr("data-base-opacity", 0.9)
    .attr("x", (d) => x0(d.group.id) + x1(d.metric.key))
    .attr("y", (d) => y(d.value))
    .attr("width", x1.bandwidth())
    .attr("height", (d) => frame.innerHeight - y(d.value))
    .attr("rx", 3)
    .attr("fill", (d) => fills[d.metric.key])
    .on("mouseenter", (_, d) => setHoverGroup(d.group.id))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.group.name}</strong><br>${d.metric.label}: ${pct(d.value)}<br>bias ${d3.format("+.1%")(targetGap(d))}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  frame.g.selectAll("text.gap-label").data(data).join("text")
    .attr("class", "gap-label")
    .attr("x", (d) => x0(d.group.id) + x0.bandwidth() / 2)
    .attr("y", (d) => Math.max(10, y(Math.max(d.catalogShare, d.trainingShare, d.recShare)) - 6))
    .attr("text-anchor", "middle")
    .attr("fill", (d) => targetGap(d) < 0 ? colors.red : colors.blue)
    .attr("font-size", 10)
    .attr("font-weight", 800)
    .text((d) => d3.format("+.1%")(targetGap(d)));
  applyLinkedHover();
}

function renderArtistBaselineBars() {
  const model = activeModel();
  const iteration = latestIteration(model);
  const rows = artistDistributionCells(model, iteration)
    .sort((a, b) => d3.descending(a.recShare, b.recShare))
    .slice(0, 8);
  const frame = chartFrame("#userScatter", { top: 16, right: 20, bottom: 72, left: 54 });
  const x = d3.scaleBand().domain(rows.map((d) => `${d.country}/${d.gender}`)).range([0, frame.innerWidth]).padding(0.18);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (d) => Math.max(d.catalogShare, d.trainingShare, d.recShare)) || 1]).nice().range([frame.innerHeight, 0]);
  const metrics = [
    { key: "catalogShare", label: "catalog", color: "#aeb7b1" },
    { key: "trainingShare", label: "training", color: "#6f7b74" },
    { key: "recShare", label: "recommendation", color: "#2f6f9f" }
  ];
  const x1 = d3.scaleBand().domain(metrics.map((d) => d.key)).range([0, x.bandwidth()]).padding(0.1);
  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(4).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(4).tickFormat(d3.format(".0%")));
  frame.g.append("g").attr("class", "axis artist-tick").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).tickSize(0).tickFormat((value) => {
    const [country, gender] = String(value).split("/");
    return `${shortLabel(countryLabel(country))} / ${shortLabel(genderLabel(gender))}`;
  }))
    .selectAll("text").attr("text-anchor", "end").attr("dx", "-0.45em").attr("dy", "0.12em").attr("transform", "rotate(-58)");
  addAxisLabels(frame, "largest creator intersections by recommendation exposure", "share");
  frame.g.selectAll("rect.baseline-bar").data(rows.flatMap((row) => metrics.map((metric) => ({ ...row, metric, value: row[metric.key] })))).join("rect")
    .attr("class", "baseline-bar")
    .attr("x", (d) => x(`${d.country}/${d.gender}`) + x1(d.metric.key))
    .attr("y", (d) => y(d.value))
    .attr("width", x1.bandwidth())
    .attr("height", (d) => frame.innerHeight - y(d.value))
    .attr("rx", 2)
    .attr("fill", (d) => d.metric.color)
    .on("mousemove", (event, d) => showTip(event, `<strong>${countryLabel(d.country)} / ${genderLabel(d.gender)}</strong><br>${d.metric.label}: ${pct(d.value)}`))
    .on("mouseleave", hideTip);
}

function renderArtistGroupDetails() {
  const model = activeModel();
  const group = focusGroup();
  const iteration = latestIteration(model);
  const metric = artistRepresentationMetric(model, group, iteration);
  document.querySelector("#selectedUserLabel").textContent = group.name;
  document.querySelector("#setOverlap").innerHTML = `
    <div class="user-panel">
      <div class="user-card">
        <div><strong>${pct(metric.catalogShare)}</strong>catalog share</div>
        <div><strong>${pct(metric.trainingShare)}</strong>training share</div>
        <div><strong>${pct(metric.recShare)}</strong>rec. exposure</div>
      </div>
      <div><strong>${group.name}</strong>: ${metric.artists} creators, bias ${d3.format("+.1%")(targetGap(metric))}.</div>
    </div>
  `;
}

function renderArtistExposureRank() {
  const model = activeModel();
  const group = focusGroup();
  const iteration = latestIteration(model);
  const groupArtistNames = new Set(artistRowsForGroup(model, group).map(creatorKey));
  const rows = cumulativeArtistExposureForRun(model, iteration)
    .filter((artist) => group.id === "all" || groupArtistNames.has(creatorKey(artist)))
    .sort((a, b) => d3.descending(a.exposure, b.exposure))
    .slice(0, 18);
  const node = document.querySelector("#providerGlyphs");
  if (!rows.length) {
    node.innerHTML = `<div class="empty-state">No recommendation exposure for the selected creator group.</div>`;
    return;
  }
  const frame = chartFrame("#providerGlyphs", { top: 18, right: 20, bottom: 58, left: 108 });
  const y = d3.scaleBand().domain(rows.map((d) => d.artist)).range([0, frame.innerHeight]).padding(0.18);
  const x = d3.scaleLinear().domain([0, d3.max(rows, (d) => d.exposure) || 1]).nice().range([0, frame.innerWidth]);
  frame.g.append("g").attr("class", "grid").call(d3.axisBottom(x).ticks(4).tickSize(frame.innerHeight).tickFormat(""));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).tickSize(0).tickFormat((label) => label.length > 8 ? `${label.slice(0, 8)}.` : label));
  frame.g.append("g").attr("class", "axis").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).ticks(4));
  addAxisLabels(frame, "recommendation exposure", "creator");
  frame.g.selectAll("rect.artist-rank").data(rows).join("rect")
    .attr("class", "artist-rank")
    .attr("data-linked", "true")
    .attr("data-provider-label", (d) => d.artist)
    .attr("data-group-ids", (d) => providerGroupMemberships(d).map((g) => g.id).join(","))
    .attr("data-base-opacity", 0.88)
    .attr("x", 0)
    .attr("y", (d) => y(d.artist))
    .attr("width", (d) => x(d.exposure))
    .attr("height", y.bandwidth())
    .attr("rx", 3)
    .attr("fill", (d) => labelColorForProvider(d) === colors.muted ? colorForGroup(group) : labelColorForProvider(d))
    .on("mouseenter", (_, d) => setHoverProvider(d.artist))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.artist}</strong><br>${countryLabel(d.country)}, ${genderLabel(d.gender)}<br>exposure ${fmt(d.exposure)}`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  applyLinkedHover();
}

function userRelationRows(model, iteration = latestIteration(model)) {
  const artistGroup = focusGroup();
  return state.userGroups
    .map((group) => ({
      ...userArtistRelationWithBaseline(model, artistGroup, group, iteration),
      ...cumulativeUserArtistRelationWithBaseline(model, artistGroup, group, iteration)
    }))
    .filter((row) => row.users > 0);
}

function renderFocusedArtistGroupPrompt(selector) {
  const node = document.querySelector(selector);
  if (node) node.innerHTML = `<div class="empty-state">Select or create a creator group above to inspect its exposure across user groups.</div>`;
}

function pairwiseArtistUserRows(model, iteration = latestIteration(model)) {
  const userGroups = state.userGroups.filter((group) => rowsForUserGroup(model, group).length > 0);
  return state.groups.filter((group) => artistRowsForGroup(model, group).length > 0).flatMap((artistGroup) => {
    return userGroups.map((userGroup) => ({
      artistGroup,
      userGroup,
      ...cumulativeUserArtistRelationWithBaseline(model, artistGroup, userGroup, iteration)
    }));
  });
}

function renderUserArtistExposureBars() {
  const model = activeModel();
  const iteration = latestIteration(model);
  const node = document.querySelector("#userArtistExposureChart");
  if (!node) return;
  const artistGroups = state.groups.filter((group) => group.id !== "all" && artistRowsForGroup(model, group).length > 0);
  const userGroups = state.userGroups.filter((group) => group.id !== "all-users" && rowsForUserGroup(model, group).length > 0);
  const artistGroupIds = new Set(artistGroups.map((group) => group.id));
  const userGroupIds = new Set(userGroups.map((group) => group.id));
  const rows = pairwiseArtistUserRows(model, iteration)
    .filter((row) => artistGroupIds.has(row.artistGroup.id) && userGroupIds.has(row.userGroup.id));
  if (!rows.length) {
    node.innerHTML = `<div class="empty-state">Create creator and user groups to compare exposure between cohorts.</div>`;
    return;
  }
  const frame = squareChartFrame("#userArtistExposureChart", { top: 16, right: 10, bottom: 58, left: 70 });
  addUserPatternDefs(frame.svg, userGroups, colors.ink);
  const x = d3.scaleBand().domain(artistGroups.map((group) => group.id)).range([0, frame.innerWidth]).padding(0.1);
  const y = d3.scaleBand().domain(userGroups.map((group) => group.id)).range([0, frame.innerHeight]).padding(0.1);
  const exposureShareValue = (row) => num(row.exposureShare, 0);
  const targetShareValue = (row) => num(row.targetShare, 0);
  const maxExposureShare = Math.max(
    0.00001,
    d3.max(rows, (row) => Math.max(exposureShareValue(row), targetShareValue(row))) || 0
  );
  const radius = d3.scaleLinear()
    .domain([0, maxExposureShare])
    .range([1.6, Math.min(34, x.bandwidth() * 0.62, y.bandwidth() * 0.62)])
    .clamp(true);
  const exposureRadius = (row) => exposureShareValue(row) > 0 ? radius(exposureShareValue(row)) : 0;
  const targetRadius = (row) => targetShareValue(row) > 0 ? radius(targetShareValue(row)) : 0;

  frame.g.append("g").attr("class", "axis")
    .call(d3.axisLeft(y).tickSize(0).tickFormat((id) => {
    const group = userGroups.find((item) => item.id === id);
    return shortLabel(group?.name);
  }));
  frame.g.append("g").attr("class", "axis artist-matrix-axis")
    .attr("transform", `translate(0,${frame.innerHeight})`)
    .call(d3.axisBottom(x).tickSize(0).tickFormat((id) => {
      const group = artistGroups.find((item) => item.id === id);
      return shortLabel(group?.name);
    }))
    .selectAll("text")
    .attr("text-anchor", "end")
    .attr("dx", "-0.35em")
    .attr("dy", "0.15em")
    .attr("transform", "rotate(-48)");
  addAxisLabels(frame, "creator groups", "user groups");

  const cells = frame.g.selectAll("g.user-artist-cell").data(rows).join("g")
    .attr("class", "user-artist-cell")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.artistGroup.id)
    .attr("data-user-group-id", (d) => d.userGroup.id)
    .attr("data-base-opacity", 1)
    .attr("transform", (d) => `translate(${x(d.artistGroup.id) + x.bandwidth() / 2},${y(d.userGroup.id) + y.bandwidth() / 2})`)
    .style("cursor", "pointer")
    .on("click", (_, d) => {
      state.focusGroupId = d.artistGroup.id;
      state.focusUserGroupId = d.userGroup.id;
      renderAll();
    })
    .on("mouseenter", (_, d) => setHoverArtistUserPair(d.artistGroup.id, d.userGroup.id))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.artistGroup.name} x ${d.userGroup.name}</strong><br>${pct(d.exposureShare)} exposure share<br>${fmt(d.normalizedUserExposure, 4)} exposure per user<br>user-cohort target ${pct(d.targetShare)}<br>${biasTickFormat(d.exposureBias)} exposure bias<br>${d3.format("+.0%")(d.proportionalExposureBias || 0)} proportional exposure bias<br>${d3.format(",")(d.affectedUsers)} of ${d3.format(",")(d.users)} users affected`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });

  cells.append("circle")
    .attr("r", exposureRadius)
    .attr("fill", (d) => colorForGroup(d.artistGroup))
    .attr("fill-opacity", 0.82)
    .attr("stroke", "rgba(31,37,40,0.24)")
    .attr("stroke-width", 0.8);

  cells.append("circle")
    .attr("r", (d) => Math.max(0, exposureRadius(d) - 1.2))
    .attr("fill", (d) => d.userGroup.id === "all-users" ? "transparent" : `url(#${userPatternId(d.userGroup)})`)
    .attr("pointer-events", "none");

  cells.append("circle")
    .attr("r", targetRadius)
    .attr("fill", "none")
    .attr("stroke", colors.ink)
    .attr("stroke-opacity", 0.92)
    .attr("stroke-width", (d) => d.artistGroup.id === state.focusGroupId && d.userGroup.id === state.focusUserGroupId ? 2.4 : 1.4)
    .attr("pointer-events", "none");
}

function renderUserArtistOutcomeChart() {
  const model = activeModel();
  const iteration = latestIteration(model);
  const rows = userRelationRows(model, iteration);
  const node = document.querySelector("#userArtistOutcomeChart");
  if (!node) return;
  if (!rows.length) {
    node.innerHTML = `<div class="empty-state">No user cohorts available for this iteration.</div>`;
    return;
  }
  const frame = squareChartFrame("#userArtistOutcomeChart", { top: 16, right: 22, bottom: 36, left: 48 });
  addUserPatternDefs(frame.svg, state.userGroups, colors.ink);
  const hasActivityData = rows.some((row) => row.hasUserActivity);
  if (!hasActivityData && state.userPlotX === "userActivity") state.userPlotX = "popularityBias";
  if (els.userPlotX) {
    els.userPlotX.value = state.userPlotX;
    [...els.userPlotX.options].forEach((option) => {
      if (option.value === "userActivity") option.disabled = !hasActivityData;
    });
  }
  if (els.userPlotY) els.userPlotY.value = state.userPlotY;
  const xAxis = userPlotAxes.x[state.userPlotX] || userPlotAxes.x.popularityBias;
  const yAxis = userPlotAxes.y[state.userPlotY] || userPlotAxes.y.ndcg;
  const domainFor = (axis, values) => {
    const extent = d3.extent(values.filter((value) => Number.isFinite(value)));
    if (!Number.isFinite(extent[0]) || !Number.isFinite(extent[1])) return [0, 1];
    if (axis === userPlotAxes.x.popularityBias || axis === userPlotAxes.y.popularityBias) {
      const maxAbs = Math.max(Math.abs(extent[0]), Math.abs(extent[1]), 0.0001);
      return [-maxAbs, maxAbs];
    }
    if (extent[0] === extent[1]) {
      const pad = Math.max(Math.abs(extent[0]) * 0.08, axis === userPlotAxes.y.ndcg || axis === userPlotAxes.y.longTailRatio ? 0.02 : 0.0001);
      return [Math.max(0, extent[0] - pad), extent[1] + pad];
    }
    const pad = (extent[1] - extent[0]) * 0.08;
    return [Math.max(0, extent[0] - pad), extent[1] + pad];
  };
  const xValue = (row) => num(xAxis.value(row), 0);
  const yValue = (row) => num(yAxis.value(row), 0);
  const x = d3.scaleLinear().domain(domainFor(xAxis, rows.map(xValue))).nice().range([0, frame.innerWidth]);
  const y = d3.scaleLinear().domain(domainFor(yAxis, rows.map(yValue))).nice().range([frame.innerHeight, 0]);
  const r = exposureRadiusScale(d3.max(rows, (d) => d.exposureShare), [5, 18]);
  const allUsers = rows.find((row) => row.group.id === "all-users");

  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(4).tickSize(-frame.innerWidth).tickFormat(""));
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(4));
  frame.g.append("g").attr("class", "axis").attr("transform", `translate(0,${frame.innerHeight})`).call(d3.axisBottom(x).ticks(4).tickFormat(xAxis.format));
  frame.g.select(".axis").call(d3.axisLeft(y).ticks(4).tickFormat(yAxis.format));
  addAxisLabels(frame, xAxis.label, yAxis.label);

  if (allUsers) {
    frame.g.append("line")
      .attr("x1", x(xValue(allUsers))).attr("x2", x(xValue(allUsers)))
      .attr("y1", 0).attr("y2", frame.innerHeight)
      .attr("stroke", colors.avgInk).attr("stroke-dasharray", "4 4");
    frame.g.append("line")
      .attr("x1", 0).attr("x2", frame.innerWidth)
      .attr("y1", y(yValue(allUsers))).attr("y2", y(yValue(allUsers)))
      .attr("stroke", colors.avgInk).attr("stroke-dasharray", "4 4");
  }

  frame.g.selectAll("circle.user-outcome-dot").data(rows).join("circle")
    .attr("class", "user-outcome-dot")
    .attr("data-linked", "true")
    .attr("data-group-id", () => focusGroup().id)
    .attr("data-user-group-id", (d) => d.group.id)
    .attr("data-base-opacity", 0.92)
    .attr("cx", (d) => x(xValue(d)))
    .attr("cy", (d) => y(yValue(d)))
    .attr("r", (d) => r(d.exposureShare))
    .attr("fill", (d) => d.group.id === "all-users" ? colors.avg : `url(#${userPatternId(d.group)})`)
    .attr("fill-opacity", 0.92)
    .attr("stroke", (d) => d.group.id === state.focusUserGroupId ? colors.ink : strokeForUserGroup(d.group))
    .attr("stroke-width", (d) => d.group.id === state.focusUserGroupId ? 2 : 1)
    .on("click", (_, d) => {
      state.focusUserGroupId = state.focusUserGroupId === d.group.id ? "all-users" : d.group.id;
      renderAll();
    })
    .on("mouseenter", (_, d) => setHoverArtistUserPair(focusGroup().id, d.group.id))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.group.name}</strong><br>${xAxis.label}: ${xAxis.format(xValue(d))}<br>${yAxis.label}: ${yAxis.format(yValue(d))}<br>${pct(d.exposureShare)} exposure share<br>${pct(d.longTailRatio)} long-tail ratio<br>${d3.format(",")(d.users)} users`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });

  frame.g.selectAll("text.user-outcome-label").data(rows).join("text")
    .attr("class", "user-outcome-label")
    .attr("x", (d) => Math.min(frame.innerWidth - 42, x(xValue(d)) + r(d.exposureShare) + 4))
    .attr("y", (d) => y(yValue(d)) + 3)
    .attr("fill", colors.muted)
    .attr("font-size", 9)
    .attr("font-weight", 700)
    .text((d) => d.group.name.length > 14 ? `${d.group.name.slice(0, 13)}.` : d.group.name);
}

function renderUserArtistEvolution(animate = false) {
  const model = activeModel();
  const node = document.querySelector("#userArtistEvolutionChart");
  if (!node) return;
  if (els.userEvolutionMode) els.userEvolutionMode.value = state.userEvolutionMode;
  const duration = motionDuration(animate);
  const previousSnapshot = chartMotionSnapshots.get("userArtistEvolution");
  const iterations = currentIterations(model);
  const selectedArtistGroup = focusGroup();
  const artistGroups = artistRowsForGroup(model, selectedArtistGroup).length > 0 ? [selectedArtistGroup] : [];
  const customUserGroups = state.userGroups.filter((group) => group.id !== "all-users" && rowsForUserGroup(model, group).length > 0);
  const userGroups = customUserGroups.length
    ? customUserGroups
    : state.userGroups.filter((group) => rowsForUserGroup(model, group).length > 0);
  if (!artistGroups.length || !userGroups.length || !iterations.length) {
    node.innerHTML = `<div class="empty-state">No user evolution available.</div>`;
    return;
  }
  const series = artistGroups.flatMap((artistGroup) => {
    return userGroups.map((userGroup) => ({
      artistGroup,
      userGroup,
      id: `${artistGroup.id}--${userGroup.id}`,
      values: iterations.map((iteration) => ({
        artistGroup,
        userGroup,
        ...cumulativeUserArtistRelationWithBaseline(model, artistGroup, userGroup, iteration)
      }))
    }));
  });
  const frame = chartFrame("#userArtistEvolutionChart", { top: 10, right: 34, bottom: 46, left: 58 });
  addUserPatternDefs(frame.svg, userGroups, colors.ink);
  const userEvolutionValue = (row) => state.userEvolutionMode === "bias" ? row.proportionalExposureBias || 0 : row.exposureShare || 0;
  const userEvolutionFormat = state.userEvolutionMode === "bias" ? d3.format("+.0%") : pct;
  const userEvolutionLabel = state.userEvolutionMode === "bias" ? "proportional cumulative exposure gap" : "cumulative exposure share";
  const userEvolutionValues = series.flatMap((s) => s.values).map(userEvolutionValue);
  const userEvolutionDomain = state.userEvolutionMode === "bias"
    ? paddedZeroDomain(userEvolutionValues, 0.08)
    : paddedExtentDomain(userEvolutionValues, 0.01, { min: 0, max: 1 });
  const x = d3.scalePoint().domain(iterations).range([0, frame.innerWidth]).padding(0.45);
  const y = d3.scaleLinear()
    .domain(userEvolutionDomain)
    .nice()
    .range([frame.innerHeight, 0]);
  const line = d3.line()
    .x((d) => x(d.iteration))
    .y((d) => y(userEvolutionValue(d)))
    .curve(d3.curveMonotoneX);
  const previousLine = (seriesId) => d3.line()
    .x((d) => x(d.iteration))
    .y((d) => previousMotionPoint(previousSnapshot, seriesId, d.iteration)?.y ?? y(userEvolutionValue(d)))
    .curve(d3.curveMonotoneX);

  frame.g.append("g").attr("class", "grid").call(d3.axisLeft(y).ticks(4).tickSize(-frame.innerWidth).tickFormat(""));
  if (userEvolutionDomain[0] <= 0 && userEvolutionDomain[1] >= 0) {
    frame.g.append("line")
      .attr("x1", 0).attr("x2", frame.innerWidth)
      .attr("y1", y(0)).attr("y2", y(0))
      .attr("stroke", colors.avgInk)
      .attr("stroke-dasharray", "4 4");
  }
  frame.g.append("g").attr("class", "axis").call(d3.axisLeft(y).ticks(4).tickSize(0).tickFormat(userEvolutionFormat));
  frame.g.append("g").attr("class", "axis iteration-axis")
    .attr("transform", `translate(0,${frame.innerHeight})`)
    .call(d3.axisBottom(x).tickSize(0).tickFormat((d) => d));
  frame.g.selectAll(".iteration-axis text")
    .style("cursor", "pointer")
    .style("font-weight", (d) => d === latestIteration(model) ? 800 : 700)
    .on("click", (_, iteration) => {
      state.selectedIteration = iteration;
      renderAll();
    });
  addAxisLabels(frame, "iterations", userEvolutionLabel);

  const hitWidth = Math.max(28, Math.min(72, x.step() * 0.58));
  frame.g.selectAll("rect.user-active-iteration-band").data([latestIteration(model)]).join("rect")
    .attr("class", "iteration-band is-active-iteration user-active-iteration-band")
    .attr("x", (d) => x(d) - hitWidth / 2)
    .attr("y", 0)
    .attr("width", hitWidth)
    .attr("height", frame.innerHeight)
    .attr("rx", 5)
    .attr("fill", "rgba(173, 211, 185, 0.34)")
    .attr("stroke", colors.ink)
    .attr("stroke-opacity", 0.18)
    .attr("pointer-events", "none");
  frame.g.selectAll("rect.user-iteration-hit").data(iterations).join("rect")
    .attr("class", "user-iteration-hit")
    .attr("x", (d) => x(d) - hitWidth / 2)
    .attr("y", 0)
    .attr("width", hitWidth)
    .attr("height", frame.innerHeight)
    .attr("fill", "transparent")
    .style("cursor", "pointer")
    .on("click", (_, iteration) => {
      state.selectedIteration = iteration;
      renderAll();
    });

  frame.g.append("line")
    .attr("x1", x(latestIteration(model))).attr("x2", x(latestIteration(model)))
    .attr("y1", 0).attr("y2", frame.innerHeight)
    .attr("stroke", colors.ink)
    .attr("stroke-opacity", 0.22);

  const lines = frame.g.selectAll("path.user-evolution-line").data(series).join("path")
    .attr("class", "user-evolution-line")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.artistGroup.id)
    .attr("data-user-group-id", (d) => d.userGroup.id)
    .attr("data-base-opacity", (d) => d.artistGroup.id === state.focusGroupId || d.userGroup.id === state.focusUserGroupId ? 0.9 : 0.42)
    .attr("fill", "none")
    .attr("stroke", (d) => duration ? (previousSnapshot?.get(d.id)?.color || colorForGroup(d.artistGroup)) : colorForGroup(d.artistGroup))
    .attr("stroke-width", (d) => d.artistGroup.id === state.focusGroupId && d.userGroup.id === state.focusUserGroupId ? 3.1 : 1.6)
    .attr("stroke-opacity", (d) => d.artistGroup.id === state.focusGroupId || d.userGroup.id === state.focusUserGroupId ? 0.9 : 0.42)
    .attr("stroke-dasharray", (d) => userLineDash(d.userGroup))
    .attr("pointer-events", "stroke")
    .style("cursor", "pointer")
    .attr("d", (d) => duration && previousSnapshot?.has(d.id) ? previousLine(d.id)(d.values) : line(d.values))
    .on("mouseenter", (_, d) => setHoverArtistUserPair(d.artistGroup.id, d.userGroup.id))
    .on("mousemove", (event, d) => {
      const last = d.values[d.values.length - 1];
      showTip(event, `<strong>${d.userGroup.name}</strong><br>Creator group: ${d.artistGroup.name}<br>User cohort: ${d.userGroup.name}<br>${last.users} users; user-cohort target ${pct(last.targetShare)}<br>Latest iteration: ${last.iteration}<br>${last.cumulativeIterations} iterations accumulated<br>${userEvolutionFormat(userEvolutionValue(last))} ${userEvolutionLabel}<br>${pct(last.exposureShare)} cumulative exposure`);
    })
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  if (duration) {
    lines.attr("stroke-opacity", 0.14)
      .transition()
      .duration(duration)
      .ease(d3.easeCubicOut)
      .attr("stroke-opacity", (d) => d.artistGroup.id === state.focusGroupId || d.userGroup.id === state.focusUserGroupId ? 0.9 : 0.42)
      .attr("stroke", (d) => colorForGroup(d.artistGroup))
      .attr("d", (d) => line(d.values));
  }

  const flat = series.flatMap((s) => s.values);
  const pointRadius = exposureRadiusScale(d3.max(flat, (d) => d.exposureShare), [3.2, 6]);
  const points = frame.g.selectAll("circle.user-evolution-point").data(flat).join("circle")
    .attr("class", "user-evolution-point")
    .attr("data-linked", "true")
    .attr("data-group-id", (d) => d.artistGroup.id)
    .attr("data-user-group-id", (d) => d.userGroup.id)
    .attr("data-base-opacity", 0.82)
    .attr("cx", (d) => x(d.iteration))
    .attr("cy", (d) => duration ? (previousMotionPoint(previousSnapshot, `${d.artistGroup.id}--${d.userGroup.id}`, d.iteration)?.y ?? y(userEvolutionValue(d))) : y(userEvolutionValue(d)))
    .attr("r", (d) => duration ? (previousMotionPoint(previousSnapshot, `${d.artistGroup.id}--${d.userGroup.id}`, d.iteration)?.r ?? 3.2) : (pointRadius(d.exposureShare) + (d.iteration === latestIteration(model) ? 0.8 : 0)))
    .attr("fill", (d) => duration ? (previousMotionPoint(previousSnapshot, `${d.artistGroup.id}--${d.userGroup.id}`, d.iteration)?.color || colorForGroup(d.artistGroup)) : colorForGroup(d.artistGroup))
    .attr("fill-opacity", 0.82)
    .attr("stroke", (d) => d.userGroup.id === state.focusUserGroupId && d.artistGroup.id === state.focusGroupId ? colors.ink : "rgba(31,37,40,0.36)")
    .attr("stroke-width", (d) => d.userGroup.id === state.focusUserGroupId && d.artistGroup.id === state.focusGroupId ? 1.7 : 0.8)
    .on("click", (_, d) => {
      state.selectedIteration = d.iteration;
      state.focusGroupId = d.artistGroup.id;
      state.focusUserGroupId = d.userGroup.id;
      renderAll();
    })
    .on("mouseenter", (_, d) => setHoverArtistUserPair(d.artistGroup.id, d.userGroup.id))
    .on("mousemove", (event, d) => showTip(event, `<strong>${d.userGroup.name}</strong><br>Creator group: ${d.artistGroup.name}<br>User cohort: ${d.userGroup.name}<br>${d.users} users; user-cohort target ${pct(d.targetShare)}<br>Iteration: ${d.iteration}<br>${d.cumulativeIterations} iterations accumulated<br>${userEvolutionFormat(userEvolutionValue(d))} ${userEvolutionLabel}<br>${pct(d.exposureShare)} cumulative exposure`))
    .on("mouseleave", () => {
      hideTip();
      clearHover();
    });
  if (duration) {
    points.transition()
      .duration(duration)
      .ease(d3.easeCubicOut)
      .attr("cy", (d) => y(userEvolutionValue(d)))
      .attr("r", (d) => pointRadius(d.exposureShare) + (d.iteration === latestIteration(model) ? 0.8 : 0))
      .attr("fill", (d) => colorForGroup(d.artistGroup));
  }
  chartMotionSnapshots.set("userArtistEvolution", new Map(series.map((entry) => {
    const color = colorForGroup(entry.artistGroup);
    return [entry.id, {
      color,
      points: new Map(entry.values.map((row) => [
        row.iteration,
        {
          y: y(userEvolutionValue(row)),
          r: pointRadius(row.exposureShare) + (row.iteration === latestIteration(model) ? 0.8 : 0),
          color
        }
      ]))
    }];
  })));

  applyLinkedHover();
}

function addArtistGroupFromCell(cell) {
  const model = activeModel();
  const rows = artistRowsForAtlasCell(model, cell);
  const names = [...new Set(rows.map(creatorName).filter(Boolean))];
  const keys = [...new Set(names.map(creatorKey).filter(Boolean))];
  if (!names.length) {
    return;
  }
  console.info("[VAIFAIR atlas selection]", {
    label: formatAtlasCellLabel(cell),
    xKey: cell.xKey,
    x: cell.x,
    yKey: cell.yKey,
    y: cell.y,
    creators: names.length,
    countries: [...new Set(rows.map((artist) => countryCode(artist.country)))].sort(),
    sample: names.slice(0, 12)
  });
  const id = `g-${Date.now()}`;
  const color = palette[state.groups.length % palette.length];
  state.groups.push({
    id,
    name: formatAtlasCellLabel(cell),
    color,
    gender: "any",
    countries: [],
    continent: "any",
    language: "",
    popularity: "any",
    ageMin: null,
    ageMax: null,
    artistNames: names,
    creatorKeys: keys,
    sourceCell: {
      xKey: cell.xKey,
      x: cell.x,
      yKey: cell.yKey,
      y: cell.y
    }
  });
  state.focusGroupId = id;
  state.selectedArtistKeys = new Set(names);
  renderAfterCreatorGroupSelection();
}

function createPendingModelTab(request) {
  state.pendingRunCounter += 1;
  const id = `pending-run-${Date.now()}-${state.pendingRunCounter}`;
  const label = `${request.model || "Model"} intervention`;
  const pendingModel = {
    id,
    label,
    runName: label,
    runIndex: state.models.length + 1,
    pending: true,
    status: "queued",
    request,
    runIds: []
  };
  state.models.push(pendingModel);
  state.runControlOpen = false;
  renderAll();
  return id;
}

function updatePendingModelTab(id, status) {
  const model = state.models.find((entry) => entry.id === id);
  if (!model) return;
  model.status = status?.status || model.status || "running";
  if (status?.job_id) model.jobId = status.job_id;
  updateModelControls();
}

function removePendingModelTab(id) {
  state.models = state.models.filter((model) => model.id !== id);
  if (state.activeModelId === id) state.activeModelId = completedModels()[0]?.id || null;
  renderAll();
}

function clampTourStep() {
  state.tourStep = Math.max(0, Math.min(tourSteps.length - 1, state.tourStep));
}

function closeTour() {
  state.tourOpen = false;
  els.tourOverlay?.classList.remove("is-open");
  els.tourOverlay?.setAttribute("aria-hidden", "true");
}

function openTour(step = 0) {
  state.tourOpen = true;
  state.tourStep = step;
  renderTour();
}

function positionTourCard(targetRect) {
  if (!els.tourCard) return;
  const margin = 12;
  const cardWidth = Math.min(360, window.innerWidth - margin * 2);
  const cardHeight = els.tourCard.offsetHeight || 190;
  let left = targetRect.right + margin;
  let top = targetRect.top;
  if (left + cardWidth > window.innerWidth - margin) left = targetRect.left - cardWidth - margin;
  if (left < margin) left = Math.min(window.innerWidth - cardWidth - margin, margin);
  if (top + cardHeight > window.innerHeight - margin) top = window.innerHeight - cardHeight - margin;
  top = Math.max(margin, top);
  els.tourCard.style.left = `${left}px`;
  els.tourCard.style.top = `${top}px`;
}

function tourTargetRect(step) {
  const selectors = (step.selectors || [step.selector]).filter(Boolean);
  const rects = selectors
    .flatMap((selector) => [...document.querySelectorAll(selector)])
    .map((node) => node.getBoundingClientRect())
    .filter((rect) => rect.width > 0 && rect.height > 0);
  if (!rects.length) {
    const fallback = document.querySelector(".model-tab-frame")?.getBoundingClientRect();
    return fallback || { left: 12, top: 12, width: 320, height: 180, right: 332, bottom: 192 };
  }
  const left = d3.min(rects, (rect) => rect.left);
  const top = d3.min(rects, (rect) => rect.top);
  const right = d3.max(rects, (rect) => rect.right);
  const bottom = d3.max(rects, (rect) => rect.bottom);
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

function renderTour() {
  if (!els.tourOverlay || !state.tourOpen) return;
  clampTourStep();
  const step = tourSteps[state.tourStep];
  const rect = tourTargetRect(step);
  const pad = 5;
  els.tourOverlay.classList.add("is-open");
  els.tourOverlay.setAttribute("aria-hidden", "false");
  els.tourSpotlight.style.left = `${Math.max(6, rect.left - pad)}px`;
  els.tourSpotlight.style.top = `${Math.max(6, rect.top - pad)}px`;
  els.tourSpotlight.style.width = `${Math.max(30, Math.min(window.innerWidth - 12, rect.width + pad * 2))}px`;
  els.tourSpotlight.style.height = `${Math.max(30, Math.min(window.innerHeight - 12, rect.height + pad * 2))}px`;
  els.tourCount.textContent = `${state.tourStep + 1} / ${tourSteps.length}`;
  els.tourTitle.textContent = step.title;
  els.tourBody.textContent = step.body;
  els.tourBack.disabled = state.tourStep === 0;
  els.tourNext.textContent = state.tourStep === tourSteps.length - 1 ? "Done" : "Next";
  requestAnimationFrame(() => positionTourCard(rect));
}

function renderAll() {
  if (!state.models.length) return;
  updateModelControls();
  renderGroupControls();
  renderUserGroupControls();
  updateSelectedArtistsStatus();
  updateMetrics();
  updateActiveSummary();
  renderArtistRepresentativenessAtlas();
  renderArtistTrajectory();
  renderArtistScatter();
  renderUserArtistExposureBars();
  renderUserArtistOutcomeChart();
  renderUserArtistEvolution();
  renderTour();
}

function markFocusedAtlasCells() {
  const model = activeModel();
  const focused = focusGroup();
  d3.selectAll(".artist-atlas-cell")
    .classed("is-focused", function() {
      const d = d3.select(this).datum();
      return Boolean(focused && d && (d.artistRows || []).some((artist) => providerMatchesGroup(focused, artist, model)));
    })
    .select(".atlas-cell-bg")
    .attr("stroke", function() {
      const d = d3.select(this.parentNode).datum();
      return focused && d && (d.artistRows || []).some((artist) => providerMatchesGroup(focused, artist, model)) ? colors.ink : colors.line;
    })
    .attr("stroke-width", function() {
      const d = d3.select(this.parentNode).datum();
      return focused && d && (d.artistRows || []).some((artist) => providerMatchesGroup(focused, artist, model)) ? 2 : 1;
    });
}

function renderAfterCreatorGroupSelection() {
  if (!state.models.length) return;
  updateModelControls();
  renderGroupControls();
  updateSelectedArtistsStatus();
  updateMetrics();
  updateActiveSummary();
  markFocusedAtlasCells();
  requestAnimationFrame(() => {
    renderArtistTrajectory();
    renderArtistScatter();
    renderUserArtistExposureBars();
    renderUserArtistOutcomeChart();
    renderUserArtistEvolution();
    renderTour();
  });
}

function renderAfterUserGroupSelection() {
  renderAll();
  requestAnimationFrame(() => {
    renderUserArtistExposureBars();
    renderUserArtistOutcomeChart();
    renderUserArtistEvolution();
  });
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
    continent: els.groupContinent?.value || "any",
    language: els.groupLanguage?.value.trim() || "",
    popularity: els.groupPopularity?.value || "any",
    ageMin,
    ageMax,
    artistNames: []
  });
  state.focusGroupId = id;
  els.groupName.value = `Group ${state.groups.length}`;
  els.groupColor.value = palette[state.groups.length % palette.length];
  els.groupGender.value = "any";
  if (els.groupPopularity) els.groupPopularity.value = "any";
  if (els.groupContinent) els.groupContinent.value = "any";
  els.groupCountry.value = "";
  if (els.groupLanguage) els.groupLanguage.value = "";
  els.groupAgeMin.value = "";
  els.groupAgeMax.value = "";
  renderAll();
}

function addUserGroupFromControls() {
  const name = els.userGroupName.value.trim() || `User group ${state.userGroups.length}`;
  const id = `u-${Date.now()}`;
  const countries = parseCountries(els.userGroupCountry.value);
  const ageMin = els.userGroupAgeMin.value === "" ? null : num(els.userGroupAgeMin.value);
  const ageMax = els.userGroupAgeMax.value === "" ? null : num(els.userGroupAgeMax.value);
  const group = {
    id,
    name,
    pattern: els.userGroupPattern.value || userPatternKinds[(state.userGroups.length - 1) % userPatternKinds.length],
    gender: els.userGroupGender.value,
    countries,
    continent: els.userContinent?.value || "any",
    language: els.userLanguage?.value.trim() || "",
    popularity: els.userPopularity?.value || "any",
    ageMin,
    ageMax
  };
  state.userGroups.push(group);
  state.focusUserGroupId = id;
  const matchedUsers = rowsForUserGroup(activeModel(), group);
  console.info("[VAIFAIR user group selection]", {
    name,
    countries,
    users: matchedUsers.length,
    matchedCountries: [...new Set(matchedUsers.map((user) => countryCode(user.country)))].sort(),
    sample: matchedUsers.slice(0, 12).map((user) => user.user_id)
  });
  els.userGroupName.value = `User group ${state.userGroups.length}`;
  els.userGroupPattern.value = userPatternKinds[(state.userGroups.length - 1) % userPatternKinds.length];
  els.userGroupGender.value = "any";
  if (els.userPopularity) els.userPopularity.value = "any";
  if (els.userContinent) els.userContinent.value = "any";
  els.userGroupCountry.value = "";
  if (els.userLanguage) els.userLanguage.value = "";
  els.userGroupAgeMin.value = "";
  els.userGroupAgeMax.value = "";
  renderAfterUserGroupSelection();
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
      continent: "any",
      language: "",
      popularity: "any",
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
  [els.sketchX, els.sketchY].filter(Boolean).forEach((select) => {
    select.innerHTML = sketchAxes.map((axis) => `<option value="${axis.key}">${axis.label}</option>`).join("");
  });
  if (els.sketchX) els.sketchX.value = state.sketchX;
  if (els.sketchY) els.sketchY.value = state.sketchY;
}

async function boot() {
  const config = await VistaApi.loadConfig();
  applyRuntimeConfig(config);
  state.experiment = await VistaApi.loadExperiment(els.dataset.value);
  state.models = prepareModels(state.experiment.models);
  buildCountryOptions(state.models);
  buildArtistLanguageOptions(state.models);
  state.activeModelId = state.models[0]?.id;
  state.selectedIteration = null;
  state.selectedArtistKeys.clear();
  resetArtistGroups();
  resetUserGroups();
  initializeSketchControls();
  updateRangeLabels();
  updateBrushCount();
  installPanelExpanders();
  renderAll();
  checkBackendReady();
}

els.modelView.addEventListener("change", () => {
  state.activeModelId = els.modelView.value;
  if (!activeModel().runIds.includes(state.selectedIteration)) state.selectedIteration = null;
  state.selectedArtistKeys.clear();
  state.selectedUser = null;
  renderAll();
});

els.dataset.addEventListener("change", async () => {
  setApiStatus("loading");
  state.experiment = await VistaApi.loadExperiment(els.dataset.value);
  state.models = prepareModels(state.experiment.models);
  buildCountryOptions(state.models);
  buildArtistLanguageOptions(state.models);
  state.activeModelId = state.models[0]?.id;
  state.selectedIteration = null;
  state.selectedArtistKeys.clear();
  state.compare = false;
  state.selectedUser = null;
  resetArtistGroups();
  resetUserGroups();
  renderAll();
  checkBackendReady();
});

els.closeRunControl?.addEventListener("click", () => {
  state.runControlOpen = false;
  renderAll();
});

els.tourStart?.addEventListener("click", () => openTour(0));
els.tourClose?.addEventListener("click", closeTour);
els.tourOverlay?.querySelector(".tour-dim")?.addEventListener("click", closeTour);
els.tourBack?.addEventListener("click", () => {
  state.tourStep -= 1;
  renderTour();
});
els.tourNext?.addEventListener("click", () => {
  if (state.tourStep >= tourSteps.length - 1) {
    closeTour();
    return;
  }
  state.tourStep += 1;
  renderTour();
});
window.addEventListener("resize", () => renderTour());
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeArtistContextMenu();
  if (!state.tourOpen || event.key !== "Escape") return;
  closeTour();
});

els.addGroup.addEventListener("click", addGroupFromControls);
els.addUserGroup?.addEventListener("click", addUserGroupFromControls);
els.addBrushedGroup?.addEventListener("click", addBrushedGroupFromSketch);
els.artistsExclude?.addEventListener("change", () => {
  state.excludedArtists = parseArtistList(els.artistsExclude.value);
  syncArtistRunLists();
});
els.clearExcludedArtists?.addEventListener("click", () => {
  state.excludedArtists = [];
  syncArtistRunLists();
});
els.exportConfig?.addEventListener("click", exportRunConfig);
els.importConfig?.addEventListener("change", () => importRunConfig(els.importConfig.files?.[0]));
els.ppWeight?.addEventListener("change", updatePpControls);
els.groupCountry.addEventListener("input", renderCountrySuggestions);
els.userGroupCountry?.addEventListener("input", renderUserCountrySuggestions);
document.querySelector("#atlasGenderToggle")?.addEventListener("click", () => {
  state.showExtendedArtistGenders = !state.showExtendedArtistGenders;
  renderArtistRepresentativenessAtlas();
});
els.atlasGrouping?.addEventListener("change", () => {
  state.atlasGrouping = els.atlasGrouping.value;
  renderArtistRepresentativenessAtlas();
});
els.atlasOrder?.addEventListener("change", () => {
  state.atlasOrder = els.atlasOrder.value;
  renderArtistRepresentativenessAtlas();
});
els.atlasX?.addEventListener("change", () => {
  state.atlasX = els.atlasX.value;
  renderArtistRepresentativenessAtlas();
});
els.atlasY?.addEventListener("change", () => {
  state.atlasY = els.atlasY.value;
  renderArtistRepresentativenessAtlas();
});
els.atlasRelativeEncoding?.addEventListener("change", () => {
  state.atlasRelativeEncoding = els.atlasRelativeEncoding.checked;
  renderArtistRepresentativenessAtlas();
});
els.trajectoryMode?.addEventListener("change", () => {
  state.trajectoryMode = els.trajectoryMode.value;
  renderArtistTrajectory(true);
});
els.userEvolutionMode?.addEventListener("change", () => {
  state.userEvolutionMode = els.userEvolutionMode.value;
  renderUserArtistEvolution(true);
});
els.targetDistribution?.addEventListener("change", () => {
  state.targetDistribution = els.targetDistribution.value;
  renderAll();
});
els.userPlotX?.addEventListener("change", () => {
  state.userPlotX = els.userPlotX.value;
  renderUserArtistOutcomeChart();
});
els.userPlotY?.addEventListener("change", () => {
  state.userPlotY = els.userPlotY.value;
  renderUserArtistOutcomeChart();
});
els.sketchX?.addEventListener("change", () => {
  state.sketchX = els.sketchX.value;
  state.brushedUserIds.clear();
  updateBrushCount();
  renderUserScatter();
});
els.sketchY?.addEventListener("change", () => {
  state.sketchY = els.sketchY.value;
  state.brushedUserIds.clear();
  updateBrushCount();
  renderUserScatter();
});
els.overlapMode?.addEventListener("change", () => {
  state.overlapMode = els.overlapMode.value;
  renderSetOverlap();
});

els.runLoop.addEventListener("click", async () => {
  els.runLoop.disabled = true;
  els.runLoop.textContent = "Running...";
  setApiStatus("run queued");
  state.excludedArtists = parseArtistList(els.artistsExclude.value);
  syncArtistRunLists();
  const request = currentRunRequest();
  const pendingId = createPendingModelTab(request);
  try {
    const payload = await VistaApi.runLoop(request, {
      onStatus: (status) => {
        updatePendingModelTab(pendingId, status);
        setApiStatus(status?.status ? `run ${status.status}` : "run running");
      }
    });
    if (payload.models) {
      const previousModels = rawArray(state.experiment?.models);
      state.experiment = payload.models.length === 1
        ? { ...payload, models: [...previousModels, { ...payload.models[0], loadedAt: new Date().toISOString() }] }
        : payload;
    } else {
      state.experiment = await VistaApi.loadExperiment(els.dataset.value);
    }
    state.models = prepareModels(state.experiment.models);
    buildArtistLanguageOptions(state.models);
    const completedAfterRun = completedModels();
    state.activeModelId = completedAfterRun[completedAfterRun.length - 1]?.id || state.activeModelId;
    state.selectedIteration = null;
    state.selectedArtistKeys.clear();
    state.compare = false;
    state.runControlOpen = false;
    setApiStatus("backend ready", "ready");
    renderAll();
  } catch (error) {
    removePendingModelTab(pendingId);
    setApiStatus("backend unavailable", "error");
    showBackendDiagnostic("error", "Run request failed", error.message);
    alert(`The recommender backend did not create a model run yet.\n\nExpected POST dictionary:\n{ n, dataset, model, choice_model, config, artists_to_exclude }\n\n${error.message}`);
  } finally {
    els.runLoop.disabled = false;
    els.runLoop.textContent = "Create model run";
  }
});

window.addEventListener("resize", () => {
  clearTimeout(window.__vistaResize);
  window.__vistaResize = setTimeout(renderAll, 120);
});

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  if (!event.target.closest(".artist-context-menu")) closeArtistContextMenu();
  if (!document.querySelector(".app-shell")?.contains(event.target)) return;
  if (isInteractiveClickTarget(event.target)) return;
  clearFocusedArtistGroup();
});

boot().catch((error) => {
  document.body.innerHTML = `<pre style="padding:24px;color:#b35a4a">${error.stack || error.message}</pre>`;
});



