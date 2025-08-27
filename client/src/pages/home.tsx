import {
  Container,
  Typography,
  Box,
  AppBar,
  Toolbar,
  IconButton,
  Paper,
  Backdrop,
  CircularProgress,
  Snackbar,
  Alert,
  Card,
  CardContent,
  Grid,
  Chip,
} from '@mui/material';
import { MedicalServices, LightMode, DarkMode, HealthAndSafety, Analytics, Security } from '@mui/icons-material';
import cvsLogo from '@assets/generated_images/CVS_Health_professional_logo_21ee5ea9.png';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { FileUpload } from '@/components/FileUpload';
import { GenerationForm } from '@/components/GenerationForm';
import { useTheme } from '@/components/ThemeProvider';
import { generateTestCases } from '@/lib/api';

export default function Home() {
  const { isDarkMode, toggleTheme } = useTheme();
  const [, setLocation] = useLocation();
  const [csvContent, setCsvContent] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'warning';
  }>({ open: false, message: '', severity: 'success' });

  const mutation = useMutation({
    mutationFn: generateTestCases,
    onSuccess: (data) => {
      // Store results in sessionStorage and navigate to results page
      sessionStorage.setItem('fhir-test-results', JSON.stringify(data));
      setLocation('/results');
      setSnackbar({
        open: true,
        message: 'Test cases generated successfully!',
        severity: 'success',
      });
    },
    onError: (error) => {
      console.error('Error generating test cases:', error);
      setSnackbar({
        open: true,
        message: 'Failed to generate test cases. Please try again.',
        severity: 'error',
      });
    },
  });

  const handleGenerateTestCases = ({ batchNumber, userId }: { batchNumber: string; userId: string }) => {
    mutation.mutate({
      csv_mapping: csvContent,
      batch_number: batchNumber,
      user_id: userId,
    });
  };

  return (
    <>
      <AppBar position="static" elevation={2} sx={{ backgroundColor: 'white', borderBottom: '3px solid', borderBottomColor: 'primary.main' }}>
        <Toolbar sx={{ py: 1 }}>
          <Box display="flex" alignItems="center" gap={3} flexGrow={1}>
            <Box
              component="img"
              src={cvsLogo}
              alt="CVS Health Logo"
              sx={{
                height: 40,
                width: 'auto',
                borderRadius: 1,
              }}
            />
            <Box>
              <Typography variant="h5" component="h1" fontWeight="700" color="primary.main">
                CVS Data Quality Suite
              </Typography>
              <Typography variant="body2" color="text.secondary" fontWeight="500">
                Building a world of health around every data point
              </Typography>
            </Box>
          </Box>
          <Box display="flex" alignItems="center" gap={1}>
            <Chip
              icon={<Security />}
              label="Enterprise Ready"
              size="small"
              color="primary"
              variant="outlined"
            />
            <IconButton
              onClick={toggleTheme}
              color="primary"
              data-testid="button-theme-toggle"
              sx={{ ml: 1 }}
            >
              {isDarkMode ? <LightMode /> : <DarkMode />}
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box textAlign="center" mb={6}>
          <Typography 
            variant="h2" 
            component="h1" 
            gutterBottom 
            fontWeight="700"
            sx={{ 
              background: 'linear-gradient(45deg, #CC0000 30%, #FF4444 90%)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              mb: 3
            }}
          >
            Ensuring Healthcare Data Excellence
          </Typography>
          <Typography variant="h5" color="text.secondary" maxWidth="lg" mx="auto" sx={{ mb: 4, lineHeight: 1.6 }}>
            Transform your FHIR mapping specifications into comprehensive test suites with our 
            AI-powered validation platform. Connecting quality, reliability, and innovation.
          </Typography>
          
          <Grid container spacing={3} maxWidth="md" mx="auto">
            <Grid size={{ xs: 12, md: 4 }}>
              <Card elevation={1} sx={{ p: 2, textAlign: 'center', height: '100%' }}>
                <HealthAndSafety color="primary" sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h6" fontWeight="600" gutterBottom>
                  Healthcare First
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  FHIR-compliant validation for reliable healthcare data
                </Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Card elevation={1} sx={{ p: 2, textAlign: 'center', height: '100%' }}>
                <Analytics color="primary" sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h6" fontWeight="600" gutterBottom>
                  AI-Powered
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Intelligent test case generation with comprehensive coverage
                </Typography>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Card elevation={1} sx={{ p: 2, textAlign: 'center', height: '100%' }}>
                <Security color="primary" sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h6" fontWeight="600" gutterBottom>
                  Enterprise Ready
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Scalable solution for healthcare organizations
                </Typography>
              </Card>
            </Grid>
          </Grid>
        </Box>

        <Box display="flex" flexDirection="column" gap={4} maxWidth="lg" mx="auto">
          <FileUpload
            onFileContent={setCsvContent}
            selectedFile={selectedFile}
            setSelectedFile={setSelectedFile}
          />

          {csvContent && (
            <GenerationForm
              onSubmit={handleGenerateTestCases}
              loading={mutation.isPending}
              csvContent={csvContent}
            />
          )}

        </Box>
      </Container>

      <Backdrop open={mutation.isPending} sx={{ zIndex: 1300, backgroundColor: 'rgba(204, 0, 0, 0.1)' }}>
        <Paper 
          elevation={8}
          sx={{ 
            p: 6, 
            textAlign: 'center', 
            borderRadius: 3,
            border: '2px solid',
            borderColor: 'primary.main',
            maxWidth: 400
          }}
        >
          <CircularProgress 
            size={80} 
            sx={{ 
              mb: 3,
              color: 'primary.main'
            }} 
          />
          <Typography variant="h5" gutterBottom fontWeight="600" color="primary.main">
            Processing Your Healthcare Data
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
            Our AI is generating comprehensive FHIR test cases...
          </Typography>
          <Typography variant="body2" color="text.secondary">
            This may take 30-60 seconds for complete coverage
          </Typography>
        </Paper>
      </Backdrop>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
