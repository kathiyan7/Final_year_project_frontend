
import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Loader } from 'lucide-react';

const VoiceInput = ({ onTranscript, disabled = false, className = '' }) => {
    const [isListening, setIsListening] = useState(false);
    const [recognition, setRecognition] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognitionInstance = new SpeechRecognition();

            recognitionInstance.continuous = false;
            recognitionInstance.interimResults = true;
            recognitionInstance.lang = 'en-US';

            recognitionInstance.onstart = () => {
                setIsListening(true);
                setError(null);
            };

            recognitionInstance.onend = () => {
                setIsListening(false);
            };

            recognitionInstance.onerror = (event) => {
                console.error('Speech recognition error', event.error);
                setError('Voice input failed');
                setIsListening(false);
            };

            recognitionInstance.onresult = (event) => {
                const transcript = Array.from(event.results)
                    .map(result => result[0])
                    .map(result => result.transcript)
                    .join('');

                // Only send final results or update in real-time if desired
                // For input fields, it's often nice to see it stream, but for simplicity let's just trigger on existing handler
                onTranscript(transcript);
            };

            setRecognition(recognitionInstance);
        } else {
            setError('Browser not supported');
        }
    }, [onTranscript]);

    const toggleListening = () => {
        if (!recognition) return;

        if (isListening) {
            recognition.stop();
        } else {
            recognition.start();
        }
    };

    if (error === 'Browser not supported') {
        return null; // Verify browser support silently or handle gracefully
    }

    return (
        <button
            onClick={toggleListening}
            disabled={disabled} // Remove error condition from disabled so user can retry if it was temporary
            className={`p-3 rounded-full transition-all flex items-center justify-center ${isListening
                    ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                    : 'bg-white/20 hover:bg-white/30'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
            title={isListening ? 'Stop recording' : 'Start voice input'}
            type="button"
        >
            {isListening ? (
                <MicOff className="w-5 h-5 text-white" />
            ) : (
                <Mic className="w-5 h-5 text-white" />
            )}
        </button>
    );
};

export default VoiceInput;
