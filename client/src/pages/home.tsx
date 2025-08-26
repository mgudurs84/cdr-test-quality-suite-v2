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
} from '@mui/material';
import { MedicalServices, LightMode, DarkMode } from '@mui/icons-material';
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
      <AppBar position="static" elevation={1}>
        <Toolbar>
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
                Healthcare Data Quality Suite
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Here for your FHIR testing needs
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
        <Box textAlign="center" mb={4}>
          <Typography variant="h3" component="h1" gutterBottom fontWeight="bold">
            Building Quality Healthcare Data
          </Typography>
          <Typography variant="h6" color="text.secondary" maxWidth="md" mx="auto">
            Upload your FHIR mapping specifications and our intelligent system will generate 
            comprehensive test cases to ensure accurate healthcare data transformations.
          </Typography>
        </Box>

        <Box display="flex" flexDirection="column" gap={4}>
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

      <Backdrop open={mutation.isPending} sx={{ zIndex: 1300 }}>
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <CircularProgress size={64} sx={{ mb: 2 }} />
          <Typography variant="h6" gutterBottom>
            Ensuring Healthcare Data Quality...
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Generating comprehensive test cases for your FHIR mappings...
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
