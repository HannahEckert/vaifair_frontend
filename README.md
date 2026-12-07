Complete code by Raphael Buchmüller. 

# VAIFAIR Model Run Studio

Frontend-only D3 interface for visual analysis of recommender model runs and custom intersectional groups.

The UI does not run the recommender itself. It serves HTML/CSS/JS with `server.mjs` and sends REST requests to a separate backend, usually the FastAPI app started with uvicorn.

## 1. Start the Backend

In the recommender/backend project, install the dependencies from `environment.yaml`, then start the API:

```powershell
python -m uvicorn api:app --host 0.0.0.0 --port 8000
```

Default backend address:

```text
http://127.0.0.1:8000
```

## 2. Configure the Frontend Endpoint Links

Edit:

```text
config/app.config.json
```

The important part is:

```json
{
  "backendBaseUrl": "http://127.0.0.1:8000",
  "useServerProxy": "auto",
  "endpoints": {
    "touch": "/",
    "runLoop": "/runs",
    "runStatus": "/runs/{job_id}",
    "experiment": "/api/experiments/{dataset}"
  }
}
```

Use `backendBaseUrl` for the backend domain and port.

Use `endpoints.runLoop` for the backend route that starts a new model run. The current backend returns a `job_id`, so `endpoints.runStatus` is used to poll until the job is completed.

Use `endpoints.experiment` only if the backend provides a route for loading existing experiment data.

Use `endpoints.touch` for a small health-check route. `/` is fine if the backend returns anything useful there.

## 3. How the Proxy Works

With `"useServerProxy": "auto"`, local development uses the Node UI proxy, while deployed/static hosting calls the configured backend URL directly.

For local development, the browser only talks to the local UI server. The UI server forwards requests to the backend.

| Browser calls | Node server forwards to |
| --- | --- |
| `GET /ui-api/touch` | `{backendBaseUrl}{endpoints.touch}` |
| `POST /ui-api/run-loop` | `{backendBaseUrl}{endpoints.runLoop}` |
| `GET /ui-api/runs/{job_id}` | `{backendBaseUrl}{endpoints.runStatus}` |
| `GET /ui-api/experiments/babyLFM5k` | `{backendBaseUrl}/api/experiments/babyLFM5k` |

This avoids browser CORS problems and keeps the backend URL in one config file.

For deployed static hosting, make sure `backendBaseUrl` points to the real FastAPI backend or to the same origin if `/runs` is reverse-proxied there. If it still points to `127.0.0.1`, the browser cannot reach the server-side backend from another machine.

## 4. Start the UI

From this folder:

```powershell
node server.mjs
```

If `node` is not on your PATH, use the bundled runtime:

```powershell
& "C:\Users\Raphael\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" server.mjs
```

Then open:

```text
http://127.0.0.1:5177/
```

You can also run:

```powershell
npm start
```

## 5. Request Sent to the Backend

When the user clicks `Create model run`, the frontend sends this JSON body:

```json
{
  "n": 2,
  "dataset": "babyLFM5k",
  "model": "BPR",
  "choice_model": "consume_all",
  "config": "recbole_config_default.yaml",
  "artists_to_exclude": null
}
```

These defaults also live in `config/app.config.json`:

```json
{
  "defaults": {
    "dataset": "babyLFM5k",
    "model": "BPR",
    "choice_model": "consume_all",
    "config": "recbole_config_default.yaml",
    "n": 2,
    "artists_to_exclude": null
  }
}
```

If the backend later accepts more fields, add them in `src/api.js` inside `runLoop()`.

## 6. Expected Response Shape

The easiest backend response is a full experiment object:

```json
{
  "dataset": "babyLFM5k",
  "models": [
    {
      "id": "BPR-initial",
      "label": "Initial BPR",
      "demographics": [],
      "tracks": [],
      "trainingInteractions": [],
      "runs": [
        {
          "iteration": 1,
          "topK": [],
          "accepted": [],
          "ndcg": []
        }
      ]
    }
  ]
}
```

The frontend can also accept a single model-like object and will append it as a new model run for comparison.

## 7. Data Field Names

The bundled local fallback now uses only `data/babyLFM5k/`. This folder is aggregate-first and is mapped into the dashboard model at load time.

| Data block | Required fields |
| --- | --- |
| `demographics` | `user_id`, `country`, `age`, `gender` |
| `tracks` | `track_id`, `artist`, `title`, `country`, `gender` |
| `artist_exposures.csv` | `artist`, `country`, `gender`, `train_popularity`, `iteration_N_exposure` |
| `accepted_songs_iteration_N.csv` | `user_id`, `rank`, `exposure`, `artist`, user attributes, artist attributes |
| `user_statistics.csv` | user attributes, `iteration_N_ndcg@10`, `iteration_N_average_pop`, `train_pop` |
| `user_country_train_proportions.csv` | `user_id`, country proportion columns |
| `user_gender_train_proportions.csv` | `user_id`, gender proportion columns |

API responses may still provide the older raw shape with `trainingInteractions`, `runs[].topK`, and `runs[].ndcg`; the frontend keeps that importer for backend compatibility.

## 8. Fallback Sample Data

If the backend is offline, the UI loads bundled sample data from:

```text
data/babyLFM5k/
```

This local fallback is now the same dataset family as the configured backend default.
