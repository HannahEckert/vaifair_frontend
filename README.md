# VISTA Model Run Studio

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
  "useServerProxy": true,
  "endpoints": {
    "touch": "/",
    "runLoop": "/api/run-loop",
    "experiment": "/api/experiments/{dataset}"
  }
}
```

Use `backendBaseUrl` for the backend domain and port.

Use `endpoints.runLoop` for the backend route that starts a new model run.

Use `endpoints.experiment` only if the backend provides a route for loading existing experiment data.

Use `endpoints.touch` for a small health-check route. `/` is fine if the backend returns anything useful there.

## 3. How the Proxy Works

With `"useServerProxy": true`, the browser only talks to the local UI server. The UI server forwards requests to the backend.

| Browser calls | Node server forwards to |
| --- | --- |
| `GET /ui-api/touch` | `{backendBaseUrl}{endpoints.touch}` |
| `POST /ui-api/run-loop` | `{backendBaseUrl}{endpoints.runLoop}` |
| `GET /ui-api/experiments/babyLFM5k` | `{backendBaseUrl}/api/experiments/babyLFM5k` |

This avoids browser CORS problems and keeps the backend URL in one config file.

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

The visualization code currently expects these fields:

| Data block | Required fields |
| --- | --- |
| `demographics` | `user_id`, `country`, `age`, `gender` |
| `tracks` | `track_id`, `artist`, `title`, `country`, `gender` |
| `trainingInteractions` | `user_id:token`, `item_id:token` |
| `runs[].topK` | `user_id`, `item_id`, `rank` |
| `runs[].ndcg` | `user_id`, `ndcg@10` |

`accepted` is loaded if available, but the current visualizations mainly use `topK`, `ndcg`, users, tracks, and training interactions.

## 8. Fallback Sample Data

If the backend is offline, the UI loads bundled sample data from:

```text
data/babyLFM1k/
```

This is only for UI testing. The configured backend default remains `babyLFM5k`.

## 9. Quick Troubleshooting

If `Touch backend` fails:

- Check that uvicorn is running on port `8000`.
- Check `backendBaseUrl` in `config/app.config.json`.
- Check `endpoints.touch`.

If `Create model run` fails:

- Check `endpoints.runLoop`.
- Confirm the backend accepts the JSON body shown above.
- Look at the backend terminal for the FastAPI error.

If the UI opens but shows sample data:

- The backend experiment-loading route did not answer successfully.
- Either implement `GET /api/experiments/{dataset}` or continue using sample data until a model run is created.

If the browser has CORS errors:

- Keep `"useServerProxy": true`.
- Open the UI through `http://127.0.0.1:5177/`, not by double-clicking `index.html`.
