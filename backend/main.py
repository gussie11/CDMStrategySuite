from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from models import (
    StrategyRequest, StrategyResponse, 
    CrushRequest, CrushResponse,
    EntitySearchRequest, EntitySearchResponse
)
from services import generate_strategy, generate_crush_analysis, search_entities
import os
import json
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="CDM Strategy Suite API")

# Configure CORS
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {"status": "ok"}

@app.post("/api/search_entity", response_model=EntitySearchResponse)
async def search_entity_endpoint(request: EntitySearchRequest):
    try:
        matches = search_entities(request.query)
        return EntitySearchResponse(matches=matches)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/generate/cdm", response_model=StrategyResponse)
async def generate_cdm_endpoint(request: StrategyRequest):
    try:
        raw_result = generate_strategy(
            product=request.product,
            industry=request.industry,
            rubie_pov_list=request.rubie_pov,
            scope_key=request.scope_key,
            show_ai_q=request.show_ai_q,
            show_customer_thinking=request.show_customer_thinking,
            show_sales_question=request.show_sales_question
        )
        
        result_data = json.loads(raw_result)
        return StrategyResponse(
            markdown_content=result_data.get("markdown", ""),
            cleaned_table_data=result_data.get("table", [])
        )
    except Exception as e:
        print(f"CDM Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/generate/crush", response_model=CrushResponse)
async def generate_crush_endpoint(request: CrushRequest):
    try:
        result = generate_crush_analysis(
            product=request.product,
            target_customer=request.target_customer,
            business_area=request.business_area
        )
        
        if "error" in result:
            raise HTTPException(status_code=500, detail=result["error"])
            
        return CrushResponse(
            product=request.product,
            target_customer=request.target_customer,
            markdown_content=result.get("markdown_summary", ""),
            factors=result.get("factors", []),
            adoption_continuum=result.get("adoption_continuum", "")
        )
    except Exception as e:
        print(f"CRUSH Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
