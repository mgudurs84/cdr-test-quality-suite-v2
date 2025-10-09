import vertexai
from vertexai.preview import reasoning_engines
import json
import re

class ExternalFHIRAgentAccess:
    """Access FHIR Testing Agent using Vertex AI SDK from external projects"""
    
    def __init__(self, project_id, location="us-central1"):
        """
        Initialize external access
        
        Args:
            project_id: The PROJECT WHERE THE AGENT IS DEPLOYED (vertex-ai-demo-468112)
            location: Agent location (us-central1)
        """
        self.project_id = project_id
        self.location = location
        # Extract just the resource ID from the full resource name
        self.resource_id = "3620181616871079936"
        
        # Initialize Vertex AI with the deployed agent's project
        vertexai.init(
            project=project_id,
            location=location
        )
    
    def get_agent(self):
        """Get the deployed agent instance using the correct SDK method"""
        try:
            # Use the correct SDK method - ReasoningEngine constructor with ID only
            agent = reasoning_engines.ReasoningEngine(self.resource_id)
            print(f"✅ Connected to deployed agent: {self.resource_id}")
            return agent
        except Exception as e:
            print(f"❌ Failed to connect to agent: {e}")
            return None
    
    def clean_json_response(self, response: str) -> str:
        """Clean markdown formatting from JSON response"""
        if not response:
            return response
        
        # Remove markdown code block formatting
        response = re.sub(r'^```json\s*', '', response, flags=re.MULTILINE)
        response = re.sub(r'^```\s*$', '', response, flags=re.MULTILINE)
        response = response.strip()
        
        # Find JSON content between first { and last }
        start_idx = response.find('{')
        end_idx = response.rfind('}')
        
        if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
            return response[start_idx:end_idx + 1]
        
        return response
    
    async def generate_test_cases(self, csv_mapping, batch_number="001", user_id="external_client"):
        """Generate FHIR test cases using the deployed agent"""
        
        agent = self.get_agent()
        if not agent:
            return None
        
        try:
            # Create session
            session = agent.create_session(user_id=user_id)
            print(f"📋 Session created: {session['id']}")
            
            # Prepare prompt
            prompt = f"""Generate functional, regression, and edge test cases for the mapping CSV file that covers every possible attribute.

Current batch number: {batch_number}

Please find the mapping CSV file below:
{csv_mapping}

Generate comprehensive test cases covering:
- Functional test cases (positive and negative)
- Regression test cases  
- Edge test cases

Output format: JSON with TestCases array and StatisticalSummary object.
TestCaseID format: B_{batch_number}_TC_001_functional_positive
Include TestCaseID, TestDescription, ExpectedOutput, TestSteps, and PassFailCriteria for each test case.

IMPORTANT: Output only pure JSON without any markdown formatting or code blocks."""

            print("🚀 Generating test cases...")
            
            # Call the agent
            response_events = []
            async for event in agent.async_stream_query(
                user_id=user_id,
                session_id=session['id'],
                message=prompt
            ):
                response_events.append(event)
            
            # Extract response
            final_response = None
            for event in response_events:
                if isinstance(event, dict) and 'content' in event:
                    if 'parts' in event['content']:
                        for part in event['content']['parts']:
                            if 'text' in part:
                                final_response = part['text']
            
            if final_response:
                print("✅ Test cases generated successfully!")
                return final_response
            else:
                print("❌ No response received")
                return None
                
        except Exception as e:
            print(f"❌ Error generating test cases: {e}")
            return None
    
    async def chat(self, message: str, context: dict = None, user_id: str = "chat_user"):
        """
        Chat with the FHIR Expert Assistant using the Vertex AI agent
        
        Args:
            message: The user's question or message
            context: Optional context including test cases, CSV content, selected IDs
            user_id: User identifier for the session
            
        Returns:
            The agent's response text
        """
        agent = self.get_agent()
        if not agent:
            return "Unable to connect to FHIR Expert Assistant."
        
        try:
            # Create or reuse session for chat
            session = agent.create_session(user_id=user_id)
            print(f"💬 Chat session created: {session['id']}")
            
            # Build context-aware prompt
            system_context = """You are a FHIR/HL7 Expert Assistant for the CDR Test Quality Suite.

Your expertise includes:
- FHIR (Fast Healthcare Interoperability Resources) resource structures and standards
- HL7 v2 message formats and segments
- Common HL7 to FHIR mapping patterns
- Healthcare data validation and testing best practices
- Test case design and quality assurance

You can help users:
1. Understand FHIR resources and HL7 segments
2. Analyze test cases and provide insights
3. Suggest improvements to test coverage
4. Explain mapping rules and transformations
5. Answer questions about healthcare data standards

When analyzing test cases, focus on:
- Completeness of coverage
- Edge cases and negative scenarios
- Data validation rules
- Potential issues or gaps

Keep responses concise, practical, and focused on actionable insights."""

            # Add context if provided
            context_info = ""
            if context:
                if context.get('testCases') and len(context['testCases']) > 0:
                    total_cases = len(context['testCases'])
                    functional_count = sum(1 for tc in context['testCases'] if tc.get('TestCaseType') == 'FUNCTIONAL')
                    regression_count = sum(1 for tc in context['testCases'] if tc.get('TestCaseType') == 'REGRESSION')
                    edge_count = sum(1 for tc in context['testCases'] if tc.get('TestCaseType') == 'EDGE')
                    positive_count = sum(1 for tc in context['testCases'] if tc.get('Subtype') == 'POSITIVE')
                    negative_count = sum(1 for tc in context['testCases'] if tc.get('Subtype') == 'NEGATIVE')
                    
                    context_info += f"""

Current Test Suite Context:
- Total Test Cases: {total_cases}
- Functional: {functional_count}, Regression: {regression_count}, Edge: {edge_count}
- Positive: {positive_count}, Negative: {negative_count}"""

                    if context.get('selectedIds') and len(context['selectedIds']) > 0:
                        context_info += f"\n- User has selected {len(context['selectedIds'])} test case(s)"
                
                if context.get('csvContent'):
                    lines = context['csvContent'].split('\n')
                    context_info += f"""

CSV Mapping Information:
- Total mapping rows: {len(lines) - 1}
- First few rows:
{chr(10).join(lines[:3])}"""

            # Combine everything into the prompt
            full_prompt = f"""{system_context}
{context_info}

User Question: {message}

Please provide a helpful, concise response."""

            print("🤖 Sending chat message to Vertex AI agent...")
            
            # Call the agent
            response_events = []
            async for event in agent.async_stream_query(
                user_id=user_id,
                session_id=session['id'],
                message=full_prompt
            ):
                response_events.append(event)
            
            # Extract response
            final_response = None
            for event in response_events:
                if isinstance(event, dict) and 'content' in event:
                    if 'parts' in event['content']:
                        for part in event['content']['parts']:
                            if 'text' in part:
                                final_response = part['text']
            
            if final_response:
                print("✅ Chat response received successfully!")
                return final_response
            else:
                print("❌ No chat response received")
                return "I apologize, but I could not generate a response at this time."
                
        except Exception as e:
            print(f"❌ Error in chat: {e}")
            return f"I encountered an error: {str(e)}"
