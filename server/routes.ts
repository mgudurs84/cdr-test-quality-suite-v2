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
