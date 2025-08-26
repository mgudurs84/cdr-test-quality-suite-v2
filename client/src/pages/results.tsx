import {
  Container,
  Typography,
  Box,
  AppBar,
  Toolbar,
  IconButton,
  Paper,
  Button,
  Grid,
  Snackbar,
  Alert,
} from '@mui/material';
import { 
  MedicalServices, 
  LightMode, 
  DarkMode, 
  ArrowBack,
  ContentCopy,
  Download,
  GitHub
} from '@mui/icons-material';
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useTheme } from '@/components/ThemeProvider';
import type { TestCaseResponse } from '@shared/schema';

export default function Results() {
  const { isDarkMode, toggleTheme } = useTheme();
  const [, setLocation] = useLocation();
  const [jsonData, setJsonData] = useState<TestCaseResponse | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning';
  }>({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    // Get JSON data from sessionStorage
    const storedData = sessionStorage.getItem('fhir-test-results');
    if (storedData) {
      try {
        const data = JSON.parse(storedData);
        setJsonData(data);
      } catch (error) {
        console.error('Error parsing stored JSON data:', error);
        setLocation('/'); // Redirect back if data is corrupted
      }
    } else {
      setLocation('/'); // Redirect back if no data
    }
  }, [setLocation]);

  const handleCopy = async () => {
    if (!jsonData) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(jsonData, null, 2));
      setSnackbar({
        open: true,
        message: 'JSON copied to clipboard!',
        severity: 'success',
      });
    } catch (err) {
      console.error('Failed to copy: ', err);
      setSnackbar({
        open: true,
        message: 'Failed to copy JSON',
        severity: 'error',
      });
    }
  };

  const handleDownload = () => {
    if (!jsonData) return;
    const dataStr = JSON.stringify(jsonData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fhir-test-cases-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    setSnackbar({
      open: true,
      message: 'JSON file downloaded successfully!',
      severity: 'success',
    });
  };

  const handlePushToGitHub = () => {
    if (!jsonData) return;
    
    // For now, show a simple prompt for GitHub details
    const owner = prompt('Enter your GitHub username:');
    const repo = prompt('Enter repository name (will be created if it doesn\'t exist):', 'fhir-test-cases');
    
    if (!owner || !repo) {
      setSnackbar({
        open: true,
        message: 'GitHub push cancelled - username and repository name are required',
        severity: 'warning',
      });
      return;
    }

    // Extract batch number from the first test case ID
    const batchNumber = jsonData.TestCases[0]?.TestCaseID?.split('_')[1] || '001';
    
    // Call the GitHub API
    pushToGitHubAPI({
      testCases: jsonData,
      owner,
      repo,
      batchNumber,
      message: `Add FHIR test cases batch ${batchNumber} - ${new Date().toLocaleDateString()}`
    });
  };

  const pushToGitHubAPI = async (data: {
    testCases: any;
    owner: string;
    repo: string;
    batchNumber: string;
    message: string;
  }) => {
    try {
      const response = await fetch('/api/push_to_github', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        setSnackbar({
          open: true,
          message: `Successfully pushed to GitHub! Repository: ${data.owner}/${data.repo}`,
          severity: 'success',
        });
      } else {
        setSnackbar({
          open: true,
          message: `Failed to push to GitHub: ${result.error}`,
          severity: 'error',
        });
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: 'Error connecting to GitHub API. Please check your configuration.',
        severity: 'error',
      });
    }
  };

  if (!jsonData) {
    return (
      <Container>
        <Typography variant="h6" textAlign="center" mt={4}>
          Loading results...
        </Typography>
      </Container>
    );
  }

  const stats = jsonData.StatisticalSummary;

  return (
    <>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <IconButton
            edge="start"
            color="inherit"
            onClick={() => setLocation('/')}
            sx={{ mr: 2 }}
            data-testid="button-back"
          >
            <ArrowBack />
          </IconButton>
          
          <Box display="flex" alignItems="center" gap={2} flexGrow={1}>
            <Paper
              sx={{
                p: 1,
                backgroundColor: 'primary.main',
                color: 'white',
                borderRadius: 2,
              }}
            >
              <MedicalServices />
            </Paper>
            <Box>
              <Typography variant="h6" component="h1" fontWeight="bold">
                FHIR Test Results
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Generated Test Cases & Analysis
              </Typography>
            </Box>
          </Box>
          
          <IconButton
            onClick={toggleTheme}
            color="inherit"
            data-testid="button-theme-toggle"
          >
            {isDarkMode ? <LightMode /> : <DarkMode />}
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box display="flex" flexDirection="column" gap={4}>
          {/* Action Buttons */}
          <Paper sx={{ p: 3 }}>
            <Box display="flex" gap={2} flexWrap="wrap">
              <Button
                variant="outlined"
                startIcon={<ContentCopy />}
                onClick={handleCopy}
                data-testid="button-copy-json"
              >
                Copy JSON
              </Button>
              <Button
                variant="outlined"
                startIcon={<Download />}
                onClick={handleDownload}
                data-testid="button-download-json"
              >
                Download JSON
              </Button>
              <Button
                variant="contained"
                startIcon={<GitHub />}
                onClick={handlePushToGitHub}
                data-testid="button-push-github"
              >
                Push to GitHub
              </Button>
            </Box>
          </Paper>

          {/* Statistics Dashboard */}
          {stats && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom fontWeight="medium">
                Test Case Statistics
              </Typography>
              <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Paper sx={{ p: 2, textAlign: 'center', backgroundColor: 'primary.light', color: 'primary.contrastText' }}>
                    <Typography variant="h3" component="div" fontWeight="bold">
                      {stats.TotalTestCases}
                    </Typography>
                    <Typography variant="body1">
                      Total Test Cases
                    </Typography>
                  </Paper>
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="subtitle1" gutterBottom fontWeight="medium">
                      By Type
                    </Typography>
                    {Object.entries(stats.TestCaseTypeBreakdown).map(([type, count]) => (
                      <Box key={type} display="flex" justifyContent="space-between" mb={1}>
                        <Typography variant="body2" color="text.secondary">
                          {type}
                        </Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {count}
                        </Typography>
                      </Box>
                    ))}
                  </Paper>
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="subtitle1" gutterBottom fontWeight="medium">
                      By Subtype
                    </Typography>
                    {Object.entries(stats.SubtypeBreakdown).map(([subtype, count]) => (
                      <Box key={subtype} display="flex" justifyContent="space-between" mb={1}>
                        <Typography variant="body2" color="text.secondary">
                          {subtype}
                        </Typography>
                        <Typography variant="body2" fontWeight="medium">
                          {count}
                        </Typography>
                      </Box>
                    ))}
                  </Paper>
                </Grid>
              </Grid>
            </Paper>
          )}

          {/* JSON Viewer */}
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom fontWeight="medium">
              Generated Test Cases (JSON)
            </Typography>
            <Paper
              sx={{
                maxHeight: 600,
                overflow: 'auto',
                p: 2,
                backgroundColor: isDarkMode ? 'grey.900' : 'grey.50',
                border: 1,
                borderColor: 'grey.300',
              }}
            >
              <Typography
                component="pre"
                variant="body2"
                sx={{
                  fontFamily: 'monospace',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  m: 0,
                  fontSize: '0.875rem',
                  lineHeight: 1.5,
                }}
                data-testid="json-content"
              >
                {JSON.stringify(jsonData, null, 2)}
              </Typography>
            </Paper>
          </Paper>
        </Box>
      </Container>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}