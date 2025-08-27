from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import asyncio
import json
import logging
import re

# Import your agent access class from invoke_sdk.py
from invoke_sdk import ExternalFHIRAgentAccess

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

class TestCaseRequest(BaseModel):
    csv_mapping: str
    batch_number: str = "001"
    user_id: str = "external_client"

def robust_test_case_extraction(json_string):
    """Advanced test case extraction that handles various malformed JSON patterns"""
    
    test_cases = []
    
    # Method 1: Look for complete TestCaseID blocks using more flexible regex
    # This pattern looks for complete test case objects from TestCaseID to the end of Subtype
    pattern = r'"TestCaseID"\s*:\s*"[^"]+",.*?(?="TestCaseID"|"StatisticalSummary"|\Z)'
    
    matches = re.finditer(pattern, json_string, re.DOTALL)
    
    for match in matches:
        block = match.group(0)
        
        # Try to reconstruct a complete JSON object
        if not block.strip().startswith('{'):
            block = '{' + block
        if not block.strip().endswith('}'):
            # Find the last complete attribute and add closing brace
            last_quote_pos = block.rfind('"')
            if last_quote_pos > 0:
                # Look for the value after the last quote
                after_quote = block[last_quote_pos + 1:]
                if ':' in after_quote:
                    value_part = after_quote.split(':', 1)[1].strip()
                    if value_part.startswith('"'):
                        # String value - find closing quote
                        end_quote = value_part.find('"', 1)
                        if end_quote > 0:
                            block = block[:last_quote_pos + 1 + after_quote.find(':') + 1] + value_part[:end_quote + 1] + '\n  }'
                        else:
                            block += '"}'
                    else:
                        # Non-string value - take until comma or newline
                        value_end = re.search(r'[,\n]', value_part)
                        if value_end:
                            block = block[:last_quote_pos + 1 + after_quote.find(':') + 1] + value_part[:value_end.start()] + '\n  }'
                        else:
                            block += '\n  }'
                else:
                    block += '}'
            else:
                block += '}'
        
        try:
            # Clean up common JSON issues
            cleaned_block = re.sub(r',(\s*[}\]])', r'\1', block)  # Remove trailing commas
            cleaned_block = re.sub(r'(\w+):', r'"\1":', cleaned_block)  # Quote unquoted keys
            cleaned_block = re.sub(r':\s*([^",\[\{\]\}][^",\]\}]*?)(?=\s*[,\]\}])', r': "\1"', cleaned_block)  # Quote unquoted values
            
            test_case = json.loads(cleaned_block)
            
            # Validate it looks like a test case
            if isinstance(test_case, dict) and 'TestCaseID' in test_case:
                test_cases.append(test_case)
                
        except json.JSONDecodeError as e:
            logger.debug(f"Failed to parse block: {e}")
            continue
    
    # Method 2: If Method 1 didn't work well, try line-by-line parsing
    if len(test_cases) < 5:  # If we didn't get many test cases, try alternative method
        logger.info("Trying alternative line-by-line parsing method...")
        
        lines = json_string.split('\n')
        current_test_case = {}
        
        for line in lines:
            line = line.strip()
            if not line or line in ['{', '}', '[', ']', ',']:
                continue
                
            # Look for key-value pairs
            if ':' in line and '"' in line:
                try:
                    # Extract key and value
                    key_match = re.search(r'"([^"]+)"\s*:', line)
                    if key_match:
                        key = key_match.group(1)
                        
                        # Extract value part after the colon
                        colon_pos = line.find(':', key_match.end()) 
                        if colon_pos == -1:
                            colon_pos = line.find(':')
                        
                        value_part = line[colon_pos + 1:].strip().rstrip(',')
                        
                        # Parse different value types
                        if value_part.startswith('"') and value_part.endswith('"'):
                            # String value
                            current_test_case[key] = value_part[1:-1]
                        elif value_part.startswith('['):
                            # Array value - try to parse
                            try:
                                array_val = json.loads(value_part)
                                current_test_case[key] = array_val
                            except:
                                # If parsing fails, treat as string
                                current_test_case[key] = value_part.strip('"')
                        else:
                            # Other value
                            current_test_case[key] = value_part.strip('"')
                        
                        # If we completed a test case, save it
                        if key == 'Subtype' and len(current_test_case) >= 5:
                            # Ensure required fields exist
                            if all(field in current_test_case for field in ['TestCaseID', 'TestDescription', 'ExpectedOutput']):
                                test_cases.append(current_test_case.copy())
                            current_test_case = {}
                            
                except Exception as e:
                    logger.debug(f"Failed to parse line '{line}': {e}")
                    continue
    
    logger.info(f"Extracted {len(test_cases)} test cases using robust extraction")
    return test_cases

@app.post("/generate_test_cases")
async def generate_test_cases(request: TestCaseRequest):
    logger.info(f"Received request for batch {request.batch_number}")
    
    client = ExternalFHIRAgentAccess(
        project_id="vertex-ai-demo-468112",
        location="us-central1"
    )
    
    try:
        # Call the async method and wait for result
        logger.info("Calling Vertex AI agent...")
        raw_result = await client.generate_test_cases(
            csv_mapping=request.csv_mapping,
            batch_number=request.batch_number,
            user_id=request.user_id
        )
        
        if not raw_result:
            logger.error("No result from Vertex AI agent")
            raise HTTPException(status_code=500, detail="Failed to generate test cases")
        
        logger.info(f"Raw result length: {len(raw_result)} characters")
        
        # Save raw result for debugging
        with open("debug_raw_full.txt", "w", encoding='utf-8') as f:
            f.write(raw_result)
        
        # Clean and parse the JSON response
        cleaned_response = client.clean_json_response(raw_result)
        logger.info(f"Cleaned response length: {len(cleaned_response)} characters")
        
        # Save cleaned result for debugging  
        with open("debug_cleaned_full.txt", "w", encoding='utf-8') as f:
            f.write(cleaned_response)
        
        try:
            # Try direct JSON parsing first
            parsed_result = json.loads(cleaned_response)
            
            if "TestCases" in parsed_result and isinstance(parsed_result["TestCases"], list):
                logger.info(f"Direct parsing successful: {len(parsed_result['TestCases'])} test cases")
                return parsed_result
            
        except json.JSONDecodeError as e:
            logger.warning(f"Direct JSON parsing failed at line {e.lineno}, column {e.colno}: {e.msg}")
            
            # Use robust extraction method
            logger.info("Using robust test case extraction...")
            test_cases = robust_test_case_extraction(cleaned_response)
            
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
                with open("debug_final_success.json", "w", encoding='utf-8') as f:
                    json.dump(result, f, indent=2)
                
                logger.info(f"Successfully extracted {len(test_cases)} test cases")
                return result
            else:
                logger.error("Could not extract any test cases from response")
                raise HTTPException(status_code=500, detail="Failed to extract test cases from malformed JSON")
        
    except Exception as e:
        logger.error(f"Error in generate_test_cases: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Health check endpoints
@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Improved FastAPI FHIR Test Case Generator"}

@app.get("/")
async def root():
    return {"message": "Improved FastAPI FHIR Test Case Generator", "endpoints": ["/generate_test_cases", "/health"]}