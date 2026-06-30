import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const getModels = async () => {
    try {
        const response = await api.get('/models');
        return response.data;
    } catch (error) {
        console.error("Error fetching models:", error);
        return [];
    }
};

export const predictSingle = async (features) => {
    try {
        const response = await api.post('/predict-single', features);
        return response.data;
    } catch (error) {
        console.error("Error predicting single:", error);
        throw error;
    }
};

export const evaluateModels = async (modelNames, file) => {
    const formData = new FormData();
    // Handle both single string and array of strings
    const models = Array.isArray(modelNames) ? modelNames : [modelNames];

    models.forEach(name => {
        formData.append('model_name', name);
    });

    formData.append('file', file);

    try {
        const response = await api.post('/evaluate-models', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        console.error("Error evaluating models:", error);
        throw error;
    }
};
