import React, { useState } from 'react';
import {
  Container,
  Box,
  Tabs,
  Tab,
  Typography,
  AppBar,
  Toolbar,
  CssBaseline,
  ThemeProvider,
  createTheme
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import FlightTakeoffIcon from '@mui/icons-material/FlightTakeoff';
import SinglePrediction from './components/SinglePrediction';
import BatchEvaluation from './components/BatchEvaluation';
import { ModelsProvider } from './context/ModelsContext';

// --- Custom Theme ---
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#0d47a1', // Deep Blue
    },
    secondary: {
      main: '#00b0ff', // Bright Blue
    },
    background: {
      default: '#f0f2f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
          fontWeight: 600,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.05)',
        },
      },
    },
  },
});

function App() {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDayjs}>
        <ModelsProvider>
          <Box sx={{ flexGrow: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

            {/* Header */}
            <AppBar position="static" color="transparent" elevation={0} sx={{ bgcolor: 'white', borderBottom: '1px solid #eee' }}>
              <Toolbar sx={{ py: 1 }}>
                <FlightTakeoffIcon sx={{ mr: 2, color: 'primary.main', fontSize: 32 }} />
                <Typography variant="h5" component="div" sx={{ flexGrow: 1, color: 'text.primary', fontWeight: 'bold' }}>
                  Flight Status Predictor
                </Typography>
              </Toolbar>
            </AppBar>

            {/* Main Content Area */}
            <Container maxWidth="xl" sx={{ mt: 6, mb: 6, flexGrow: 1 }}>

              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
                <Tabs
                  value={activeTab}
                  onChange={handleTabChange}
                  sx={{
                    bgcolor: 'white',
                    borderRadius: 3,
                    p: 0.5,
                    boxShadow: '0px 2px 8px rgba(0,0,0,0.05)',
                    '& .MuiTabs-indicator': {
                      height: '100%',
                      borderRadius: 2,
                      bgcolor: 'primary.main',
                      opacity: 0.1, // Subtle highlight instead of underline
                    },
                    '& .Mui-selected': {
                      color: 'primary.main !important',
                      fontWeight: 'bold',
                    }
                  }}
                >
                  <Tab label="Single Prediction" disableRipple sx={{ px: 4, py: 1.5, minHeight: 48, zIndex: 1, borderRadius: 2 }} />
                  <Tab label="Batch Evaluation" disableRipple sx={{ px: 4, py: 1.5, minHeight: 48, zIndex: 1, borderRadius: 2 }} />
                </Tabs>
              </Box>

              <Box>
                {activeTab === 0 && <SinglePrediction />}
                {activeTab === 1 && <BatchEvaluation />}
              </Box>

            </Container>
          </Box>
        </ModelsProvider>
      </LocalizationProvider>
    </ThemeProvider>
  );
}

export default App;
