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
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  Card,
  CardContent,
  Checkbox,
  TextField,
  MenuItem,
  CircularProgress,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { 
  MedicalServices, 
  LightMode, 
  DarkMode, 
  ArrowBack,
  ContentCopy,
  Download,
  GitHub,
  ExpandMore,
  DataObject,
  TableChart,
  CheckCircle,
  Analytics,
  Security,
  HealthAndSafety,
  Code,
  PlayArrow,
  CloudUpload,
} from '@mui/icons-material';
import cvsLogo from '@assets/generated_images/CVS_Health_professional_logo_21ee5ea9.png';
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useTheme } from '@/components/ThemeProvider';
import type { TestCaseResponse } from '@shared/schema';

export default function Results() {
  const { isDarkMode, toggleTheme } = useTheme();
  const [, setLocation] = useLocation();
  const [jsonData, setJsonData] = useState<TestCaseResponse | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning';
  }>({ open: false, message: '', severity: 'success' });
  
  // New state for pytest generation
  const [selectedTestCases, setSelectedTestCases] = useState<Set<string>>(new Set());
  const [pytestCode, setPytestCode] = useState<string>('');
  const [isPytestGenerating, setIsPytestGenerating] = useState(false);
  const [isGitHubUploading, setIsGitHubUploading] = useState(false);
  
  // GitHub deployment config
  const [githubConfig, setGithubConfig] = useState({
    repo: '',
    branch: 'main',
    filePath: 'tests/test_fhir_validation.py',
  });

  // Code popup state
  const [codePopup, setCodePopup] = useState<{
    open: boolean;
    testCase: any;
    code: string;
    loading: boolean;
  }>({
    open: false,
    testCase: null,
    code: '',
    loading: false,
  });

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

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  // Test case selection handlers
  const handleToggleTestCase = (testCaseId: string) => {
    const newSelected = new Set(selectedTestCases);
    if (newSelected.has(testCaseId)) {
      newSelected.delete(testCaseId);
    } else {
      newSelected.add(testCaseId);
    }
    setSelectedTestCases(newSelected);
  };

  const handleSelectAll = () => {
    if (!jsonData) return;
    if (selectedTestCases.size === jsonData.TestCases.length) {
      setSelectedTestCases(new Set());
    } else {
      const allIds = new Set(jsonData.TestCases.map(tc => tc.TestCaseID));
      setSelectedTestCases(allIds);
    }
  };

  // Generate pytest code (calls backend API)
  const handleGeneratePytest = async () => {
    if (selectedTestCases.size === 0) {
      setSnackbar({
        open: true,
        message: 'Please select at least one test case',
        severity: 'warning',
      });
      return;
    }

    setIsPytestGenerating(true);
    
    try {
      const selectedCases = jsonData?.TestCases.filter(tc => selectedTestCases.has(tc.TestCaseID)) || [];
      
      const response = await fetch('/api/generate_pytest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ selectedTestCases: selectedCases }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate pytest code');
      }

      const data = await response.json();
      setPytestCode(data.pytestCode);
      setSnackbar({
        open: true,
        message: `Successfully generated pytest code for ${selectedCases.length} test cases!`,
        severity: 'success',
      });
    } catch (error) {
      console.error('Error generating pytest:', error);
      setSnackbar({
        open: true,
        message: 'Failed to generate pytest code. Please try again.',
        severity: 'error',
      });
    } finally {
      setIsPytestGenerating(false);
    }
  };

  // Copy pytest code
  const handleCopyPytest = async () => {
    try {
      await navigator.clipboard.writeText(pytestCode);
      setSnackbar({
        open: true,
        message: 'Pytest code copied to clipboard!',
        severity: 'success',
      });
    } catch (err) {
      setSnackbar({
        open: true,
        message: 'Failed to copy pytest code',
        severity: 'error',
      });
    }
  };

  // Download pytest code
  const handleDownloadPytest = () => {
    const blob = new Blob([pytestCode], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `test_fhir_validation_${new Date().toISOString().split('T')[0]}.py`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    setSnackbar({
      open: true,
      message: 'Pytest file downloaded successfully!',
      severity: 'success',
    });
  };

  // Upload to GitHub and trigger Actions (calls backend API)
  const handleUploadToGitHub = async () => {
    if (!pytestCode) {
      setSnackbar({
        open: true,
        message: 'Please generate pytest code first',
        severity: 'warning',
      });
      return;
    }

    if (!githubConfig.repo) {
      setSnackbar({
        open: true,
        message: 'Please enter a repository name',
        severity: 'warning',
      });
      return;
    }

    setIsGitHubUploading(true);
    
    try {
      const response = await fetch('/api/push_pytest_to_github', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pytestCode,
          repo: githubConfig.repo,
          branch: githubConfig.branch,
          filePath: githubConfig.filePath,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to upload to GitHub');
      }

      const data = await response.json();
      setSnackbar({
        open: true,
        message: `Successfully uploaded to ${githubConfig.repo} and triggered GitHub Actions!`,
        severity: 'success',
      });
    } catch (error) {
      console.error('Error uploading to GitHub:', error);
      setSnackbar({
        open: true,
        message: 'Failed to upload to GitHub. Please try again.',
        severity: 'error',
      });
    } finally {
      setIsGitHubUploading(false);
    }
  };

  // View pytest code for single test case
  const handleViewCode = async (testCase: any) => {
    setCodePopup({
      open: true,
      testCase,
      code: '',
      loading: true,
    });

    try {
      const response = await fetch('/api/generate_pytest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ selectedTestCases: [testCase] }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate pytest code');
      }

      const data = await response.json();
      setCodePopup({
        open: true,
        testCase,
        code: data.pytestCode,
        loading: false,
      });
    } catch (error) {
      console.error('Error generating pytest:', error);
      setCodePopup({
        open: true,
        testCase,
        code: '# Error generating pytest code. Please try again.',
        loading: false,
      });
    }
  };

  // Copy code from popup
  const handleCopyCodePopup = async () => {
    try {
      await navigator.clipboard.writeText(codePopup.code);
      setSnackbar({
        open: true,
        message: 'Pytest code copied to clipboard!',
        severity: 'success',
      });
    } catch (err) {
      console.error('Failed to copy: ', err);
      setSnackbar({
        open: true,
        message: 'Failed to copy code',
        severity: 'error',
      });
    }
  };

  // Download code from popup
  const handleDownloadCodePopup = () => {
    const filename = `test_${codePopup.testCase?.TestCaseID || 'code'}.py`;
    const blob = new Blob([codePopup.code], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setSnackbar({
      open: true,
      message: `Downloaded ${filename}`,
      severity: 'success',
    });
  };

  const getTestCaseTypeColor = (type: string) => {
    switch (type) {
      case 'FUNCTIONAL':
        return 'primary';
      case 'REGRESSION':
        return 'secondary';
      case 'EDGE':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getSubtypeColor = (subtype: string) => {
    switch (subtype) {
      case 'POSITIVE':
        return 'success';
      case 'NEGATIVE':
        return 'error';
      default:
        return 'default';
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
      <AppBar position="static" elevation={2} sx={{ backgroundColor: 'white', borderBottom: '3px solid', borderBottomColor: 'primary.main' }}>
        <Toolbar sx={{ py: 1 }}>
          <IconButton
            edge="start"
            color="primary"
            onClick={() => setLocation('/')}
            data-testid="button-back"
            sx={{ mr: 2 }}
          >
            <ArrowBack />
          </IconButton>
          <Box
            component="img"
            src={cvsLogo}
            alt="CVS Health Logo"
            sx={{
              height: 35,
              width: 'auto',
              borderRadius: 1,
              mr: 2
            }}
          />
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h5" component="h1" fontWeight="700" color="primary.main">
              CVS Data Quality Suite
            </Typography>
            <Typography variant="body2" color="text.secondary" fontWeight="500">
              Healthcare data validation results
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={1}>
            <Chip
              icon={<CheckCircle />}
              label="Validation Complete"
              color="success"
              size="small"
            />
            <IconButton
              onClick={toggleTheme}
              color="primary"
              data-testid="button-theme-toggle"
            >
              {isDarkMode ? <LightMode /> : <DarkMode />}
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box display="flex" flexDirection="column" gap={4}>
          {/* Action Buttons */}
          <Card elevation={4} sx={{ border: '1px solid', borderColor: 'primary.light' }}>
            <CardContent sx={{ p: 4 }}>
              <Box display="flex" alignItems="center" gap={2} mb={3}>
                <Box
                  sx={{
                    p: 1.5,
                    backgroundColor: 'primary.main',
                    color: 'white',
                    borderRadius: 2,
                  }}
                >
                  <Analytics sx={{ fontSize: 28 }} />
                </Box>
                <Box>
                  <Typography variant="h5" fontWeight="600" color="primary.main">
                    Export & Integration
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Share your healthcare validation results with your team
                  </Typography>
                </Box>
              </Box>
              <Box display="flex" gap={3} flexWrap="wrap">
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<ContentCopy />}
                  onClick={handleCopy}
                  data-testid="button-copy-json"
                  sx={{ px: 3, py: 1.5 }}
                >
                  Copy Test Suite
                </Button>
                <Button
                  variant="outlined"
                  size="large"
                  startIcon={<Download />}
                  onClick={handleDownload}
                  data-testid="button-download-json"
                  sx={{ px: 3, py: 1.5 }}
                >
                  Download Results
                </Button>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={<GitHub />}
                  onClick={handlePushToGitHub}
                  data-testid="button-push-github"
                  sx={{ 
                    px: 3, 
                    py: 1.5,
                    background: 'linear-gradient(45deg, #CC0000 30%, #FF4444 90%)',
                    '&:hover': {
                      background: 'linear-gradient(45deg, #AA0000 30%, #DD2222 90%)',
                    }
                  }}
                >
                  Deploy to GitHub
                </Button>
              </Box>
            </CardContent>
          </Card>

          {/* Statistics Dashboard */}
          {stats && (
            <Card elevation={4} sx={{ border: '1px solid', borderColor: 'primary.light' }}>
              <CardContent sx={{ p: 4 }}>
                <Box display="flex" alignItems="center" gap={2} mb={3}>
                  <Box
                    sx={{
                      p: 1.5,
                      backgroundColor: 'primary.main',
                      color: 'white',
                      borderRadius: 2,
                    }}
                  >
                    <HealthAndSafety sx={{ fontSize: 28 }} />
                  </Box>
                  <Box>
                    <Typography variant="h5" fontWeight="600" color="primary.main">
                      Healthcare Data Validation Statistics
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Comprehensive test coverage analysis
                    </Typography>
                  </Box>
                </Box>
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
              </CardContent>
            </Card>
          )}

          {/* Test Case Selection & Pytest Generation */}
          <Card elevation={4} sx={{ border: '1px solid', borderColor: 'primary.light' }}>
            <CardContent sx={{ p: 4 }}>
              <Box display="flex" alignItems="center" gap={2} mb={3}>
                <Box
                  sx={{
                    p: 1.5,
                    backgroundColor: 'primary.main',
                    color: 'white',
                    borderRadius: 2,
                  }}
                >
                  <Code sx={{ fontSize: 28 }} />
                </Box>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="h5" fontWeight="600" color="primary.main">
                    Automated Pytest Generation
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Select test cases and generate executable Python test code
                  </Typography>
                </Box>
                {selectedTestCases.size > 0 && (
                  <Chip
                    label={`${selectedTestCases.size} selected`}
                    color="primary"
                    size="medium"
                    data-testid="chip-selected-count"
                  />
                )}
              </Box>
              
              <Box display="flex" gap={2} flexWrap="wrap">
                <Button
                  variant="contained"
                  size="large"
                  startIcon={isPytestGenerating ? <CircularProgress size={20} color="inherit" /> : <Code />}
                  onClick={handleGeneratePytest}
                  disabled={selectedTestCases.size === 0 || isPytestGenerating}
                  data-testid="button-generate-pytest"
                  sx={{ 
                    px: 3, 
                    py: 1.5,
                    background: 'linear-gradient(45deg, #CC0000 30%, #FF4444 90%)',
                    '&:hover': {
                      background: 'linear-gradient(45deg, #AA0000 30%, #DD2222 90%)',
                    },
                    '&:disabled': {
                      background: 'grey.400',
                    }
                  }}
                >
                  {isPytestGenerating ? 'Generating...' : 'Generate Pytest Code'}
                </Button>
                
                {selectedTestCases.size === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center' }}>
                    Select test cases from the table below to generate pytest code
                  </Typography>
                )}
              </Box>
            </CardContent>
          </Card>

          {/* Pytest Code Viewer */}
          {pytestCode && (
            <Card elevation={4} sx={{ border: '1px solid', borderColor: 'success.light' }}>
              <CardContent sx={{ p: 4 }}>
                <Box display="flex" alignItems="center" gap={2} mb={3}>
                  <Box
                    sx={{
                      p: 1.5,
                      backgroundColor: 'success.main',
                      color: 'white',
                      borderRadius: 2,
                    }}
                  >
                    <CheckCircle sx={{ fontSize: 28 }} />
                  </Box>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h5" fontWeight="600" color="success.main">
                      Generated Pytest Code
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Ready to deploy and execute your FHIR validation tests
                    </Typography>
                  </Box>
                </Box>
                
                <Paper
                  sx={{
                    maxHeight: 500,
                    overflow: 'auto',
                    p: 3,
                    backgroundColor: isDarkMode ? 'grey.900' : 'grey.50',
                    border: 2,
                    borderColor: 'success.light',
                    fontFamily: 'monospace',
                  }}
                  data-testid="pytest-code-viewer"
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
                      lineHeight: 1.6,
                      color: isDarkMode ? 'success.light' : 'success.dark',
                    }}
                  >
                    {pytestCode}
                  </Typography>
                </Paper>
                
                <Box display="flex" gap={2} mt={3}>
                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<ContentCopy />}
                    onClick={handleCopyPytest}
                    data-testid="button-copy-pytest"
                  >
                    Copy Code
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<Download />}
                    onClick={handleDownloadPytest}
                    data-testid="button-download-pytest"
                  >
                    Download .py File
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* GitHub Deployment */}
          {pytestCode && (
            <Card elevation={4} sx={{ border: '1px solid', borderColor: 'info.light' }}>
              <CardContent sx={{ p: 4 }}>
                <Box display="flex" alignItems="center" gap={2} mb={3}>
                  <Box
                    sx={{
                      p: 1.5,
                      backgroundColor: 'grey.800',
                      color: 'white',
                      borderRadius: 2,
                    }}
                  >
                    <GitHub sx={{ fontSize: 28 }} />
                  </Box>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h5" fontWeight="600" color="text.primary">
                      Deploy to GitHub & Run Tests
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Upload your pytest code and trigger automated GitHub Actions
                    </Typography>
                  </Box>
                </Box>

                <Grid container spacing={3} mb={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      label="Repository Name"
                      placeholder="username/repository"
                      value={githubConfig.repo}
                      onChange={(e) => setGithubConfig({ ...githubConfig, repo: e.target.value })}
                      helperText="Format: username/repo-name or organization/repo-name"
                      data-testid="input-github-repo"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 3 }}>
                    <TextField
                      fullWidth
                      select
                      label="Branch"
                      value={githubConfig.branch}
                      onChange={(e) => setGithubConfig({ ...githubConfig, branch: e.target.value })}
                      data-testid="select-github-branch"
                    >
                      <MenuItem value="main">main</MenuItem>
                      <MenuItem value="master">master</MenuItem>
                      <MenuItem value="develop">develop</MenuItem>
                      <MenuItem value="test">test</MenuItem>
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, md: 3 }}>
                    <TextField
                      fullWidth
                      label="File Path"
                      value={githubConfig.filePath}
                      onChange={(e) => setGithubConfig({ ...githubConfig, filePath: e.target.value })}
                      helperText="Path in repository"
                      data-testid="input-github-filepath"
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 3 }} />

                <Box display="flex" gap={2} alignItems="center">
                  <Button
                    variant="contained"
                    size="large"
                    startIcon={isGitHubUploading ? <CircularProgress size={20} color="inherit" /> : <CloudUpload />}
                    onClick={handleUploadToGitHub}
                    disabled={!githubConfig.repo || isGitHubUploading}
                    data-testid="button-upload-github"
                    sx={{ 
                      px: 4, 
                      py: 1.5,
                      backgroundColor: 'grey.800',
                      '&:hover': {
                        backgroundColor: 'grey.900',
                      },
                    }}
                  >
                    {isGitHubUploading ? 'Uploading...' : 'Upload & Trigger GitHub Actions'}
                  </Button>
                  
                  <Button
                    variant="outlined"
                    size="large"
                    startIcon={<PlayArrow />}
                    disabled
                    sx={{ px: 3, py: 1.5 }}
                  >
                    View Workflow Run
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* Tabbed Results View */}
          <Card elevation={4} sx={{ border: '1px solid', borderColor: 'primary.light' }}>
            <CardContent sx={{ p: 4 }}>
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
              <Tabs value={activeTab} onChange={handleTabChange} aria-label="results tabs">
                <Tab 
                  icon={<DataObject />} 
                  label="JSON View" 
                  data-testid="tab-json"
                  sx={{ minHeight: 48 }}
                />
                <Tab 
                  icon={<TableChart />} 
                  label="Table View" 
                  data-testid="tab-table"
                  sx={{ minHeight: 48 }}
                />
              </Tabs>
            </Box>

            {/* JSON Tab */}
            {activeTab === 0 && (
              <Box>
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
              </Box>
            )}

            {/* Table Tab */}
            {activeTab === 1 && (
              <Box>
                <Typography variant="h6" gutterBottom fontWeight="medium">
                  Test Cases Table View
                </Typography>
                <TableContainer 
                  component={Paper} 
                  sx={{ 
                    maxHeight: 600, 
                    overflow: 'auto',
                    border: 1,
                    borderColor: 'grey.300'
                  }}
                >
                  <Table stickyHeader data-testid="test-cases-table">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText', width: 50 }}>
                          <Checkbox
                            checked={jsonData && selectedTestCases.size === jsonData.TestCases.length && jsonData.TestCases.length > 0}
                            indeterminate={selectedTestCases.size > 0 && jsonData && selectedTestCases.size < jsonData.TestCases.length}
                            onChange={handleSelectAll}
                            sx={{ color: 'white', '&.Mui-checked': { color: 'white' }, '&.MuiCheckbox-indeterminate': { color: 'white' } }}
                            data-testid="checkbox-select-all"
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                          Test Case ID
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                          Type
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                          Subtype
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                          Description
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                          Expected Output
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                          Test Steps
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText' }}>
                          Pass/Fail Criteria
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold', backgroundColor: 'primary.main', color: 'primary.contrastText', textAlign: 'center' }}>
                          Actions
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {jsonData.TestCases.map((testCase, index) => (
                        <TableRow 
                          key={testCase.TestCaseID || index}
                          sx={{ 
                            '&:nth-of-type(odd)': { 
                              backgroundColor: isDarkMode ? 'grey.900' : 'grey.50' 
                            },
                            '&:hover': {
                              backgroundColor: isDarkMode ? 'grey.800' : 'grey.100'
                            },
                            backgroundColor: selectedTestCases.has(testCase.TestCaseID) ? (isDarkMode ? 'action.selected' : 'primary.light') : undefined,
                          }}
                          data-testid={`table-row-${index}`}
                        >
                          <TableCell>
                            <Checkbox
                              checked={selectedTestCases.has(testCase.TestCaseID)}
                              onChange={() => handleToggleTestCase(testCase.TestCaseID)}
                              data-testid={`checkbox-${testCase.TestCaseID}`}
                            />
                          </TableCell>
                          <TableCell>
                            <Typography 
                              variant="body2" 
                              fontFamily="monospace" 
                              sx={{ 
                                backgroundColor: 'action.hover', 
                                p: 1, 
                                borderRadius: 1,
                                fontSize: '0.75rem'
                              }}
                            >
                              {testCase.TestCaseID}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip 
                              label={testCase.TestCaseType || 'FUNCTIONAL'} 
                              color={getTestCaseTypeColor(testCase.TestCaseType || 'FUNCTIONAL') as any}
                              size="small"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell>
                            <Chip 
                              label={testCase.Subtype || 'POSITIVE'} 
                              color={getSubtypeColor(testCase.Subtype || 'POSITIVE') as any}
                              size="small"
                            />
                          </TableCell>
                          <TableCell sx={{ maxWidth: 300 }}>
                            <Typography variant="body2" sx={{ wordWrap: 'break-word' }}>
                              {testCase.TestDescription}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 300 }}>
                            <Typography variant="body2" sx={{ wordWrap: 'break-word' }}>
                              {testCase.ExpectedOutput}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 250 }}>
                            {testCase.TestSteps && Array.isArray(testCase.TestSteps) ? (
                              <Accordion elevation={0} sx={{ backgroundColor: 'transparent' }}>
                                <AccordionSummary
                                  expandIcon={<ExpandMore />}
                                  sx={{ p: 0, minHeight: 'auto' }}
                                >
                                  <Typography variant="body2" color="primary">
                                    {testCase.TestSteps.length} steps
                                  </Typography>
                                </AccordionSummary>
                                <AccordionDetails sx={{ p: 0, pt: 1 }}>
                                  <List dense sx={{ p: 0 }}>
                                    {testCase.TestSteps.map((step, stepIndex) => (
                                      <ListItem key={stepIndex} sx={{ p: 0, pl: 1 }}>
                                        <ListItemText 
                                          primary={
                                            <Typography variant="body2" sx={{ fontSize: '0.75rem' }}>
                                              {stepIndex + 1}. {step}
                                            </Typography>
                                          }
                                        />
                                      </ListItem>
                                    ))}
                                  </List>
                                </AccordionDetails>
                              </Accordion>
                            ) : (
                              <Typography variant="body2" sx={{ wordWrap: 'break-word', fontSize: '0.75rem' }}>
                                {testCase.TestSteps || 'No steps defined'}
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell sx={{ maxWidth: 300 }}>
                            <Typography variant="body2" sx={{ wordWrap: 'break-word' }}>
                              {testCase.PassFailCriteria}
                            </Typography>
                          </TableCell>
                          <TableCell sx={{ textAlign: 'center' }}>
                            <Button
                              variant="outlined"
                              size="small"
                              startIcon={<Code />}
                              onClick={() => handleViewCode(testCase)}
                              data-testid={`button-view-code-${testCase.TestCaseID}`}
                              sx={{
                                borderColor: 'success.main',
                                color: 'success.main',
                                '&:hover': {
                                  borderColor: 'success.dark',
                                  backgroundColor: 'success.light',
                                },
                              }}
                            >
                              View Code
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
            </CardContent>
          </Card>
        </Box>
      </Container>

      {/* Code Popup Dialog */}
      <Dialog
        open={codePopup.open}
        onClose={() => setCodePopup({ ...codePopup, open: false })}
        maxWidth="md"
        fullWidth
        data-testid="dialog-pytest-code"
      >
        <DialogTitle sx={{ backgroundColor: 'success.main', color: 'white', display: 'flex', alignItems: 'center', gap: 2 }}>
          <Code sx={{ fontSize: 28 }} />
          <Box>
            <Typography variant="h6" fontWeight="600">
              Pytest Code
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.9 }}>
              {codePopup.testCase?.TestCaseID || 'Test Case'}
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ p: 3, mt: 2 }}>
          {codePopup.loading ? (
            <Box display="flex" justifyContent="center" alignItems="center" py={6}>
              <CircularProgress size={40} color="success" />
              <Typography variant="body1" ml={2} color="text.secondary">
                Generating pytest code...
              </Typography>
            </Box>
          ) : (
            <>
              <Paper
                sx={{
                  maxHeight: 500,
                  overflow: 'auto',
                  p: 3,
                  backgroundColor: isDarkMode ? 'grey.900' : 'grey.50',
                  border: 2,
                  borderColor: 'success.light',
                  fontFamily: 'monospace',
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
                    lineHeight: 1.6,
                    color: isDarkMode ? 'success.light' : 'success.dark',
                  }}
                  data-testid="popup-pytest-code"
                >
                  {codePopup.code}
                </Typography>
              </Paper>
              
              <Box display="flex" gap={2} mt={3}>
                <Button
                  variant="outlined"
                  startIcon={<ContentCopy />}
                  onClick={handleCopyCodePopup}
                  data-testid="button-copy-code-popup"
                  color="success"
                >
                  Copy Code
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={handleDownloadCodePopup}
                  data-testid="button-download-code-popup"
                  color="success"
                >
                  Download .py File
                </Button>
              </Box>
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setCodePopup({ ...codePopup, open: false })}
            variant="contained"
            color="success"
            data-testid="button-close-popup"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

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