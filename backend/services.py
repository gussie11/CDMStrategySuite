import google.generativeai as genai
from google.api_core import exceptions
import time
import os
import json
from dotenv import load_dotenv
from cache_utils import init_cache, get_cached_response, cache_response, generate_cache_key

# Initialize cache on startup
init_cache()

load_dotenv()

# --- API SETUP ---
api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

MODEL_NAME = 'gemini-2.0-flash'

# --- SHARED DEFINITIONS SETUP ---
DEFINITIONS_PATH = os.path.join(os.path.dirname(__file__), "..", "frontend", "src", "definitions.json")

def load_definitions():
    try:
        with open(DEFINITIONS_PATH, 'r') as f:
            return json.load(f)
    except Exception as e:
        print(f"Warning: Could not load definitions.json: {e}")
        return {}

DEFS = load_definitions()

# --- DYNAMIC FRAMEWORK DEFINITIONS ---

def get_rubie_definitions():
    lenses = DEFS.get("rubie", {}).get("lenses", [])
    lines = ["**RUBIE Adoption Lenses (Apply one or more of these perspectives to the output):**"]
    for i, lens in enumerate(lenses, 1):
        lines.append(f"{i}. {lens['id']} ({lens['label'].split('(')[-1].replace(')', '') if '(' in lens['label'] else lens['label']}): {lens['description']}")
    return "\n".join(lines)

def get_crush_definitions():
    crush = DEFS.get("crush", {})
    factors = crush.get("factors", [])
    lines = [crush.get("definition_summary", "")]
    lines.append("\nIn CRUSH, adoption is not binary (installed vs. not installed).")
    lines.append("It is a multidimensional condition determined by five factors:")
    for i, f in enumerate(factors, 1):
        lines.append(f"{i}. {f['label']} — {f['description']}")
    lines.append("\nAn AI should interpret adoption as:")
    lines.append(crush.get("ai_interpretation", ""))
    return "\n".join(lines)

def get_cdm_stage_definitions():
    stages = DEFS.get("cdm", {}).get("stages", [])
    transitions = DEFS.get("cdm", {}).get("transition_definitions", {})
    lines = ["STRICT STAGE DEFINITIONS:"]
    
    # Map stages to definitions
    for i, stage in enumerate(stages, 1):
        lines.append(f"{i}. {stage['label']}: {stage['definition']}")
        
    # Add transition context where relevant
    lines.append("\nTRANSITION CONTEXT:")
    for key, val in transitions.items():
        lines.append(f"- {key}: {val}")
        
    return "\n".join(lines)

# --- PROMPT MAPPINGS ---
PROMPT_KEYS = {
    "full": "full",
    "First Order (0-3)": "phase_1",
    "Order to Use (3-4)": "phase_2",
    "Use & Assess (4 & 6)": "phase_3",
    "Renew / Expand (7-9)": "phase_4",
    "Aware-Source (0-1)": "detail_0_1",
    "Source-Select (1-2)": "detail_1_2",
    "Select-Order (2-3)": "detail_2_3",
    "Order-Use (3-4)": "detail_3_4",
    "Order-Assess (4-6)": "detail_4_6",
    "Assess-Renew (6-7)": "detail_6_7",
    "Assess-Add (6-8)": "detail_6_8",
    "Assess-Expand (6-9)": "detail_6_9"
}

# Reverse mapping for internal use
PROMPT_DESC_MAP = {
    "full": "Map the entire lifecycle from Stage 0 to Stage 9, including all transition stages (0->1, 1->2, 2->3, 3->Prepare for use, 4->6). Provide a high-level strategic overview.",
    "phase_1": "START AT STAGE 0. END AT STAGE 3. Focus on the Buying Cycle: Stages 0, 0->1, 1, 1->2, 2, 2->3, and 3.",
    "phase_2": "START AT STAGE 3. END AT STAGE 4. Focus on the Transition: Stages 3 (Ordered), 3->Prepare for Use, and 4 (Usage).",
    "phase_3": "START AT STAGE 4. END AT STAGE 6. Focus on Value Confirmation: Stages 4 (Usage), 4->6 (Value Stage), and 6 (Assessment). SKIP STAGE 5.",
    "phase_4": "START AT STAGE 7. END AT STAGE 9. Focus on Commercial Growth: Stages 7 (Renew), 8 (Add), and 9 (Expand).",
    "detail_0_1": "START AT STAGE 0. END AT STAGE 0->1. High-Density EXHAUSTIVE detail on Stages 0 and 0->1 only.",
    "detail_1_2": "START AT STAGE 1. END AT STAGE 2. High-Density EXHAUSTIVE detail on Stages 1 and 2 only. Do not generate Stage 0.",
    "detail_2_3": "START AT STAGE 2. END AT STAGE 3. High-Density EXHAUSTIVE detail on Stages 2 and 3 only. Do not generate Stage 0 or 1.",
    "detail_3_4": "START AT STAGE 3. END AT STAGE 4. High-Density EXHAUSTIVE detail on Stages 3 (Ordered) and 4 (Usage). Do not generate Stage 0, 1, or 2.",
    "detail_4_6": "START AT STAGE 4. END AT STAGE 6. High-Density EXHAUSTIVE detail on Stages 4 (Usage) and 6 (Assessment). SKIP STAGE 5.",
    "detail_6_7": "START AT STAGE 6. END AT STAGE 7. High-Density EXHAUSTIVE detail on Stages 6 and 7. Do not generate earlier stages.",
    "detail_6_8": "START AT STAGE 6. END AT STAGE 8. High-Density EXHAUSTIVE detail on Stages 6 and 8. Do not generate earlier stages.",
    "detail_6_9": "START AT STAGE 6. END AT STAGE 9. High-Density EXHAUSTIVE detail on Stages 6 and 9. Do not generate earlier stages."
}

# Note: Granularity instructions are now loaded from DEFS

CDM_MASTER_PROMPT = """
You are an expert in the "Customer Decision Map" (CDM) framework.
Your task is to map specific "Decision Obligations" for a customer buying cycle.

{granularity_instruction}

{cdm_stage_definitions}

{rubie_context}

INPUTS:
- Product/Service: {product}
- Targeted Customer: {industry}

CRITICAL INSTRUCTION:
- SCOPE: {scope_instruction}
- **RUBIE LENSES:** You MUST generate multiple rows for EQUALLY FOR EACH of the 5 RUBIE Lenses (RIPPLE, USER, BENEFACTOR, IMPLEMENTOR, ECONOMIC BUYER).
- Do NOT start at Stage 0 unless the Scope explicitly asks for it.
- **CONCISENESS:** KEEP ALL FIELDS EXTREMELY BRIEF (short phrases). This is REQUIRED to enable the high volume of rows needed for Street View.

OUTPUT REQUIREMENTS:
Return a JSON object containing a key "strategy_map" which is a list of objects. Each object represents a single obligation for a specific lens and MUST have the following keys:
1. "stage": Use ONLY the Main Stage Labels (e.g., "Stage 0 - Aware", "Stage 1 - Sourced").
2. "lens": One of the 5 RUBIE Lenses (e.g., "USER", "ECONOMIC BUYER").
3. "decision_obligation": Brief phrase(s) reflecting that specific lens.
4. "responsible_role": The role responsible for this obligation.
5. "confidence": One of "High", "Med", "Low".

Return ONLY valid JSON.
"""

# --- CRUSH PROMPTS ---
CRUSH_MASTER_PROMPT = """
You are an expert strategic advisor and product requirements analyst specializing in the CRUSH framework.
Your task is to predict the future adoption success of a product for a specific customer.

{crush_definitions}

INPUTS:
- Product/Service: {product}
- Target Customer/Industry: {target_customer}
- Business Area: {business_area}

OUTPUT REQUIREMENTS:
Return a JSON object with the following structure:
{{
  "markdown_summary": "A high-level introductory summary (2-3 sentences). DO NOT include the factor details here.",
  "factors": [
    {{
      "factor": "Change",
      "description": "Brief context of the change sought.",
      "customer_perspective": "Estimated customer view.",
      "future_point": "Specific adoption requirement or failure risk."
    }},
    {{
      "factor": "Results",
      "description": "Measurable outcomes sought.",
      "customer_perspective": "Impact on the customer.",
      "future_point": "Objective success metric or adoption blocker."
    }},
    {{
      "factor": "Usage",
      "description": "Operational interaction needed.",
      "customer_perspective": "User experience expectations.",
      "future_point": "Critical usage pattern for success."
    }},
    {{
      "factor": "Support",
      "description": "Organizational/technical enablement required.",
      "customer_perspective": "Resource and training needs.",
      "future_point": "Critical support dependency."
    }},
    {{
      "factor": "Harmonization",
      "description": "Alignment with organizational constraints.",
      "customer_perspective": "Ripple effects and risks.",
      "future_point": "Integration or cultural alignment requirement."
    }}
  ],
  "adoption_continuum": "Brief summary of Confidence vs. Risk."
}}

IMPORTANT: 
- DO NOT repeat factor details in markdown_summary.
- Ensure all 5 factors are in the 'factors' list.
- Return ONLY valid JSON.
"""

# --- CORE FUNCTIONS ---

def generate_strategy(product, industry, rubie_pov_list, scope_key, show_ai_q, show_customer_thinking=False, show_sales_question=False):
    if not api_key or api_key == "your_api_key_here":
        raise ValueError("GEMINI_API_KEY is missing or invalid in server environment.")

    gran_defs = DEFS.get("cdm", {}).get("granularity_instructions", {})
    if scope_key == "full":
        granularity = gran_defs.get("OVERVIEW", "")
    elif scope_key.startswith("phase_"):
        granularity = gran_defs.get("KEY_EVENTS", "")
    else:
        granularity = gran_defs.get("STREET_VIEW", "")

    ai_question_json_req = '7. "ai_question": Likely question for AI.' if show_ai_q else ""

    scope_instruction = PROMPT_DESC_MAP.get(scope_key, "Map the lifecycle.")

    final_prompt = CDM_MASTER_PROMPT.format(
        granularity_instruction=granularity,
        rubie_context=get_rubie_definitions(),
        cdm_stage_definitions=get_cdm_stage_definitions(),
        product=product, 
        industry=industry, 
        scope_instruction=scope_instruction,
    
    # --- CACHE CHECK ---
    cache_key = generate_cache_key(final_prompt)
    cached_data = get_cached_response(cache_key)
    if cached_data:
        return cached_data
    
    model = genai.GenerativeModel(MODEL_NAME)
    delay = 2 
    max_retries = 3
    
    for attempt in range(1, max_retries + 1):
        try:
            response = model.generate_content(
                final_prompt, 
                generation_config={"response_mime_type": "application/json", "max_output_tokens": 8192}
            )
            data = json.loads(response.text)
            strategy_map = data.get("strategy_map", [])
            
            # Format as rows for compatibility
            headers = ["CDM Stage/Step", "Lens", "Decision Obligation", "Responsible Role"]
            key_map = [("stage", "CDM Stage/Step"), ("lens", "Lens"), ("decision_obligation", "Decision Obligation"), ("responsible_role", "Responsible Role")]
            
            if show_customer_thinking:
                headers.append("Customer Thinking")
                key_map.append(("customer_thinking", "Customer Thinking"))
            if show_sales_question:
                headers.append("Sales Question")
                key_map.append(("sales_question", "Sales Question"))
            if show_ai_q:
                headers.append("Likely AI Question")
                key_map.append(("ai_question", "Likely AI Question"))
            
            headers.append("Confidence")
            key_map.append(("confidence", "Confidence"))
            
            rows = [headers]
            for item in strategy_map:
                row = []
                for key, _ in key_map:
                    row.append(str(item.get(key, "")))
                rows.append(row)
            
            # Synthesize Markdown Table
            md_lines = ["| " + " | ".join(headers) + " |", "|" + "---|"*len(headers)]
            for row in rows[1:]:
                md_lines.append("| " + " | ".join(row) + " |")
            markdown_table = "\n".join(md_lines)
            
            result = json.dumps({
                "markdown": markdown_table,
                "table": rows
            })
            
            cache_response(cache_key, result)
            return result
            
        except exceptions.ResourceExhausted:
            time.sleep(delay)
            delay *= 2 
        except Exception as e:
            raise RuntimeError(f"Gemini API Error: {str(e)}")
            
    raise RuntimeError("Failed to generate strategy.")

def generate_crush_analysis(product, target_customer, business_area):
    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing.")

    final_prompt = CRUSH_MASTER_PROMPT.format(
        crush_definitions=get_crush_definitions(),
        product=product,
        target_customer=target_customer,
        business_area=business_area
    )
    
    # --- CACHE CHECK ---
    cache_key = generate_cache_key(final_prompt)
    cached_data = get_cached_response(cache_key)
    if cached_data:
        return json.loads(cached_data)

    model = genai.GenerativeModel(MODEL_NAME)
    delay = 5 
    max_retries = 3
    for attempt in range(1, max_retries + 1):
        try:
            response = model.generate_content(
                final_prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            result = json.loads(response.text)
            cache_response(cache_key, response.text)
            return result
        except exceptions.ResourceExhausted:
            time.sleep(delay)
            delay += 5
        except Exception as e:
            return {"error": str(e)}
    return {"error": "Maximum retries exceeded."}

def search_entities(query: str):
    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing.")

    model = genai.GenerativeModel('gemini-2.0-flash')
    prompt = f"""
    You are a business classification assistant.
    The user has entered the query: "{query}".
    Identify if this is a specific Company or a broader Industry.
    Return a JSON object with a key "matches" containing a list of objects:
    - "name": Official Name.
    - "type": "Company" or "Industry".
    - "description": 1-sentence description.
    Provide up to 5 matches. Return ONLY valid JSON.
    """
    try:
        response = model.generate_content(prompt, generation_config={"response_mime_type": "application/json"})
        return json.loads(response.text).get("matches", [])
    except Exception as e:
        return []
