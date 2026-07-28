(function () {
  const fallbackConfig = {
    backendBaseUrl: "http://127.0.0.1:8000",
    useServerProxy: "auto",
    endpoints: {
      touch: "/",
      runLoop: "/runs",
      runStatus: "/runs/{job_id}",
      experiment: "/api/experiments/{dataset}"
    },
    defaults: {
      dataset: "babyLFM5k",
      model: "BPR",
      choice_model: "consume_all",
      config: "recbole_config_default.yaml",
      n: 2,
      artists_to_exclude: null,
      artists_to_include: null
    },
    options: {
      datasets: ["babyLFM5k"],
      models: ["BPR"],
      choice_models: ["consume_all", "random"],
      configs: ["recbole_config_default.yaml"]
    },
    sampleDataset: "babyLFM5k"
  };

  let runtimeConfig = fallbackConfig;

  function isLocalHost() {
    return ["localhost", "127.0.0.1", ""].includes(window.location.hostname);
  }

  function plainUrl(value) {
    const raw = String(value || "").trim();
    const markdownMatch = raw.match(/\((https?:\/\/[^)]+)\)/i);
    return (markdownMatch?.[1] || raw).replace(/[)\]]+$/g, "");
  }

  function configuredBackendBaseUrl() {
    const raw = plainUrl(runtimeConfig.backendBaseUrl || window.location.origin);
    try {
      const url = new URL(raw, window.location.origin);
      const isLocalBackend = ["localhost", "127.0.0.1"].includes(url.hostname);
      return isLocalBackend && !isLocalHost() ? window.location.origin : url.toString();
    } catch (error) {
      return window.location.origin;
    }
  }

  function shouldUseServerProxy() {
    if (runtimeConfig.useServerProxy === "auto") return isLocalHost();
    return runtimeConfig.useServerProxy === true;
  }

  function mergeConfig(config) {
    return {
      ...fallbackConfig,
      ...config,
      endpoints: { ...fallbackConfig.endpoints, ...(config.endpoints || {}) },
      defaults: { ...fallbackConfig.defaults, ...(config.defaults || {}) },
      options: { ...fallbackConfig.options, ...(config.options || {}) }
    };
  }

  async function loadConfig() {
    try {
      const response = await fetch("./config/app.config.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`Could not load config/app.config.json`);
      runtimeConfig = mergeConfig(await response.json());
    } catch (error) {
      runtimeConfig = fallbackConfig;
    }
    window.VAIFAIR_CONFIG = runtimeConfig;
    window.VISTA_CONFIG = runtimeConfig;
    return runtimeConfig;
  }

  function endpointUrl(name, params = {}) {
    if (shouldUseServerProxy()) {
      if (name === "touch") return "/ui-api/touch";
      if (name === "runLoop") return "/ui-api/run-loop";
      if (name === "runStatus") return `/ui-api/runs/${encodeURIComponent(params.job_id)}`;
      if (name === "experiment") return `/ui-api/experiments/${encodeURIComponent(params.dataset)}`;
    }
    const path = runtimeConfig.endpoints[name].replace("{dataset}", encodeURIComponent(params.dataset || ""));
    return new URL(path.replace("{job_id}", encodeURIComponent(params.job_id || "")), configuredBackendBaseUrl()).toString();
  }

  async function responseError(response, fallback) {
    const text = await response.text().catch(() => "");
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      try {
        const payload = JSON.parse(text);
        return payload.detail || payload.error || fallback;
      } catch (error) {
        return fallback;
      }
    }
    const looksLikeHtml = text.trim().startsWith("<");
    return `${fallback} (${response.status}) at ${response.url}${looksLikeHtml ? ". The server returned an HTML page, so the frontend is probably pointing to the static site instead of the FastAPI backend." : ""}`;
  }

  async function fetchDelimited(path, delimiter = ",") {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Could not load ${path}`);
    const text = await response.text();
    return delimiter === "\t" ? d3.tsvParse(text, d3.autoType) : d3.csvParse(text, d3.autoType);
  }

  async function fetchRows(path, columns, delimiter = "\t") {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Could not load ${path}`);
    const rows = d3.dsvFormat(delimiter).parseRows(await response.text());
    return rows.map((values) => Object.fromEntries(columns.map((column, index) => [column, d3.autoType({ value: values[index] }).value])));
  }

  function parseTextTable(content, delimiter = ",") {
    const text = String(content || "").trim();
    if (!text) return [];
    return delimiter === "\t" ? d3.tsvParse(text, d3.autoType) : d3.csvParse(text, d3.autoType);
  }

  function backendFileContent(entry) {
    if (!entry) return "";
    if (typeof entry === "string") return entry;
    return entry.content || "";
  }

  function firstBackendFile(files, groupName, matcher) {
    const group = files?.[groupName] || {};
    return Object.entries(group).find(([name]) => matcher(name))?.[1];
  }

  function parseBackendFilesPayload(payload, fallbackDataset) {
    const files = payload?.files;
    if (!files) return null;
    const acceptedFiles = files.Accepted_songs || files.accepted_songs || {};
    const proportionFiles = files.Proportions || files.proportions || {};
    const otherFiles = files.Other || files.other || {};
    const userFiles = files.User || files.user || {};
    const iterationIds = Object.keys(acceptedFiles)
      .map((name) => name.match(/iteration_(\d+)/)?.[1])
      .filter(Boolean)
      .map(Number)
      .sort((a, b) => a - b);
    const runs = iterationIds.map((iteration) => ({
      iteration,
      accepted: parseTextTable(backendFileContent(acceptedFiles[`accepted_songs_iteration_${iteration}.csv`])),
      countryProportions: parseTextTable(backendFileContent(proportionFiles[`country_proportions_iteration_${iteration}.csv`])),
      genderProportions: parseTextTable(backendFileContent(proportionFiles[`gender_proportions_iteration_${iteration}.csv`]))
    }));
    const artistExposures = parseTextTable(backendFileContent(firstBackendFile(files, "Other", (name) => name === "artist_exposures.csv") || otherFiles["artist_exposures.csv"]));
    const userStatistics = parseTextTable(backendFileContent(firstBackendFile(files, "User", (name) => name === "user_statistics.csv") || userFiles["user_statistics.csv"]));
    const userCountryTrainProportions = parseTextTable(backendFileContent(proportionFiles["user_country_train_proportions.csv"]));
    const userGenderTrainProportions = parseTextTable(backendFileContent(proportionFiles["user_gender_train_proportions.csv"]));
    const artistLanguageMatching = parseTextTable(backendFileContent(firstBackendFile(files, "Other", (name) => name === "artist_language_matching.csv")));
    return {
      source: "api",
      dataset: payload.dataset || fallbackDataset,
      models: [{
        id: payload.parameters?.model || payload.model || "BPR",
        label: `${payload.parameters?.model || payload.model || "BPR"} backend run`,
        createdAt: payload.created_at || new Date().toISOString(),
        userStatistics,
        artistExposures,
        artistLanguageMatching,
        userCountryTrainProportions,
        userGenderTrainProportions,
        runs,
        parameters: payload.parameters || {}
      }]
    };
  }

  async function loadSampleExperiment() {
    const dataset = runtimeConfig.sampleDataset || runtimeConfig.defaults.dataset || "babyLFM5k";
    const root = `./data/${dataset}`;
    if (dataset === "babyLFM5k") {
      const [demographics, tracks, userStatistics, artistExposures, artistLanguageMatching, userCountryTrainProportions, userGenderTrainProportions, params] = await Promise.all([
        fetchRows(`${root}/demographics.tsv`, ["country", "age", "gender", "user_id"]),
        fetchRows(`${root}/tracks.tsv`, ["track_id", "artist", "title", "country", "gender"]),
        fetchDelimited(`${root}/user_statistics.csv`),
        fetchDelimited(`${root}/artist_exposures.csv`),
        fetchDelimited(`${root}/artist_language_matching.csv`).catch(() => []),
        fetchDelimited(`${root}/user_country_train_proportions.csv`),
        fetchDelimited(`${root}/user_gender_train_proportions.csv`),
        fetch(`${root}/params.json`).then((response) => response.ok ? response.json() : {})
      ]);
      const iterationSet = new Set();
      Object.keys(artistExposures[0] || {}).forEach((key) => {
        const match = key.match(/^iteration_(\d+)_exposure$/);
        if (match) iterationSet.add(Number(match[1]));
      });
      Object.keys(userStatistics[0] || {}).forEach((key) => {
        const match = key.match(/^iteration_(\d+)_ndcg@10$/);
        if (match) iterationSet.add(Number(match[1]));
      });
      const iterations = [...iterationSet].sort((a, b) => a - b);
      const runs = await Promise.all(iterations.map(async (iteration) => ({
        iteration,
        accepted: await fetchDelimited(`${root}/accepted_songs_iteration_${iteration}.csv`),
        countryProportions: await fetchDelimited(`${root}/country_proportions_iteration_${iteration}.csv`),
        genderProportions: await fetchDelimited(`${root}/gender_proportions_iteration_${iteration}.csv`)
      })));
      return {
        source: "sample",
        dataset,
        models: [{
          id: params.model || "BPR",
          label: `${params.model || "BPR"} ${dataset}`,
          createdAt: "sample",
          demographics,
          tracks,
          userStatistics,
          artistExposures,
          artistLanguageMatching,
          userCountryTrainProportions,
          userGenderTrainProportions,
          runs
        }]
      };
    }

    throw new Error(`Unsupported local dataset "${dataset}". This dashboard is configured to use only data/babyLFM5k.`);
  }

  function normalizeExperiment(payload, fallbackDataset) {
    if (!payload) return null;
    if (payload.results) return normalizeExperiment({ ...payload.results, parameters: payload.parameters, created_at: payload.created_at, job_id: payload.job_id }, payload.parameters?.dataset || fallbackDataset);
    if (payload.result) return normalizeExperiment(payload.result, payload.parameters?.dataset || payload.dataset || fallbackDataset);
    if (payload.data) return normalizeExperiment(payload.data, payload.parameters?.dataset || payload.dataset || fallbackDataset);
    if (payload.output) return normalizeExperiment(payload.output, payload.parameters?.dataset || payload.dataset || fallbackDataset);
    if (payload.experiment) return normalizeExperiment(payload.experiment, payload.parameters?.dataset || payload.dataset || fallbackDataset);
    if (payload.files) {
      const parsed = parseBackendFilesPayload(payload, fallbackDataset);
      if (parsed) return parsed;
    }
    if (payload.models) return { source: "api", ...payload };
    if (payload.demographics && payload.tracks && payload.trainingInteractions && payload.runs) {
      return {
        source: "api",
        dataset: payload.dataset || fallbackDataset,
        models: [{
          id: payload.model || "BPR",
          label: payload.label || `${payload.model || "BPR"} model run`,
          createdAt: payload.createdAt || new Date().toISOString(),
          demographics: payload.demographics,
          tracks: payload.tracks,
          trainingInteractions: payload.trainingInteractions,
          runs: payload.runs
        }]
      };
    }
    return { source: "api", dataset: payload.dataset || fallbackDataset, models: [payload] };
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function arrayLength(value) {
    return Array.isArray(value) ? value.length : 0;
  }

  function summarizeRun(run) {
    if (!run || typeof run !== "object") return run;
    return {
      keys: Object.keys(run),
      iteration: run.iteration ?? run.run,
      accepted: arrayLength(run.accepted || run.accepted_songs),
      topK: arrayLength(run.topK || run.top_k || run.recommendations),
      ndcg: arrayLength(run.ndcg || run.ndcg_per_user)
    };
  }

  function summarizeModel(model) {
    if (!model || typeof model !== "object") return model;
    const runs = model.runs || model.iterations || [];
    return {
      keys: Object.keys(model),
      id: model.id,
      label: model.label,
      tracks: arrayLength(model.tracks || model.items),
      demographics: arrayLength(model.demographics || model.users),
      artistExposures: arrayLength(model.artistExposures || model.artist_exposures),
      userStatistics: arrayLength(model.userStatistics || model.user_statistics),
      runs: arrayLength(runs),
      firstRun: summarizeRun(runs[0])
    };
  }

  function summarizeExperimentPayload(payload) {
    if (!payload || typeof payload !== "object") return payload;
    const models = payload.models || (payload.results?.models) || (payload.result?.models) || [];
    return {
      keys: Object.keys(payload),
      status: payload.status,
      job_id: payload.job_id,
      dataset: payload.dataset || payload.parameters?.dataset,
      models: arrayLength(models),
      firstModel: summarizeModel(models[0] || payload)
    };
  }

  function logBackendPayload(label, payload) {
    console.groupCollapsed(`[VAIFAIR backend] ${label}`);
    console.log("summary", summarizeExperimentPayload(payload));
    console.log("raw", payload);
    console.groupEnd();
  }

  async function pollRun(job, request, options = {}) {
    const jobId = job.job_id;
    if (!jobId) return normalizeExperiment(job, request.dataset);
    const maxPolls = Number(runtimeConfig.runPolling?.maxPolls || 720);
    const intervalMs = Number(runtimeConfig.runPolling?.intervalMs || 2500);
    options.onStatus?.({ status: job.status || "queued", job_id: jobId });
    for (let attempt = 0; attempt < maxPolls; attempt += 1) {
      const response = await fetch(endpointUrl("runStatus", { job_id: jobId }), { cache: "no-store" });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail || payload?.error || `Run status failed (${response.status})`);
      options.onStatus?.(payload);
      if (payload.status === "completed") {
        logBackendPayload(`completed job ${jobId}`, payload);
        const experiment = normalizeExperiment(payload, request.dataset);
        logBackendPayload(`normalized job ${jobId}`, experiment);
        if (!experiment?.models?.length) throw new Error("Run completed but returned no model data.");
        return experiment;
      }
      if (payload.status === "failed") {
        throw new Error(payload.error || payload.stderr || "Backend run failed.");
      }
      await sleep(intervalMs);
    }
    throw new Error(`Run ${jobId} did not finish before the polling timeout.`);
  }

  async function loadExperiment(dataset) {
    try {
      const response = await fetch(endpointUrl("experiment", { dataset }));
      if (!response.ok) throw new Error("API unavailable");
      const payload = normalizeExperiment(await response.json(), dataset);
      if (!payload?.models?.length) throw new Error("API returned no models");
      return payload;
    } catch (error) {
      return loadSampleExperiment();
    }
  }

  async function touchBackend() {
    const url = endpointUrl("touch");
    let response;
    try {
      response = await fetch(url, { cache: "no-store" });
    } catch (error) {
      throw new Error(`Could not reach backend at ${url}. If the Network tab shows a response but JavaScript reports a failure, the backend probably needs CORS for ${window.location.origin}. Original error: ${error.message}`);
    }
    const contentType = response.headers.get("content-type") || "";
    if (!response.ok) throw new Error(await responseError(response, "Backend touch failed"));
    if (!contentType.includes("application/json")) {
      throw new Error(`Backend touch returned non-JSON content at ${response.url}. Check backendBaseUrl in config/app.config.json.`);
    }
    const payload = await response.json().catch(() => ({ ok: response.ok, status: response.status }));
    return {
      ok: payload.ok ?? (payload.status === "ok" || response.ok),
      status: response.status,
      backendBaseUrl: configuredBackendBaseUrl(),
      url: response.url,
      payload
    };
  }

  async function runLoop(payload, options = {}) {
    const request = {
      n: Number(payload.n ?? runtimeConfig.defaults.n),
      dataset: payload.dataset || runtimeConfig.defaults.dataset,
      model: payload.model || runtimeConfig.defaults.model,
      choice_model: payload.choice_model || runtimeConfig.defaults.choice_model,
      config: payload.config || runtimeConfig.defaults.config,
      artists_to_exclude: payload.artists_to_exclude ?? runtimeConfig.defaults.artists_to_exclude,
      pp: Boolean(payload.pp),
      pp_dimension: payload.pp_dimension || runtimeConfig.defaults.pp_dimension || "country",
      pp_l: Number(payload.pp_l ?? runtimeConfig.defaults.pp_l ?? 0),
      pp_target_distribution: payload.pp_target_distribution || runtimeConfig.defaults.pp_target_distribution || "interactions",
      pp_seed: Number(payload.pp_seed ?? runtimeConfig.defaults.pp_seed ?? 42)
    };
    const includeArtists = payload.artists_to_include ?? runtimeConfig.defaults.artists_to_include;
    if (Array.isArray(includeArtists) && includeArtists.length) request.artists_to_include = includeArtists;
    const url = endpointUrl("runLoop");
    const postDictionary = JSON.parse(JSON.stringify(request));
    const postBody = JSON.stringify(postDictionary);
    window.__VAIFAIR_LAST_POST_DICTIONARY__ = postDictionary;
    window.__VAIFAIR_LAST_POST_BODY__ = postBody;
    console.groupCollapsed("[VAIFAIR backend] POST /runs request");
    console.log("url", url);
    console.log("POST dictionary", postDictionary);
    console.log("POST dictionary JSON", JSON.stringify(postDictionary, null, 2));
    console.log("fetch body", postBody);
    console.groupEnd();
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: postBody
      });
    } catch (error) {
      throw new Error(`Could not send POST request to ${url}. If the backend received it but the browser blocks the response, enable CORS for ${window.location.origin}. Original error: ${error.message}`);
    }
    if (!response.ok) throw new Error(await responseError(response, "Run request failed"));
    const responsePayload = await response.json();
    logBackendPayload("initial POST response", responsePayload);
    if (responsePayload.job_id || responsePayload.status_url) return pollRun(responsePayload, request, options);
    const experiment = normalizeExperiment(responsePayload, request.dataset);
    logBackendPayload("normalized immediate response", experiment);
    return experiment;
  }

  window.VistaApi = { loadConfig, loadExperiment, runLoop, touchBackend };
})();
