import { useState, useEffect, useCallback } from "react";
import { fetchModels, pickModelForMode, pickDefaultModel } from "../lib/ollama";

export function useModels() {
  const [models, setModels] = useState([]);
  const [model, setModel] = useState("");
  const [mode, setModeState] = useState(null);
  const [ollamaOk, setOllamaOk] = useState(true);

  useEffect(() => {
    fetchModels()
      .then((names) => {
        setModels(names);
        setOllamaOk(true);
        if (names.length) {
          setModel((prev) => (names.includes(prev) ? prev : pickDefaultModel(names)));
        }
      })
      .catch(() => {
        setOllamaOk(false);
        setModels([]);
      });
  }, []);

  const setMode = useCallback(
    (newMode) => {
      setModeState(newMode);
      if (newMode && models.length) {
        setModel(pickModelForMode(newMode, models));
      }
    },
    [models]
  );

  const clearMode = useCallback(() => setModeState(null), []);

  return { models, model, setModel, mode, setMode, clearMode, ollamaOk };
}
