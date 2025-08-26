import { apiRequest } from "./queryClient";
import type { TestCaseRequest, TestCaseResponse } from "@shared/schema";

export const generateTestCases = async (data: TestCaseRequest): Promise<TestCaseResponse> => {
  const response = await apiRequest("POST", "/api/generate_test_cases", data);
  return response.json();
};

export const pushToGitHub = async (data: {
  testCases: TestCaseResponse;
  owner: string;
  repo: string;
  batchNumber: string;
  message?: string;
}): Promise<{ success: boolean; url?: string; error?: string }> => {
  const response = await apiRequest("POST", "/api/push_to_github", data);
  return response.json();
};

export const checkHealth = async (): Promise<{
  status: string;
  integrations: { vertexAI: boolean; github: boolean };
}> => {
  const response = await apiRequest("GET", "/api/health");
  return response.json();
};
