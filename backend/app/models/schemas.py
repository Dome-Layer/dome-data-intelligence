from enum import Enum
from typing import Literal, Optional

from dome_core.governance import GovernanceEvent
from pydantic import BaseModel

__all__ = ["GovernanceEvent"]

# --- Enums ---


class ColumnType(str, Enum):
    date = "date"
    ordered_category = "ordered_category"
    category = "category"
    metric = "metric"


class ChartType(str, Enum):
    line = "line"
    bar = "bar"
    kpi = "kpi"
    histogram = "histogram"
    donut = "donut"
    summary_table = "summary_table"
    scatter = "scatter"


class HumanInLoop(str, Enum):
    not_required = "not_required"
    recommended = "recommended"
    required = "required"
    completed = "completed"


# --- Column Summary (client → server) ---


class ColumnSummary(BaseModel):
    name: str
    dtype: str
    unique_count: int
    null_count: int
    sample_values: list[str]
    min: Optional[float] = None
    max: Optional[float] = None
    mean: Optional[float] = None


# --- Upload ---


class UploadRequest(BaseModel):
    filename: str
    row_count: int
    column_summary: list[ColumnSummary]


class UploadResponse(BaseModel):
    session_id: str
    filename: str
    row_count: int
    column_count: int
    column_summary: list[ColumnSummary]
    parse_warnings: list[str]


# --- Classification ---


class ColumnClassification(BaseModel):
    column_name: str
    classified_type: ColumnType
    unique_count: int
    can_be_negative: bool
    is_ordinal: bool
    unit: Optional[str] = None
    note: Optional[str] = None
    aggregation_hint: Optional[str] = "sum"  # "sum" for flow metrics, "last" for snapshot metrics


# --- Charts ---


class ChartConfig(BaseModel):
    chart_id: str
    rule_id: str
    chart_type: ChartType
    title: str
    x_column: Optional[str] = None
    y_column: Optional[str] = None
    color_column: Optional[str] = None
    secondary_y_column: Optional[str] = None


# --- Dashboard ---


# The interface languages (DOME_DECISIONS 2026-11-02). Generated prose (classifier notes, Q&A
# answers) follows the interface; JSON keys, enum values, rule ids and column names stay as they are.
OutputLanguage = Literal["en", "it", "nl", "de"]


class DashboardRequest(BaseModel):
    session_id: str
    column_summary: list[ColumnSummary]
    output_language: OutputLanguage = "en"


class DashboardResponse(BaseModel):
    session_id: str
    classifications: list[ColumnClassification]
    charts: list[ChartConfig]
    governance: GovernanceEvent


# --- Q&A ---


class ConversationTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class QARequest(BaseModel):
    session_id: str
    question: str
    conversation_history: list[ConversationTurn]
    # Optional inline context, sent by the frontend so Q&A works without Supabase
    column_summary: Optional[list[ColumnSummary]] = None
    classifications: Optional[list[ColumnClassification]] = None
    data_context: Optional[str] = None  # pre-computed aggregations from raw rows
    output_language: OutputLanguage = "en"


class QAResponse(BaseModel):
    answer: str
    columns_referenced: list[str]
    confidence: float
    human_in_loop: HumanInLoop
    governance: GovernanceEvent


# --- Shared ---


class ErrorResponse(BaseModel):
    detail: str
    code: str
