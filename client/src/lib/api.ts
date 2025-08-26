import { apiRequest } from "./queryClient";
import type { TestCaseRequest, TestCaseResponse } from "@shared/schema";

export const generateTestCases = async (data: TestCaseRequest): Promise<TestCaseResponse> => {
  const response = await apiRequest("POST", "/api/generate_test_cases", data);
  return response.json();
};
