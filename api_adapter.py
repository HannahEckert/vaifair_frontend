from __future__ import annotations

import csv
import os
import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


BACKEND_ROOT = Path(
    os.environ.get(
        "RECSYS_BACKEND_ROOT",
        r"C:\Users\Raphael\Downloads\VA4RecSys-main\VA4RecSys-main",
    )
)

if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

app = FastAPI(title="VISTA recommender API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5177", "http://localhost:5177"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class GroupSpec(BaseModel):
    id: str | None = None
    name: str
    color: str | None = None
    gender: str = "any"
    countries: list[str] = []
    ageMin: int | None = None
    ageMax: int | None = None


class InterventionSpec(BaseModel):
    label: str = "Intervention"
    exposure_weight: float = 0.35
    accuracy_weight: float = 0.7
    popularity_weight: float = 0.25
    groups: list[GroupSpec] = []


class RunLoopRequest(BaseModel):
    dataset: str = "babyLFM1k"
    n: int = 1
    model: str = "BPR"
    choice_model: str = "consume_all"
    config: str = "recbole_config_default.yaml"
    artists_to_exclude: list[str] | None = None
    intervention: InterventionSpec | None = None


def read_delimited(path: Path, delimiter: str = "\t") -> list[dict[str, Any]]:
    if not path.exists():
        return []
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle, delimiter=delimiter))


def read_rows(path: Path, columns: list[str], delimiter: str = "\t") -> list[dict[str, Any]]:
    if not path.exists():
        return []
    with path.open(newline="", encoding="utf-8") as handle:
        return [dict(zip(columns, row)) for row in csv.reader(handle, delimiter=delimiter)]


def model_payload(dataset: str, model_id: str = "BPR", label: str = "BPR baseline") -> dict[str, Any]:
    root = BACKEND_ROOT / "experiments" / dataset
    output = root / "output"
    if not output.exists():
        raise HTTPException(status_code=404, detail=f"No output folder found for {dataset}")

    iterations = sorted(
        int(path.stem.split("_")[1])
        for path in output.glob("iteration_*_top_k.tsv")
    )

    return {
        "id": model_id,
        "label": label,
        "createdAt": "backend",
        "demographics": read_rows(root / "input" / "demographics.tsv", ["country", "age", "gender", "user_id"]),
        "tracks": read_rows(root / "input" / "tracks.tsv", ["track_id", "artist", "title", "country", "gender"]),
        "trainingInteractions": read_delimited(root / "input" / "dataset.inter"),
        "runs": [
            {
                "iteration": iteration,
                "topK": read_delimited(output / f"iteration_{iteration}_top_k.tsv"),
                "accepted": read_delimited(output / f"iteration_{iteration}_accepted_songs.tsv"),
                "ndcg": read_delimited(output / f"iteration_{iteration}_ndcg_per_user.tsv"),
            }
            for iteration in iterations
        ],
    }


@app.get("/api/experiments/{dataset}")
def get_experiment(dataset: str) -> dict[str, Any]:
    return {
        "source": "api",
        "dataset": dataset,
        "models": [model_payload(dataset)],
    }


@app.post("/api/run-loop")
def run_loop(request: RunLoopRequest) -> dict[str, Any]:
    try:
        import run_loop as backend_loop

        cwd = Path.cwd()
        os.chdir(BACKEND_ROOT)
        try:
            backend_loop.call_script(
                n=request.n,
                dataset=request.dataset,
                model=request.model,
                choice_model=request.choice_model,
                config=request.config,
                artists_to_exclude=request.artists_to_exclude,
            )
        finally:
            os.chdir(cwd)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    intervention_label = request.intervention.label if request.intervention else request.model
    return {
        "source": "api",
        "dataset": request.dataset,
        "models": [
            model_payload(request.dataset, model_id="baseline", label=f"{request.model} baseline"),
            model_payload(request.dataset, model_id=f"{request.model}-{intervention_label}", label=intervention_label),
        ],
    }
