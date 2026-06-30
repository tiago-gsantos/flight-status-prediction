import React from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Typography,
    Box,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Chip
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useModels } from '../context/ModelsContext';

const ModelInfoDialog = ({ open, onClose }) => {
    const { models } = useModels();
    const [expanded, setExpanded] = React.useState(false);

    const handleChange = (panel) => (event, isExpanded) => {
        setExpanded(isExpanded ? panel : false);
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
            <DialogTitle sx={{ fontWeight: 'bold' }}>Models' Hyperparameters</DialogTitle>
            <DialogContent>
                <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
                    {models.map((model) => (
                        <Accordion
                            key={model.id}
                            expanded={expanded === model.id}
                            onChange={handleChange(model.id)}
                            disableGutters
                            elevation={0}
                            square
                            sx={{
                                '&:not(:last-child)': {
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                },
                                '&:before': { display: 'none' }
                            }}
                        >
                            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                <Box display="flex" alignItems="center" gap={2} width="100%">
                                    <Typography variant="subtitle1" fontWeight="bold">
                                        {model.name}
                                    </Typography>
                                    {model.is_default && (
                                        <Chip label="Default" color="primary" size="small" variant="outlined" />
                                    )}
                                </Box>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Box bgcolor="action.hover" p={2} borderRadius={1}>
                                    <Typography variant="subtitle2" gutterBottom>Hyperparameters:</Typography>
                                    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                                        {JSON.stringify(model.hyperparameters, null, 2)}
                                    </pre>
                                </Box>
                            </AccordionDetails>
                        </Accordion>
                    ))}
                </Box>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    );
};

export default ModelInfoDialog;
