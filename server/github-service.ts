import { Octokit } from '@octokit/rest';
import type { TestCaseResponse } from '@shared/schema';

interface GitHubConfig {
  token?: string;
  owner: string;
  repo: string;
}

export class GitHubService {
  private octokit: Octokit | null = null;
  private config: GitHubConfig;

  constructor() {
    const token = process.env.GITHUB_TOKEN;
    
    if (token) {
      this.octokit = new Octokit({
        auth: token,
      });
    }

    this.config = {
      token: token,
      owner: 'your-username', // Will be overridden by request
      repo: 'fhir-test-cases' // Default repo name
    };
  }

  async pushTestCasesToGitHub(
    testCases: TestCaseResponse,
    options: {
      owner: string;
      repo: string;
      batchNumber: string;
      message?: string;
    }
  ): Promise<{ success: boolean; url?: string; error?: string }> {
    
    if (!this.octokit) {
      return {
        success: false,
        error: 'GitHub token not configured. Please set GITHUB_TOKEN environment variable.'
      };
    }

    try {
      const { owner, repo, batchNumber, message } = options;
      
      // Create filename with timestamp
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `test-cases/batch-${batchNumber}-${timestamp}.json`;
      
      // Prepare file content
      const content = JSON.stringify(testCases, null, 2);
      const contentBase64 = Buffer.from(content).toString('base64');
      
      // Create commit message
      const commitMessage = message || `Add FHIR test cases for batch ${batchNumber}`;
      
      console.log(`📤 Pushing test cases to GitHub: ${owner}/${repo}`);
      console.log(`📁 File: ${filename}`);
      
      // Check if file already exists
      let existingFile;
      try {
        const { data } = await this.octokit.repos.getContent({
          owner,
          repo,
          path: filename,
        });
        existingFile = data;
      } catch (error) {
        // File doesn't exist, which is fine
        existingFile = null;
      }

      // Create or update the file
      const result = await this.octokit.repos.createOrUpdateFileContents({
        owner,
        repo,
        path: filename,
        message: commitMessage,
        content: contentBase64,
        sha: existingFile && !Array.isArray(existingFile) ? existingFile.sha : undefined,
      });

      console.log('✅ Test cases pushed to GitHub successfully');
      
      return {
        success: true,
        url: result.data.content?.html_url || `https://github.com/${owner}/${repo}/blob/main/${filename}`
      };

    } catch (error) {
      console.error('❌ Error pushing to GitHub:', error);
      
      let errorMessage = 'Unknown error occurred';
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      return {
        success: false,
        error: `Failed to push to GitHub: ${errorMessage}`
      };
    }
  }

  async createRepository(options: {
    name: string;
    description?: string;
    private?: boolean;
  }): Promise<{ success: boolean; url?: string; error?: string }> {
    
    if (!this.octokit) {
      return {
        success: false,
        error: 'GitHub token not configured'
      };
    }

    try {
      const result = await this.octokit.repos.createForAuthenticatedUser({
        name: options.name,
        description: options.description || 'FHIR Test Cases Repository',
        private: options.private || false,
        auto_init: true,
        license_template: 'mit'
      });

      return {
        success: true,
        url: result.data.html_url
      };

    } catch (error) {
      console.error('❌ Error creating repository:', error);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  isConfigured(): boolean {
    return !!this.octokit;
  }
}

export const githubService = new GitHubService();