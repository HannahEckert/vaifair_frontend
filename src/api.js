(function () {
  const fallbackConfig = {
    backendBaseUrl: "http://127.0.0.1:8000",
    useServerProxy: true,
    endpoints: {
      touch: "/",
      runLoop: "/api/run-loop",
      experiment: "/api/experiments/{dataset}"
    },
    defaults: {
      dataset: "babyLFM5k",
      model: "BPR",
      choice_model: "consume_all",
      config: "recbole_config_default.yaml",
      n: 2,
      artists_to_exclude: null
    },
    options: {
      datasets: ["babyLFM5k", "babyLFM1k"],
      models: ["BPR"],
      choice_models: ["consume_all", "random"],
      configs: ["recbole_config_default.yaml"]
    },
    sampleDataset: "babyLFM1k"
  };

  let runtimeConfig = fallbackConfig;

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
    window.VISTA_CONFIG = runtimeConfig;
    return runtimeConfig;
  }

  function endpointUrl(name, params = {}) {
    if (runtimeConfig.useServerProxy) {
      if (name === "touch") return "/ui-api/touch";
      if (name === "runLoop") return "/ui-api/run-loop";
      if (name === "experiment") return `/ui-api/experiments/${encodeURIComponent(params.dataset)}`;
    }
    const path = runtimeConfig.endpoints[name].replace("{dataset}", encodeURIComponent(params.dataset || ""));
    return new URL(path, runtimeConfig.backendBaseUrl).toString();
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

  async function loadSampleExperiment() {
    const root = `./data/${runtimeConfig.sampleDataset || "babyLFM1k"}`;
    const iterations = [1, 2, 3];
    const [demographics, tracks, trainingInteractions] = await Promise.all([
      fetchRows(`${root}/input/demographics.tsv`, ["country", "age", "gender", "user_id"]),
      fetchRows(`${root}/input/tracks.tsv`, ["track_id", "artist", "title", "country", "gender"]),
      fetchDelimited(`${root}/input/dataset.inter`, "\t")
    ]);

    const runs = await Promise.all(iterations.map(async (iteration) => ({
      iteration,
      topK: await fetchDelimited(`${root}/output/iteration_${iteration}_top_k.tsv`, "\t"),
      accepted: await fetchDelimited(`${root}/output/iteration_${iteration}_accepted_songs.tsv`, "\t"),
      ndcg: await fetchDelimited(`${root}/output/iteration_${iteration}_ndcg_per_user.tsv`, "\t")
    })));

    return {
      source: "sample",
      dataset: runtimeConfig.sampleDataset || "babyLFM1k",
      models: [{
        id: "BPR",
        label: "BPR baseline",
        createdAt: "sample",
        demographics,
        tracks,
        trainingInteractions,
        runs
      }]
    };
  }

  function normalizeExperiment(payload, fallbackDataset) {
    if (!payload) return null;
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
    const response = await fetch(endpointUrl("touch"));
    const payload = await response.json().catch(() => ({ ok: response.ok, status: response.status }));
    if (!response.ok) throw new Error(payload.error || `Backend touch failed (${response.status})`);
    return payload;
  }

  async function runLoop(payload) {
    const request = {
      n: Number(payload.n ?? runtimeConfig.defaults.n),
      dataset: payload.dataset || runtimeConfig.defaults.dataset,
      model: payload.model || runtimeConfig.defaults.model,
      choice_model: payload.choice_model || runtimeConfig.defaults.choice_model,
      config: payload.config || runtimeConfig.defaults.config,
      artists_to_exclude: payload.artists_to_exclude ?? runtimeConfig.defaults.artists_to_exclude
    };
    const response = await fetch(endpointUrl("runLoop"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request)
    });
    if (!response.ok) throw new Error(await response.text());
    return normalizeExperiment(await response.json(), request.dataset);
  }

  window.VistaApi = { loadConfig, loadExperiment, runLoop, touchBackend };
})();
