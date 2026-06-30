import React, { useState, useEffect } from 'react';
import {
    Box,
    Typography,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField,
    Button,
    Card,
    CardContent,
    Stack,
    Autocomplete,
    Alert,
    Grid
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import TimelineIcon from '@mui/icons-material/Timeline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import IconButton from '@mui/material/IconButton';
import ModelInfoDialog from './ModelInfoDialog';
import { predictSingle } from '../services/api';
import { useModels } from '../context/ModelsContext';
import dayjs from 'dayjs';
import formOptions from '../data/formOptions.json';

// --- Helper Functions ---

const getTimeBlock = (hour) => {
    if (hour >= 0 && hour <= 5) return '0001-0559';
    const startObj = dayjs().hour(hour).minute(0);
    const endObj = dayjs().hour(hour).minute(59);
    return `${startObj.format('HHmm')}-${endObj.format('HHmm')}`;
};

const SinglePrediction = () => {
    const { models, defaultModelId } = useModels();

    // Sort airports by State first, then City
    const sortedAirports = [...formOptions.airports].sort((a, b) => {
        if (a.state === b.state) {
            return a.city.localeCompare(b.city);
        }
        return a.state.localeCompare(b.state);
    });

    // Form State
    const [selectedModel, setSelectedModel] = useState('');
    const [infoOpen, setInfoOpen] = useState(false);
    const [date, setDate] = useState();
    const [origin, setOrigin] = useState(null); // { code, city, state }
    const [dest, setDest] = useState(null);     // { code, city, state }
    const [depTime, setDepTime] = useState(null);
    const [arrTime, setArrTime] = useState(null);
    const [marketingAirline, setMarketingAirline] = useState(null); // { code, name }
    const [operatingAirline, setOperatingAirline] = useState(null); // { code, name }
    const [flightNumber, setFlightNumber] = useState('');
    const [tailNumber, setTailNumber] = useState('');

    const [prediction, setPrediction] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (defaultModelId && !selectedModel) {
            setSelectedModel(defaultModelId);
        }
    }, [defaultModelId, selectedModel]);

    const handleSubmit = async () => {
        if (!date || !origin || !dest || !depTime || !arrTime || !marketingAirline || !operatingAirline || !flightNumber || !tailNumber) {
            setError('Please fill in all fields.');
            return;
        }

        setLoading(true);
        setPrediction(null);
        setError('');

        try {
            // Calculations
            const month = date.month() + 1; // 1-12
            const quarter = Math.floor(date.month() / 3) + 1; // 1-4
            const dayOfMonth = date.date();
            const dayOfWeekAdjusted = date.day() === 0 ? 7 : date.day();

            // Time calculations
            const crsDepTime = parseInt(depTime.format('HHmm'), 10);
            const crsArrTime = parseInt(arrTime.format('HHmm'), 10);
            const depHour = depTime.hour();
            const arrHour = arrTime.hour();

            // Elapsed Time (in minutes)
            let elapsed = arrTime.diff(depTime, 'minute');
            if (elapsed < 0) elapsed += 24 * 60; // Crosses midnight

            const payload = {
                model_name: selectedModel,

                // Date
                Quarter: quarter,
                Month: month,
                DayofMonth: dayOfMonth,
                DayOfWeek: dayOfWeekAdjusted,

                // Times
                CRSDepTime: crsDepTime,
                CRSArrTime: crsArrTime,
                CRSElapsedTime: elapsed,

                // Blocks
                DepTimeBlk: getTimeBlock(depHour),
                ArrTimeBlk: getTimeBlock(arrHour),

                // Origin
                Origin: origin.code,
                OriginCityName: origin.city,
                OriginState: origin.state,

                // Dest
                Dest: dest.code,
                DestCityName: dest.city,
                DestState: dest.state,

                // Airline
                Marketing_Airline_Network: marketingAirline,
                Operating_Airline: operatingAirline,
                Flight_Number_Operating_Airline: flightNumber,
                Tail_Number: tailNumber
            };

            const result = await predictSingle(payload);
            setPrediction(result);
        } catch (err) {
            console.error("Prediction failed", err);
            const msg = err.response?.data?.detail || 'Prediction failed. Please try again.';
            setError(msg);
        }
        setLoading(false);
    };

    return (
        <Card elevation={4} sx={{ borderRadius: 2, maxWidth: 900, mx: 'auto', mt: 4 }}>
            <CardContent sx={{ p: 4 }}>
                <Stack direction="row" alignItems="center" spacing={2} mb={3}>
                    <TimelineIcon color="primary" fontSize="large" />
                    <Typography variant="h4" component="h2" fontWeight="bold" color="text.primary">
                        Single Flight Prediction
                    </Typography>
                </Stack>

                <Typography variant="body1" color="text.secondary" mb={4}>
                    Enter detailed flight information to predict the flight status using our models.
                </Typography>

                <Stack spacing={3}>
                    {error && <Alert severity="error">{error}</Alert>}

                    {/* Model Selection */}
                    <Stack direction="row" spacing={1} alignItems="center">
                        <FormControl fullWidth>
                            <InputLabel>Selected Model</InputLabel>
                            <Select
                                value={selectedModel}
                                label="Selected Model"
                                onChange={(e) => setSelectedModel(e.target.value)}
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

                    <ModelInfoDialog open={infoOpen} onClose={() => setInfoOpen(false)} />

                    {/* Section: Date & Time */}
                    <Box>
                        <Typography variant="subtitle1" gutterBottom>Time and Date</Typography>
                        <Grid container spacing={2}>
                            <Grid item size="grow">
                                <DatePicker
                                    label="Date"
                                    value={date}
                                    onChange={(n) => setDate(n)}
                                    slotProps={{ textField: { fullWidth: true } }}
                                />
                            </Grid>
                            <Grid item size="grow">
                                <TimePicker
                                    label="Scheduled Departure"
                                    value={depTime}
                                    onChange={(n) => setDepTime(n)}
                                    slotProps={{ textField: { fullWidth: true } }}
                                />
                            </Grid>
                            <Grid item size="grow">
                                <TimePicker
                                    label="Scheduled Arrival"
                                    value={arrTime}
                                    onChange={(n) => setArrTime(n)}
                                    slotProps={{ textField: { fullWidth: true } }}
                                />
                            </Grid>
                        </Grid>
                    </Box>

                    {/* Section: Route */}
                    <Box>
                        <Typography variant="subtitle1" gutterBottom>Route</Typography>
                        <Grid container spacing={2}>
                            <Grid item size="grow">
                                <Autocomplete
                                    options={sortedAirports}
                                    groupBy={(option) => option.state}
                                    getOptionLabel={(option) => `${option.code} - ${option.city}`}
                                    value={origin}
                                    onChange={(e, n) => setOrigin(n)}
                                    renderInput={(params) => <TextField {...params} label="From" />}
                                />
                            </Grid>
                            <Grid item size="grow">
                                <Autocomplete
                                    options={sortedAirports}
                                    groupBy={(option) => option.state}
                                    getOptionLabel={(option) => `${option.code} - ${option.city}`}
                                    value={dest}
                                    onChange={(e, n) => setDest(n)}
                                    renderInput={(params) => <TextField {...params} label="To" />}
                                />
                            </Grid>
                        </Grid>
                    </Box>

                    {/* Section: Airline Info */}
                    <Box>
                        <Typography variant="subtitle1" gutterBottom>Airline Details</Typography>
                        <Grid container spacing={2}>
                            <Grid item size="grow">
                                <Autocomplete
                                    options={formOptions.airlines}
                                    getOptionLabel={(option) => option}
                                    value={marketingAirline}
                                    onChange={(e, n) => setMarketingAirline(n)}
                                    renderInput={(params) => <TextField {...params} label="Marketing Airline" />}
                                />
                            </Grid>
                            <Grid item size="grow">
                                <Autocomplete
                                    options={formOptions.airlines}
                                    getOptionLabel={(option) => option}
                                    value={operatingAirline}
                                    onChange={(e, n) => setOperatingAirline(n)}
                                    renderInput={(params) => <TextField {...params} label="Operating Airline" />}
                                />
                            </Grid>
                            <Grid item size="grow">
                                <TextField
                                    label="Flight Number"
                                    fullWidth
                                    value={flightNumber}
                                    onChange={(e) => setFlightNumber(e.target.value)}
                                />
                            </Grid>
                            <Grid item size="grow">
                                <TextField
                                    label="Tail Number"
                                    fullWidth
                                    value={tailNumber}
                                    onChange={(e) => setTailNumber(e.target.value)}
                                />
                            </Grid>
                        </Grid>
                    </Box>

                    <Button
                        variant="contained"
                        size="large"
                        fullWidth
                        onClick={handleSubmit}
                        disabled={loading}
                        sx={{ py: 2, fontSize: '1.1rem', boxShadow: 3 }}
                    >
                        {loading ? 'Analyzing...' : 'Predict Status'}
                    </Button>
                </Stack>

                {prediction && (
                    <Box mt={4}>
                        <Alert
                            severity={prediction.status === 'On Time' ? 'success' : 'error'}
                            variant="filled"
                            sx={{
                                width: '100%',
                                fontSize: '1.2rem',
                                justifyContent: 'center',
                                py: 2
                            }}
                            icon={false}
                        >
                            Prediction: <strong>{prediction.status}</strong>
                        </Alert>
                    </Box>
                )}
            </CardContent>
        </Card>
    );
};

export default SinglePrediction;
