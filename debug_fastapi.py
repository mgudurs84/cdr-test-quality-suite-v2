from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import asyncio
import json
import logging
import re

# Import your agent access class
from invoke_sdk import ExternalFHIRAgentAccess

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

class TestCaseRequest(BaseModel):
    csv_mapping: str
    batch_number: str = "001"
    user_id: str = "external_client"

def extract_test_cases_from_partial_json(json_string):
    """Extract complete test cases even from malformed JSON"""
    test_cases = []
    
    # Find all complete test case objects using regex
    pattern = r'{\s*"TestCaseID":\s*"[^"]+",\s*(?:"TestDescription":[^}]+?\s*"Subtype":\s*"[^"]+"\s*})'
    matches = re.finditer(pattern, json_string, re.DOTALL)
    
    for match in matches:
        try:
            test_case_str = match.group(0)
            # Clean up the test case string
            test_case_str = re.sub(r',(\s*})', r'\1', test_case_str)  # Remove trailing commas
            test_case = json.loads(test_case_str)
            test_cases.append(test_case)
        except json.JSONDecodeError:
            continue
    
    # Alternative method: manual parsing by looking for complete objects
    if not test_cases:
        lines = json_string.split('\n')
        current_object = []
        brace_count = 0
        in_test_case = False
        
        for line in lines:
            if '"TestCaseID"' in line:
                in_test_case = True
                current_object = [line]
                brace_count = line.count('{') - line.count('}')
            elif in_test_case:
                current_object.append(line)
                brace_count += line.count('{') - line.count('}')
                
                if brace_count == 0:  # Complete object
                    try:
                        obj_str = '\n'.join(current_object)
                        obj_str = re.sub(r',(\s*})', r'\1', obj_str)  # Remove trailing comma
                        test_case = json.loads(obj_str)
                        test_cases.append(test_case)
                    except json.JSONDecodeError:
                        pass
                    
                    in_test_case = False
                    current_object = []
    
    return test_cases

@app.post("/generate_test_cases")
async def generate_test_cases(request: TestCaseRequest):
    logger.info(f"🔬 Debug: Received request for batch {request.batch_number}")
    
    client = ExternalFHIRAgentAccess(
        project_id="vertex-ai-demo-468112",
        location="us-central1"
    )
    
    try:
        logger.info("🚀 Calling Vertex AI agent...")
        raw_result = await client.generate_test_cases(
            csv_mapping=request.csv_mapping,
            batch_number=request.batch_number,
            user_id=request.user_id
        )
        
        if not raw_result:
            logger.error("❌ No result from Vertex AI agent")
            raise HTTPException(status_code=500, detail="No response from agent")
        
        logger.info(f"✅ Raw result length: {len(raw_result)} characters")
        
        # Clean response
        cleaned_response = client.clean_json_response(raw_result)
        logger.info(f"🧹 Cleaned response length: {len(cleaned_response)} characters")
        
        # Save debug files
        with open("debug_raw_response.json", "w") as f:
            f.write(raw_result)
        with open("debug_cleaned_response.json", "w") as f:
            f.write(cleaned_response)
        
        # Try direct parsing
        try:
            result = json.loads(cleaned_response)
            logger.info(f"✅ Direct JSON parse successful: {len(result.get('TestCases', []))} test cases")
            return result
            
        except json.JSONDecodeError as e:
            logger.warning(f"⚠️ Direct JSON parse failed: {e}")
            
            # Extract test cases manually
            test_cases = extract_test_cases_from_partial_json(cleaned_response)
            logger.info(f"🔧 Extracted {len(test_cases)} test cases manually")
            
            if test_cases:
                # Generate statistics
                type_breakdown = {}
                subtype_breakdown = {}
                
                for tc in test_cases:
                    tc_type = tc.get("TestCaseType", "FUNCTIONAL")
                    subtype = tc.get("Subtype", "POSITIVE")
                    type_breakdown[tc_type] = type_breakdown.get(tc_type, 0) + 1
                    subtype_breakdown[subtype] = subtype_breakdown.get(subtype, 0) + 1
                
                result = {
                    "TestCases": test_cases,
                    "StatisticalSummary": {
                        "MappingRows": len(test_cases) // 3,
                        "UniqueAttributes": len(test_cases) // 3,
                        "TestCaseTypeBreakdown": type_breakdown,
                        "SubtypeBreakdown": subtype_breakdown,
                        "TotalTestCases": len(test_cases)
                    }
                }
                
                # Save successful result
                with open("debug_final_result.json", "w") as f:
                    json.dump(result, f, indent=2)
                
                logger.info(f"✅ Successfully created result with {len(test_cases)} test cases")
                return result
            else:
                logger.error("❌ Could not extract any test cases")
                raise HTTPException(status_code=500, detail="Could not parse any test cases from response")
        
    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Debug FastAPI FHIR Test Case Generator"}

@app.get("/debug")
async def debug_info():
    """Debug endpoint to check service status"""
    return {
        "service": "Debug FastAPI FHIR Test Case Generator",
        "status": "running",
        "endpoints": ["/generate_test_cases", "/health", "/debug"]
    }