from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Price = Literal["vhigh", "high", "med", "low"]
ClassLabel = Literal["unacc", "acc", "good", "vgood"]


class SplitParams(BaseModel):
    test_size: float = Field(0.2, ge=0.1, le=0.4)
    random_state: int = Field(42, ge=0, le=2**31 - 1)


class TrainParams(SplitParams):
    model_config = ConfigDict(extra="forbid")
    hidden_layers: list[int] = Field(default=[16], min_length=1, max_length=3)
    activation: Literal["relu", "tanh", "logistic", "identity"] = "relu"
    solver: Literal["adam", "sgd", "lbfgs"] = "adam"
    learning_rate: float = Field(0.001, gt=0, le=1)
    max_iter: int = Field(1000, ge=10, le=5000)
    alpha: float = Field(0.0001, ge=0, le=10)


class CarFeatures(BaseModel):
    model_config = ConfigDict(extra="forbid")
    buying: Price
    maint: Price
    doors: Literal["2", "3", "4", "5more"]
    persons: Literal["2", "4", "more"]
    lug_boot: Literal["small", "med", "big"]
    safety: Literal["low", "med", "high"]


class PredictionOut(CarFeatures):
    model_config = ConfigDict(extra="ignore")
    id: int
    result: ClassLabel
    confidence: float
    model_id: int
    created_at: str


class PredictOut(PredictionOut):
    probabilities: dict[str, float]


class HistoryOut(BaseModel):
    total: int
    page: int
    page_size: int
    items: list[PredictionOut]


class HealthOut(BaseModel):
    status: str
    database: str
    model_trained: bool
    admin_token_required: bool


class DatasetInfo(BaseModel):
    name: str
    source: Literal["default", "upload"]
    instances: int
    n_features: int
    target: str
    classes: list[str]
    attributes: list[dict]
    class_distribution: dict[str, int]


class DatasetPreview(BaseModel):
    total: int
    page: int
    page_size: int
    columns: list[str]
    rows: list[dict[str, str]]


class PreprocessingOut(BaseModel):
    instances: int
    missing_values: dict[str, int]
    total_missing: int
    duplicate_rows: int
    raw_features: int
    encoded_features: int
    feature_names: list[str]
    encoded_sample: list[dict]
    test_size: float
    random_state: int
    train_count: int
    test_count: int
    train_distribution: dict[str, int]
    test_distribution: dict[str, int]


class ModelStatus(BaseModel):
    trained: bool
    training: bool
    model_id: int | None = None
    trained_at: str | None = None
    dataset_name: str | None = None
    dataset_changed: bool = False
    params: dict | None = None
    training_time: float | None = None
    n_iter: int | None = None
    converged: bool | None = None
    train_count: int | None = None
    test_count: int | None = None
    encoded_features: int | None = None


class EvaluationOut(ModelStatus):
    accuracy: float
    precision_macro: float
    recall_macro: float
    f1_macro: float
    cohen_kappa: float
    prediction_time: float
    labels: list[str]
    confusion_matrix: list[list[int]]
    classification_report: list[dict]
    loss_curve: list[float]
    analysis: list[str]
