(function () {
  const API_BASE = window.VISTA_API_BASE || "http://127.0.0.1:8000";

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
    const root = "./data/babyLFM1k";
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
      dataset: "babyLFM1k",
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

  async function loadExperiment(dataset) {
    try {
      const response = await fetch(`${API_BASE}/api/experiments/${dataset}`);
      if (!response.ok) throw new Error("API unavailable");
      const payload = await response.json();
      return { source: "api", ...payload };
    } catch (error) {
      return loadSampleExperiment();
    }
  }

  async function runLoop(payload) {
    const response = await fetch(`${API_BASE}/api/run-loop`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!response.ok) throw new Error(await response.text());
    return response.json();
  }

  window.VistaApi = { loadExperiment, runLoop };
})();
