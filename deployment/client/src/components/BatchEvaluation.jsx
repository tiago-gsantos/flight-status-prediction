import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    Button,
    Card,
    CardContent,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Stack,
    Alert,
    Paper,
    Chip
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import AssessmentIcon from '@mui/icons-material/Assessment';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import IconButton from '@mui/material/IconButton';
import ModelInfoDialog from './ModelInfoDialog';
import { evaluateModels } from '../services/api';
import { useModels } from '../context/ModelsContext';
import { Gauge, gaugeClasses } from '@mui/x-charts/Gauge';

const BatchEvaluation = () => {
    const { models, defaultModelId } = useModels();
    const [file, setFile] = useState(null);
    const [metricsList, setMetricsList] = useState(null);
    const [loading, setLoading] = useState(false);
    const [selectedModels, setSelectedModels] = useState([]);
    const [infoOpen, setInfoOpen] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (defaultModelId && selectedModels.length === 0) {
            setSelectedModels([defaultModelId]);
        }
    }, [defaultModelId]);

    const handleFileChange = (event) => {
        if (event.target.files && event.target.files.length > 0) {
            setFile(event.target.files[0]);
            setMetricsList(null);
            setError('');
        }
    };

    const handleRemoveFile = () => {
        setFile(null);
        setMetricsList(null);
        setError('');
    };

    const handleEvaluate = async () => {
        if (!file || selectedModels.length === 0) {
            setError('Please select at least one model and upload a file.');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const data = await evaluateModels(selectedModels, file);
            // data is now an array of ModelMetrics
            setMetricsList(data);
        } catch (error) {
            console.error("Evaluation failed", error);
            const msg = error.response?.data?.detail || 'Evaluation failed. Please try again.';
            setError(msg);
        }
        setLoading(false);
    };

    // --- Visualization Components ---

    const MetricGauge = ({ value, label }) => {
        const getColor = (v) => {
            if (v === 100) return '#0d47a1'; // Primary Deep Blue
            if (v >= 80) return '#2e7d32'; // Green
            if (v >= 60) return '#f5d859ff'; // Yellow
            if (v >= 40) return '#ef7f00ff'; // Orange
            return '#d32f2f'; // Red
        };

        return (
            <Box textAlign="center" mx={1} flex={1}>
                <Typography variant="subtitle2" fontWeight="600" color="text.secondary" gutterBottom>
                    {label}
                </Typography>
                <Box height={100} width="100%" position="relative" display="flex" justifyContent="center">
                    <Gauge
                        value={value}
                        startAngle={-90}
                        endAngle={90}
                        sx={{
                            [`& .${gaugeClasses.valueText}`]: {
                                fontSize: 22,
                                fontWeight: 'bold',
                                transform: 'translate(0px, -10px)',
                            },
                            [`& .${gaugeClasses.valueArc}`]: {
                                fill: getColor(value),
                            },
                        }}
                        text={({ value }) => `${value}%`}
                    />
                </Box>
            </Box>
        );
    };

    const ModelResultCard = ({ metrics }) => {
        const metricsData = [
            { label: 'Accuracy', value: Math.round(metrics.accuracy * 100) },
            { label: 'Precision', value: Math.round(metrics.precision * 100) },
            { label: 'Recall', value: Math.round(metrics.recall * 100) },
            { label: 'F1 Score', value: Math.round(metrics.f1_score * 100) },
        ];

        return (
            <Box p={2} border={1} borderColor="divider" borderRadius={2} mb={2}>
                <Typography variant="subtitle1" gutterBottom fontWeight="bold" color="primary">
                    {models.find(m => m.id === metrics.model_name)?.name || metrics.model_name}
                </Typography>
                <Stack
                    direction="row"
                    flexWrap="wrap"
                    justifyContent="space-between"
                    alignItems="center"
                    gap={2}
                >
                    {metricsData.map((metric) => (
                        <MetricGauge key={metric.label} label={metric.label} value={metric.value} />
                    ))}
                </Stack>
            </Box>
        );
    };

    return (
        <Card elevation={4} sx={{ borderRadius: 2, maxWidth: 900, mx: 'auto', mt: 4 }}>
            <CardContent sx={{ p: 4 }}>
                <Stack direction="row" alignItems="center" spacing={2} mb={3}>
                    <AssessmentIcon color="primary" fontSize="large" />
                    <Typography variant="h4" component="h2" fontWeight="bold" color="text.primary">
                        Batch Evaluation
                    </Typography>
                </Stack>

                <Typography variant="body1" color="text.secondary" mb={4}>
                    Select one or more models and upload your own dataset (CSV) to estimate performance metrics.
                </Typography>

                <Stack spacing={3}>
                    <Box>
                        <Stack direction="row" spacing={1} alignItems="center">
                            <FormControl fullWidth>
                                <InputLabel>Select Models to Evaluate</InputLabel>
                                <Select
                                    multiple
                                    value={selectedModels}
                                    label="Select Models to Evaluate"
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        const newSelected = typeof value === 'string' ? value.split(',') : value;
                                        // Clear results on change
                                        setMetricsList(null);

                                        if (newSelected.length === 0) {
                                            setSelectedModels([defaultModelId]);
                                        } else {
                                            setSelectedModels(newSelected);
                                        }
                                    }}
                                    renderValue={(selected) => {
                                        if (selected.length === 1) {
                                            return models.find(m => m.id === selected[0])?.name || selected[0];
                                        }
                                        return (
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                                {selected.map((value) => (
                                                    <Chip
                                                        key={value}
                                                        label={models.find(m => m.id === value)?.name || value}
                                                        onDelete={() => {
                                                            const newSelected = selectedModels.filter((id) => id !== value);
                                                            // Clear results on change
                                                            setMetricsList(null);

                                                            if (newSelected.length === 0) {
                                                                setSelectedModels([defaultModelId]);
                                                            } else {
                                                                setSelectedModels(newSelected);
                                                            }
                                                        }}
                                                        onMouseDown={(event) => event.stopPropagation()}
                                                    />
                                                ))}
                                            </Box>
                                        );
                                    }}
                                >
                                    {models.map((m) => (
                                        <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <IconButton
                                onClick={() => setInfoOpen(true)}
                                aria-label="Model Information"
                                sx={{ color: 'text.secondary' }}
                            >
                                <InfoOutlinedIcon />
                            </IconButton>
                        </Stack>
                    </Box>

                    <ModelInfoDialog open={infoOpen} onClose={() => setInfoOpen(false)} />

                    {/* File Upload Section */}
                    {file ? (
                        <Paper
                            variant="outlined"
                            sx={{
                                p: 2,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                borderColor: 'primary.main',
                                bgcolor: 'action.hover'
                            }}
                        >
                            <Stack direction="row" alignItems="center" spacing={2}>
                                <DescriptionIcon color="primary" />
                                <Box>
                                    <Typography variant="subtitle1" fontWeight="bold">
                                        {file.name}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {(file.size / 1024).toFixed(1)} KB
                                    </Typography>
                                </Box>
                            </Stack>
                            <Button
                                color="error"
                                startIcon={<DeleteIcon />}
                                onClick={handleRemoveFile}
                            >
                                <span style={{ position: 'relative', top: '2px' }}>Remove</span>
                            </Button>
                        </Paper>
                    ) : (
                        <Box
                            sx={{
                                border: '2px dashed',
                                borderColor: 'primary.main',
                                borderRadius: 2,
                                p: 4,
                                textAlign: 'center',
                                bgcolor: 'action.hover',
                                transition: 'background-color 0.2s',
                                '&:hover': { bgcolor: 'action.selected' },
                                cursor: 'pointer'
                            }}
                            component="label" // Make the whole box clickable
                        >
                            <input
                                type="file"
                                hidden
                                accept=".csv"
                                onChange={handleFileChange}
                            />
                            <CloudUploadIcon color="primary" sx={{ fontSize: 38 }} />
                            <Typography variant="h6" color="primary">
                                Click to Upload CSV
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                Drag and drop or browse your files
                            </Typography>
                        </Box>
                    )}

                    {error && <Alert severity="error">{error}</Alert>}

                    <Button
                        variant="contained"
                        size="large"
                        fullWidth
                        onClick={handleEvaluate}
                        disabled={!file || selectedModels.length === 0 || loading}
                        sx={{
                            py: 2,
                            fontSize: '1.1rem',
                            boxShadow: 3
                        }}
                    >
                        {loading ? 'Evaluating...' : 'Run Evaluation'}
                    </Button>
                </Stack>

                {metricsList && (
                    <Box mt={3}>
                        <Typography variant="h5" gutterBottom fontWeight="bold">Results</Typography>
                        <Stack spacing={2}>
                            {metricsList.map((metrics) => (
                                <ModelResultCard key={metrics.model_name} metrics={metrics} />
                            ))}
                        </Stack>
                    </Box>
                )}
            </CardContent>
        </Card>
    );
};

export default BatchEvaluation;
