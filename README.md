# VISTA Model Run Studio

Static D3 frontend prototype for analyzing custom intersectional groups across recommender model runs.

## Run the UI

From this folder:

```powershell
& "C:\Users\Raphael\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" server.mjs
```

Then open:

```text
http://127.0.0.1:5177/
```

The app first tries `http://127.0.0.1:8000/api/experiments/{dataset}`. If that API is not running, it loads bundled `babyLFM1k` raw files from `data/babyLFM1k/`.

## Current Views

- Single model view: one model with all completed runs/iterations.
- Comparative model view: enabled once the API returns two or more models.
- Group trajectory braid: linked temporal paths for drift, NDCG, and diversity, with labeled axes.
- Group outcome map: one circle per created group; X is recommendation drift, Y is NDCG@10, size is group size, neutral dashed lines are the average reference.
- User group sketchpad: selectable X/Y axes over user and recommender-derived metrics, with brushing to create new groups.
- Provider exposure field: neutral artist exposure overview; color is reserved for created user groups.
- Group-provider countries: rank-coordinate provider paths from the general group to provider countries; providers whose country matches the focused group are drawn in the group color.
- Group top-10 overlap: UpSet-style view of which created groups share top-10 artists or songs and which objects are specific to a single group.
- Group metric bars: hidden until at least two custom groups exist; then shows Average plus custom groups across NDCG@10, drift, and country diversity.
- User drilldown: top recommendations for the selected user and run.

## Expected REST API

`GET /api/experiments/{dataset}`

Returns model run data:

```json
{
  "source": "api",
  "dataset": "babyLFM1k",
  "models": [
    {
      "id": "BPR",
      "label": "BPR baseline",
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

`POST /api/run-loop`

Request:

```json
{
  "dataset": "babyLFM1k",
  "n": 1,
  "model": "BPR",
  "choice_model": "consume_all",
  "intervention": {
    "label": "Exposure rebalancing",
    "exposure_weight": 0.35,
    "accuracy_weight": 0.7,
    "popularity_weight": 0.25,
    "groups": [
      {
        "name": "Women UK US",
        "color": "#b35a4a",
        "gender": "f",
        "countries": ["UK", "US"],
        "ageMin": null,
        "ageMax": null
      }
    ]
  }
}
```

This endpoint should call `run_loop.py` with the selected model/choice model and use the intervention block to create a new model branch. Once the API returns two or more models, the frontend enables comparative view automatically.
