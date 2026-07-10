from __future__ import annotations

import csv
import os
import sys
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Backend configuration
# ---------------------------------------------------------------------------

DEFAULT_BACKEND_ROOT = (
    r"C:\Users\Raphael\Downloads\VA4RecSys-main\VA4RecSys-main"
)

BACKEND_ROOT = Path(
    os.environ.get("RECSYS_BACKEND_ROOT", DEFAULT_BACKEND_ROOT)
).resolve()

if not BACKEND_ROOT.exists():
    raise RuntimeError(
        f"VA4RecSys backend directory does not exist: {BACKEND_ROOT}"
    )

if not (BACKEND_ROOT / "run_loop.py").exists():
    raise RuntimeError(
        f"No run_loop.py found in backend directory: {BACKEND_ROOT}"
    )

if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))


# ---------------------------------------------------------------------------
# FastAPI application
# ---------------------------------------------------------------------------

app = FastAPI(
    title="VISTA recommender API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5177",
        "http://localhost:5177",
        # Add the deployed frontend URL here:
        # "https://your-github-name.github.io",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request models
# ---------------------------------------------------------------------------

class GroupSpec(BaseModel):
    id: str | None = None
    name: str
    color: str | None = None
    gender: str = "any"
    countries: list[str] = Field(default_factory=list)
    ageMin: int | None = None
    ageMax: int | None = None


class InterventionSpec(BaseModel):
    label: str = "Intervention"
    exposure_weight: float = Field(default=0.35, ge=0.0, le=1.0)
    accuracy_weight: float = Field(default=0.70, ge=0.0, le=1.0)
    popularity_weight: float = Field(default=0.25, ge=0.0, le=1.0)
    groups: list[GroupSpec] = Field(default_factory=list)


class RunLoopRequest(BaseModel):
    dataset: str = "babyLFM1k"
    n: int = Field(default=1, ge=1, le=30)
    model: str = "BPR"
    choice_model: str = "consume_all"
    config: str = "recbole_config_default.yaml"
    artists_to_exclude: list[str] | None = None
    intervention: InterventionSpec | None = None


# ---------------------------------------------------------------------------
# Path and execution helpers
# ---------------------------------------------------------------------------

def get_dataset_root(dataset: str) -> Path:
    """
    Resolve and validate an experiment dataset directory.

    The validation prevents paths such as "../../other-directory" from being
    used as dataset identifiers.
    """
    cleaned_name = dataset.replace("_", "").replace("-", "")

    if not cleaned_name.isalnum():
        raise HTTPException(
            status_code=400,
            detail=f"Invalid dataset name: {dataset}",
        )

    experiments_root = (BACKEND_ROOT / "experiments").resolve()
    dataset_root = (experiments_root / dataset).resolve()

    if dataset_root.parent != experiments_root:
        raise HTTPException(
            status_code=400,
            detail="Dataset path must be located inside the experiments directory.",
        )

    if not dataset_root.exists():
        raise HTTPException(
            status_code=404,
            detail=f"Dataset '{dataset}' does not exist.",
        )

    return dataset_root


@contextmanager
def backend_working_directory() -> Iterator[None]:
    """
    Temporarily execute code from the VA4RecSys repository root.
    """
    previous_directory = Path.cwd()

    try:
        os.chdir(BACKEND_ROOT)
        yield
    finally:
        os.chdir(previous_directory)


# ---------------------------------------------------------------------------
# File readers
# ---------------------------------------------------------------------------

def read_delimited(
    path: Path,
    delimiter: str = "\t",
) -> list[dict[str, Any]]:
    """
    Read a delimited file that contains a header row.
    """
    if not path.exists():
        return []

    with path.open(
        mode="r",
        newline="",
        encoding="utf-8",
    ) as handle:
        return list(csv.DictReader(handle, delimiter=delimiter))


def read_rows(
    path: Path,
    columns: list[str],
    delimiter: str = "\t",
) -> list[dict[str, Any]]:
    """
    Read a delimited file without relying on a header row.
    """
    if not path.exists():
        return []

    with path.open(
        mode="r",
        newline="",
        encoding="utf-8",
    ) as handle:
        reader = csv.reader(handle, delimiter=delimiter)

        return [
            dict(zip(columns, row))
            for row in reader
            if row
        ]


# ---------------------------------------------------------------------------
# Result serialization
# ---------------------------------------------------------------------------

def find_iterations(output_directory: Path) -> list[int]:
    iterations: set[int] = set()

    for path in output_directory.glob("iteration_*_top_k.tsv"):
        parts = path.stem.split("_")

        if len(parts) < 3:
            continue

        try:
            iterations.add(int(parts[1]))
        except ValueError:
            continue

    return sorted(iterations)


def model_payload(
    dataset: str,
    model_id: str = "BPR",
    label: str = "BPR",
) -> dict[str, Any]:
    dataset_root = get_dataset_root(dataset)
    input_directory = dataset_root / "input"
    output_directory = dataset_root / "output"

    if not output_directory.exists():
        raise HTTPException(
            status_code=404,
            detail=f"No output directory found for dataset '{dataset}'.",
        )

    iterations = find_iterations(output_directory)

    return {
        "id": model_id,
        "label": label,
        "createdAt": "backend",
        "demographics": read_rows(
            input_directory / "demographics.tsv",
            ["country", "age", "gender", "user_id"],
        ),
        "tracks": read_rows(
            input_directory / "tracks.tsv",
            ["track_id", "artist", "title", "country", "gender"],
        ),
        "trainingInteractions": read_delimited(
            input_directory / "dataset.inter"
        ),
        "runs": [
            {
                "iteration": iteration,
                "topK": read_delimited(
                    output_directory
                    / f"iteration_{iteration}_top_k.tsv"
                ),
                "accepted": read_delimited(
                    output_directory
                    / f"iteration_{iteration}_accepted_songs.tsv"
                ),
                "ndcg": read_delimited(
                    output_directory
                    / f"iteration_{iteration}_ndcg_per_user.tsv"
                ),
            }
            for iteration in iterations
        ],
    }


# ---------------------------------------------------------------------------
# API endpoints
# ---------------------------------------------------------------------------

@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "backendRoot": str(BACKEND_ROOT),
        "backendExists": BACKEND_ROOT.exists(),
        "runLoopExists": (BACKEND_ROOT / "run_loop.py").exists(),
        "experimentsExists": (BACKEND_ROOT / "experiments").exists(),
    }


@app.get("/api/datasets")
def get_datasets() -> dict[str, list[str]]:
    experiments_root = BACKEND_ROOT / "experiments"

    if not experiments_root.exists():
        return {"datasets": []}

    datasets = sorted(
        path.name
        for path in experiments_root.iterdir()
        if path.is_dir()
    )

    return {"datasets": datasets}


@app.get("/api/experiments/{dataset}")
def get_experiment(dataset: str) -> dict[str, Any]:
    get_dataset_root(dataset)

    return {
        "source": "api",
        "dataset": dataset,
        "models": [
            model_payload(
                dataset=dataset,
                model_id="BPR",
                label="BPR",
            )
        ],
    }


@app.post("/api/run-loop")
def run_loop(request: RunLoopRequest) -> dict[str, Any]:
    get_dataset_root(request.dataset)

    try:
        import run_loop as backend_loop

        with backend_working_directory():
            backend_loop.call_script(
                n=request.n,
                dataset=request.dataset,
                model=request.model,
                choice_model=request.choice_model,
                config=request.config,
                artists_to_exclude=request.artists_to_exclude,
            )

    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=404,
            detail=f"Required backend file was not found: {exc}",
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"VA4RecSys execution failed: {exc}",
        ) from exc

    model_label = (
        request.intervention.label
        if request.intervention
        else request.model
    )

    return {
        "source": "api",
        "dataset": request.dataset,
        "models": [
            model_payload(
                dataset=request.dataset,
                model_id=request.model,
                label=model_label,
            )
        ],
    }


# ---------------------------------------------------------------------------
# Local execution
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "api:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
    )