from pydantic import BaseModel
from typing import List, Optional

# --- SHARED MODELS ---
class EntityMatch(BaseModel):
    name: str
    type: str  # "Company" or "Industry"
    description: str

class EntitySearchRequest(BaseModel):
    query: str

class EntitySearchResponse(BaseModel):
    matches: List[EntityMatch]

# --- CDM STRATEGY MODELS ---
class StrategyRequest(BaseModel):
    product: str
    industry: str
    rubie_pov: List[str]
    scope_key: str
    show_ai_q: bool
    show_customer_thinking: bool
    show_sales_question: bool

class StrategyResponse(BaseModel):
    markdown_content: str
    cleaned_table_data: Optional[List[List[str]]] = None

# --- CRUSH PREDICTOR MODELS ---
class CrushFactor(BaseModel):
    factor: str
    description: str
    customer_perspective: str
    future_point: str

class CrushRequest(BaseModel):
    product: str
    target_customer: str
    business_area: Optional[str] = "General"

class CrushResponse(BaseModel):
    product: str
    target_customer: str
    markdown_content: str
    factors: Optional[List[CrushFactor]] = None
    adoption_continuum: Optional[str] = None
