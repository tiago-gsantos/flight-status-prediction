import React, { createContext, useState, useEffect, useContext } from 'react';
import { getModels } from '../services/api';

const ModelsContext = createContext();

export const useModels = () => {
    return useContext(ModelsContext);
};

export const ModelsProvider = ({ children }) => {
    const [models, setModels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [defaultModelId, setDefaultModelId] = useState('');

    useEffect(() => {
        const fetchModels = async () => {
            try {
                const data = await getModels();
                setModels(data);

                if (data.length > 0) {
                    const defaultModel = data.find(m => m.is_default);
                    setDefaultModelId(defaultModel ? defaultModel.id : data[0].id);
                }
            } catch (err) {
                console.error("Failed to fetch models", err);
                setError("Failed to load models.");
            } finally {
                setLoading(false);
            }
        };

        fetchModels();
    }, []);

    return (
        <ModelsContext.Provider value={{ models, defaultModelId, loading, error }}>
            {children}
        </ModelsContext.Provider>
    );
};
