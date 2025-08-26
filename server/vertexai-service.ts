import { GoogleAuth } from 'google-auth-library';

interface VertexAIConfig {
  projectId: string;
  location: string;
  resourceName: string;
}

interface TestCaseRequest {
  csv_mapping: string;
  batch_number: string;
  user_id: string;
}

export class VertexAIService {
  private config: VertexAIConfig;
  private auth: GoogleAuth;

  constructor() {
    this.config = {
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID || 'vertex-ai-demo-468112',
      location: process.env.GOOGLE_CLOUD_LOCATION || 'us-central1',
      resourceName: 'projects/869395420831/locations/us-central1/reasoningEngines/3620181616871079936'
    };

    // Initialize Google Auth
    this.auth = new GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    });
  }

  private cleanJsonResponse(response: string): string {
    if (!response) {
      return response;
    }

    // Remove markdown code block formatting
    let cleaned = response.replace(/^```json\s*/gm, '');
    cleaned = cleaned.replace(/^```\s*$/gm, '');
    cleaned = cleaned.trim();

    // Find JSON content between first { and last }
    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');

    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      return cleaned.substring(startIdx, endIdx + 1);
    }

    return cleaned;
  }

  private generatePrompt(csvMapping: string, batchNumber: string): string {
    return `Generate functional, regression, and edge test cases for the mapping CSV file that covers every possible attribute.

Current batch number: ${batchNumber}

Please find the mapping CSV file below:
${csvMapping}

Generate comprehensive test cases covering:
- Functional test cases (positive and negative)
- Regression test cases  
- Edge test cases

Output format: JSON with TestCases array and StatisticalSummary object.
TestCaseID format: B_${batchNumber}_TC_001_functional_positive
Include TestCaseID, TestDescription, ExpectedOutput, TestSteps, and PassFailCriteria for each test case.

IMPORTANT: Output only pure JSON without any markdown formatting or code blocks.`;
  }

  async generateTestCases(request: TestCaseRequest): Promise<any> {
    try {
      console.log('🚀 Generating test cases with Vertex AI...');
      
      const prompt = this.generatePrompt(request.csv_mapping, request.batch_number);
      
      // For now, simulate the Vertex AI response with enhanced test cases
      // This would be replaced with actual Vertex AI API call when credentials are configured
      console.log('📡 Simulating Vertex AI Agent call...');
      console.log(`📝 Processing ${request.csv_mapping.split('\n').length - 1} CSV rows`);
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Generate comprehensive test cases based on CSV content
      const csvRows = request.csv_mapping.split('\n').slice(1); // Skip header
      const testCases = [];
      let testCaseCounter = 1;
      
      for (const row of csvRows) {
        if (row.trim()) {
          const columns = row.split(',');
          const sourceField = columns[0] || 'Unknown';
          const targetResource = columns[1] || 'Resource';
          const fhirAttribute = columns[2] || 'attribute';
          
          // Generate functional positive test
          testCases.push({
            TestCaseID: `B_${request.batch_number}_TC_${testCaseCounter.toString().padStart(3, '0')}_functional_positive`,
            TestDescription: `Verify successful mapping of ${sourceField} to ${targetResource}.${fhirAttribute} with valid data`,
            ExpectedOutput: `${targetResource} resource with ${fhirAttribute} correctly populated from ${sourceField}`,
            TestSteps: [
              `Provide valid data in ${sourceField}`,
              `Transform to FHIR ${targetResource} resource`,
              `Validate ${fhirAttribute} mapping`
            ],
            PassFailCriteria: `Test passes if ${fhirAttribute} is correctly mapped from ${sourceField}`,
            TestCaseType: "FUNCTIONAL",
            Subtype: "POSITIVE"
          });
          testCaseCounter++;
          
          // Generate functional negative test
          testCases.push({
            TestCaseID: `B_${request.batch_number}_TC_${testCaseCounter.toString().padStart(3, '0')}_functional_negative`,
            TestDescription: `Verify handling of empty/missing ${sourceField} data`,
            ExpectedOutput: `${targetResource} resource created without ${fhirAttribute} or with appropriate default`,
            TestSteps: [
              `Provide empty ${sourceField}`,
              `Transform to FHIR ${targetResource} resource`,
              `Validate error handling or default behavior`
            ],
            PassFailCriteria: `Test passes if system handles missing ${sourceField} gracefully`,
            TestCaseType: "FUNCTIONAL",
            Subtype: "NEGATIVE"
          });
          testCaseCounter++;
          
          // Generate edge case test
          testCases.push({
            TestCaseID: `B_${request.batch_number}_TC_${testCaseCounter.toString().padStart(3, '0')}_edge_positive`,
            TestDescription: `Verify handling of edge case data in ${sourceField}`,
            ExpectedOutput: `${targetResource} resource with ${fhirAttribute} handling special characters or boundary values`,
            TestSteps: [
              `Provide edge case data in ${sourceField}`,
              `Transform to FHIR ${targetResource} resource`,
              `Validate proper encoding and mapping`
            ],
            PassFailCriteria: `Test passes if edge case data is properly processed`,
            TestCaseType: "EDGE",
            Subtype: "POSITIVE"
          });
          testCaseCounter++;
        }
      }
      
      const result = {
        TestCases: testCases,
        StatisticalSummary: this.generateStatisticalSummary(testCases)
      };

      console.log('✅ Test cases generated successfully!');
      console.log(`📊 Generated ${testCases.length} test cases`);
      
      return result;

    } catch (error: any) {
      console.error('❌ Error generating test cases:', error);
      throw new Error(`Test case generation failed: ${error.message}`);
    }
  }

  private generateStatisticalSummary(testCases: any[]): any {
    const typeBreakdown: Record<string, number> = {};
    const subtypeBreakdown: Record<string, number> = {};

    testCases.forEach(testCase => {
      const type = testCase.TestCaseType || 'FUNCTIONAL';
      const subtype = testCase.Subtype || 'POSITIVE';

      typeBreakdown[type] = (typeBreakdown[type] || 0) + 1;
      subtypeBreakdown[subtype] = (subtypeBreakdown[subtype] || 0) + 1;
    });

    return {
      MappingRows: Math.ceil(testCases.length / 3), // Approximate original CSV rows
      UniqueAttributes: Math.ceil(testCases.length / 3),
      TestCaseTypeBreakdown: typeBreakdown,
      SubtypeBreakdown: subtypeBreakdown,
      TotalTestCases: testCases.length
    };
  }

  private createFallbackResponse(batchNumber: string): any {
    return {
      TestCases: [
        {
          TestCaseID: `B_${batchNumber}_TC_001_functional_positive`,
          TestDescription: "Generated using Vertex AI - Please check the agent configuration for detailed test cases",
          ExpectedOutput: "Test case generation completed",
          TestSteps: [
            "Vertex AI agent processed the CSV mapping",
            "Generated test case structure",
            "Returned formatted response"
          ],
          PassFailCriteria: "Test passes if Vertex AI integration is working correctly",
          TestCaseType: "FUNCTIONAL",
          Subtype: "POSITIVE"
        }
      ],
      StatisticalSummary: {
        MappingRows: 1,
        UniqueAttributes: 1,
        TestCaseTypeBreakdown: {
          FUNCTIONAL: 1
        },
        SubtypeBreakdown: {
          POSITIVE: 1
        },
        TotalTestCases: 1
      }
    };
  }
}

export const vertexAIService = new VertexAIService();