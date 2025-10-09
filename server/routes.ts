import type { Express } from "express";
import { createServer, type Server } from "http";
import { testCaseRequestSchema } from "@shared/schema";
import { vertexAIService } from "./vertexai-service";
import { githubService } from "./github-service";
import cors from "cors";

export async function registerRoutes(app: Express): Promise<Server> {
  // Enable CORS for the frontend
  app.use(cors({
    origin: true,
    credentials: true,
  }));

  // FHIR Test Case Generation endpoint
  app.post("/api/generate_test_cases", async (req, res) => {
    try {
      const validatedData = testCaseRequestSchema.parse(req.body);
      
      console.log(`🔬 Processing test case generation request for batch: ${validatedData.batch_number}`);
      console.log(`👤 User ID: ${validatedData.user_id}`);
      console.log(`📄 CSV content length: ${validatedData.csv_mapping.length} chars`);
      
      // Call the actual Vertex AI service
      const response = await vertexAIService.generateTestCases({
        csv_mapping: validatedData.csv_mapping,
        batch_number: validatedData.batch_number,
        user_id: validatedData.user_id
      });

      console.log(`✅ Test case generation completed for batch: ${validatedData.batch_number}`);
      console.log(`📊 Generated ${response.TestCases?.length || 0} test cases`);

      res.json(response);
    } catch (error) {
      console.error("❌ Error generating test cases:", error);
      
      // Return more detailed error information
      const errorDetails = error instanceof Error ? {
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      } : { message: "Unknown error occurred" };

      res.status(500).json({ 
        error: "Failed to generate test cases",
        details: errorDetails.message,
        timestamp: new Date().toISOString()
      });
    }
  });

  // Chat endpoint for FHIR Expert Assistant
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, context } = req.body;
      
      if (!message || typeof message !== 'string') {
        return res.status(400).json({
          success: false,
          message: "Message is required",
          error: "Invalid request"
        });
      }

      console.log(`💬 Chat request: "${message.substring(0, 50)}..."`);
      
      const response = await vertexAIService.chat({
        message,
        context: context || {}
      });

      // Return the response from the service, respecting its success flag
      if (response.success === false) {
        // Use the statusCode from the service if provided, otherwise default to 500
        const statusCode = (response as any).statusCode || 500;
        return res.status(statusCode).json(response);
      }

      res.json(response);
    } catch (error) {
      console.error("❌ Error in chat:", error);
      res.status(500).json({
        success: false,
        message: "I encountered an error. Please try again.",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString()
      });
    }
  });

  // Pytest Code Generation endpoint
  app.post("/api/generate_pytest", async (req, res) => {
    try {
      const { selectedTestCases } = req.body;
      
      if (!selectedTestCases || selectedTestCases.length === 0) {
        return res.status(400).json({
          error: "No test cases selected"
        });
      }

      console.log(`🐍 Generating pytest code for ${selectedTestCases.length} test cases`);
      
      // TODO: When Agent 2 is ready, call the Vertex AI ADK agent for pytest generation
      // For now, return a mock response
      const mockPytestCode = `import pytest
from fhir_validator import FHIRValidator
from datetime import datetime

class TestFHIRValidation:
    """
    FHIR Test Cases - Generated from CDR Test Quality Suite
    Generated: ${new Date().toISOString()}
    Total Test Cases: ${selectedTestCases.length}
    """
    
    @pytest.fixture
    def validator(self):
        return FHIRValidator()
${selectedTestCases.map((tc: any) => `
    def test_${tc.TestCaseID.toLowerCase().replace(/-/g, '_')}(self, validator):
        """${tc.TestDescription}"""
        result = validator.validate_test_case(
            test_id="${tc.TestCaseID}",
            test_type="${tc.TestCaseType}",
            subtype="${tc.Subtype}"
        )
        assert result.is_valid, f"Test ${tc.TestCaseID} failed: {result.error_message}"
`).join('\n')}

if __name__ == "__main__":
    pytest.main([__file__, "-v"])
`;

      res.json({
        success: true,
        pytestCode: mockPytestCode,
        testCaseCount: selectedTestCases.length,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error("❌ Error generating pytest code:", error);
      res.status(500).json({
        error: "Failed to generate pytest code",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Pytest GitHub Upload endpoint
  app.post("/api/push_pytest_to_github", async (req, res) => {
    try {
      const { pytestCode, repo, branch, filePath } = req.body;
      
      if (!pytestCode || !repo || !branch || !filePath) {
        return res.status(400).json({
          error: "Missing required fields: pytestCode, repo, branch, filePath"
        });
      }

      console.log(`📤 Uploading pytest code to GitHub: ${repo}/${branch}/${filePath}`);
      
      // TODO: When ready, integrate with GitHub API to upload pytest code
      // and trigger GitHub Actions workflow
      
      // Mock response for now
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
      
      res.json({
        success: true,
        repo,
        branch,
        filePath,
        commitUrl: `https://github.com/${repo}/commit/abc123def456`,
        actionsUrl: `https://github.com/${repo}/actions/runs/12345678`,
        message: "Pytest code uploaded successfully and GitHub Actions triggered",
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error("❌ Error uploading pytest to GitHub:", error);
      res.status(500).json({
        error: "Failed to upload pytest code to GitHub",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // GitHub integration endpoint
  app.post("/api/push_to_github", async (req, res) => {
    try {
      const { testCases, owner, repo, batchNumber, message } = req.body;
      
      if (!testCases || !owner || !repo || !batchNumber) {
        return res.status(400).json({
          error: "Missing required fields: testCases, owner, repo, batchNumber"
        });
      }

      if (!githubService.isConfigured()) {
        return res.status(400).json({
          error: "GitHub integration not configured. Please set GITHUB_TOKEN environment variable."
        });
      }

      console.log(`📤 Pushing test cases to GitHub: ${owner}/${repo}`);
      
      const result = await githubService.pushTestCasesToGitHub(testCases, {
        owner,
        repo,
        batchNumber,
        message
      });

      if (result.success) {
        res.json({
          success: true,
          url: result.url,
          message: "Test cases pushed to GitHub successfully"
        });
      } else {
        res.status(500).json({
          success: false,
          error: result.error
        });
      }

    } catch (error) {
      console.error("❌ Error in GitHub push endpoint:", error);
      res.status(500).json({
        error: "Failed to push to GitHub",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "healthy", 
      timestamp: new Date().toISOString(),
      service: "FHIR Test Case Generator",
      version: "1.0.0",
      integrations: {
        vertexAI: true,
        github: githubService.isConfigured()
      }
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}
