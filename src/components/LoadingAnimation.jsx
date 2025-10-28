//frontend/src/components/LoadingAnimation.jsx
import React from 'react';
import { Sparkles } from 'lucide-react';

function LoadingAnimation({ message }) {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="relative">
        <div className="w-24 h-24 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
        <Sparkles className="w-12 h-12 text-purple-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
      </div>
      <p className="text-white text-lg mt-6 animate-pulse">{message || 'Processing...'}</p>
    </div>
  );
}

export default LoadingAnimation;