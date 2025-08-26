import {
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Box,
  CircularProgress,
} from '@mui/material';
import { Settings, RocketLaunch } from '@mui/icons-material';
import { useState } from 'react';

interface GenerationFormProps {
  onSubmit: (data: { batchNumber: string; userId: string }) => void;
  loading: boolean;
  csvContent: string;
}

export const GenerationForm = ({ onSubmit, loading, csvContent }: GenerationFormProps) => {
  const [batchNumber, setBatchNumber] = useState('001');
  const [userId, setUserId] = useState('external_client');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (csvContent && batchNumber && userId) {
      onSubmit({ batchNumber, userId });
    }
  };

  return (
    <Card elevation={3}>
      <CardContent>
        <Box display="flex" alignItems="center" gap={1} mb={3}>
          <Settings color="primary" />
          <Typography variant="h6" component="h2">
            Generation Parameters
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="Batch Number"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                placeholder="e.g., 001"
                required
                data-testid="input-batch-number"
              />
            </Grid>
            
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                label="User ID"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="e.g., external_client"
                required
                data-testid="input-user-id"
              />
            </Grid>

            <Grid size={{ xs: 12 }}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={!csvContent || loading}
                startIcon={loading ? <CircularProgress size={20} /> : <RocketLaunch />}
                sx={{ py: 1.5 }}
                data-testid="button-generate"
              >
                {loading ? 'Generating Test Cases...' : 'Generate Test Cases'}
              </Button>
            </Grid>
          </Grid>
        </Box>
      </CardContent>
    </Card>
  );
};
