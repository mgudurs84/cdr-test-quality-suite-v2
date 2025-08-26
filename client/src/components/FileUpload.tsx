import { 
  Card, 
  CardContent, 
  Typography, 
  Box, 
  Alert,
  Chip,
  useTheme as useMuiTheme
} from '@mui/material';
import { CloudUpload, CheckCircle, Description } from '@mui/icons-material';
import { useState, useRef, useCallback } from 'react';

interface FileUploadProps {
  onFileContent: (content: string) => void;
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
}

export const FileUpload = ({ onFileContent, selectedFile, setSelectedFile }: FileUploadProps) => {
  const theme = useMuiTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelection(files[0]);
    }
  }, []);

  const handleFileSelection = (file: File) => {
    if (file && file.type === 'text/csv') {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        onFileContent(e.target?.result as string);
      };
      reader.readAsText(file);
    } else {
      alert('Please select a valid CSV file.');
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  };

  return (
    <Card elevation={3}>
      <CardContent>
        <Box display="flex" alignItems="center" gap={1} mb={2}>
          <CloudUpload color="primary" />
          <Typography variant="h6" component="h2">
            Upload CSV Mapping File
          </Typography>
        </Box>
        
        <Box
          sx={{
            border: `2px dashed ${dragOver ? theme.palette.primary.light : theme.palette.primary.main}`,
            borderRadius: 2,
            p: 4,
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            backgroundColor: dragOver ? `${theme.palette.primary.main}10` : 'transparent',
            '&:hover': {
              backgroundColor: `${theme.palette.primary.main}05`,
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          data-testid="file-upload-zone"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileInputChange}
            style={{ display: 'none' }}
            data-testid="file-input"
          />
          
          <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                backgroundColor: `${theme.palette.primary.main}15`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CloudUpload sx={{ fontSize: 32, color: 'primary.main' }} />
            </Box>
            
            {selectedFile ? (
              <Box display="flex" flexDirection="column" alignItems="center" gap={1}>
                <Typography variant="h6">Selected File:</Typography>
                <Chip
                  icon={<CheckCircle />}
                  label={selectedFile.name}
                  color="success"
                  variant="outlined"
                  data-testid="selected-file-chip"
                />
              </Box>
            ) : (
              <Box display="flex" flexDirection="column" alignItems="center" gap={1}>
                <Typography variant="h6">
                  Drop your CSV file here or click to browse
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Supports CSV files only
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
        
        <Alert severity="info" sx={{ mt: 2 }}>
          <Typography variant="body2" fontWeight="medium" gutterBottom>
            CSV Format Requirements:
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 2 }}>
            <Typography component="li" variant="body2">
              Include headers: Source_Field, Target_FHIR_Resource, FHIR_Attribute
            </Typography>
            <Typography component="li" variant="body2">
              One mapping per row
            </Typography>
            <Typography component="li" variant="body2">
              UTF-8 encoding recommended
            </Typography>
          </Box>
        </Alert>
      </CardContent>
    </Card>
  );
};
