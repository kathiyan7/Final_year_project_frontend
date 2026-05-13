// frontend/src/App.js - COMPLETE FINAL VERSION

import React, { useState, useEffect } from 'react';
import { BookOpen, Video, Sparkles, Upload, ArrowRight, CheckCircle, Loader, Play, Download, Share2, Clock, Image as ImageIcon, Mic } from 'lucide-react';
import Dashboard from './components/Dashboard';
import VoiceInput from './components/VoiceInput';
import API_BASE_URL from './config';

export default function AILearningPlatform() {
  const [activeTab, setActiveTab] = useState('topic');
  const [topicInput, setTopicInput] = useState('');
  const [contentInput, setContentInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [videoResult, setVideoResult] = useState(null);
  const [error, setError] = useState(null);
  const [recentVideos, setRecentVideos] = useState([]);
  const [showDashboard, setShowDashboard] = useState(false);
  const [backendStatus, setBackendStatus] = useState('checking');

  const steps = [
    { text: 'Analyzing your input', icon: Sparkles },
    { text: 'Researching with AI', icon: BookOpen },
    { text: 'Creating script', icon: Video },
    { text: 'Generating visuals', icon: ImageIcon },
    { text: 'Finalizing video', icon: CheckCircle }
  ];

  // Load recent videos and test connection
  useEffect(() => {
    const saved = localStorage.getItem('recentVideos');
    if (saved) {
      try {
        setRecentVideos(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load recent videos:', e);
      }
    }
    testConnection();
  }, []);

  const testConnection = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`);
      const data = await response.json();
      console.log('✅ Backend connected:', data);
      setBackendStatus('connected');
    } catch (err) {
      console.error('❌ Backend connection failed:', err);
      setBackendStatus('disconnected');
      setError('Cannot connect to server. Please make sure the backend is running on port 5000.');
    }
  };

  const saveVideoToRecent = (video) => {
    const updated = [video, ...recentVideos.slice(0, 4)];
    setRecentVideos(updated);
    localStorage.setItem('recentVideos', JSON.stringify(updated));
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setGenerationStep(0);
    setError(null);

    let progressInterval;

    try {
      // Fake progress timer - slower since generation takes a while
      progressInterval = setInterval(() => {
        setGenerationStep(prev => {
          if (prev < 4) return prev + 1;
          return prev;
        });
      }, 15000); 

      const endpoint = activeTab === 'topic' ? '/api/generate/topic' : '/api/generate/content';
      const payload = activeTab === 'topic' ? { topic: topicInput } : { content: contentInput };

      console.log('🚀 Sending request to:', `${API_BASE_URL}${endpoint}`);

      // 1. Initial request to start background job
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        clearInterval(progressInterval);
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || errorData.error || 'Failed to initiate video generation');
      }

      const data = await response.json();
      console.log('✅ Initial response received:', data);

      if (data.success && data.data) {
        // If the video was already cached and completed
        if (data.data.status === 'completed') {
          clearInterval(progressInterval);
          const videoData = {
            ...data.data,
            id: data.data.videoId || Date.now(),
            createdAt: data.data.metadata?.createdAt || new Date().toISOString()
          };
          setVideoResult(videoData);
          saveVideoToRecent(videoData);
          setGenerationStep(5);
          setIsGenerating(false);
          return;
        }

        // Otherwise, poll for status
        const videoId = data.data.videoId;
        let isComplete = false;
        let pollCount = 0;
        
        while (!isComplete && pollCount < 360) { // 360 * 5s = 30 minutes max
          await new Promise(resolve => setTimeout(resolve, 5000)); // Poll every 5 seconds
          pollCount++;
          
          try {
            const pollResponse = await fetch(`${API_BASE_URL}/api/video/${videoId}`);
            if (!pollResponse.ok) continue;
            
            const pollData = await pollResponse.json();
            
            if (pollData.success && pollData.data) {
              const status = pollData.data.status;
              
              if (status === 'completed') {
                isComplete = true;
                clearInterval(progressInterval);
                
                const videoData = {
                  ...pollData.data,
                  id: pollData.data._id || videoId,
                  createdAt: pollData.data.createdAt || new Date().toISOString(),
                  thumbnail: pollData.data.thumbnailUrl || pollData.data.thumbnail
                };
                setVideoResult(videoData);
                saveVideoToRecent(videoData);
                setGenerationStep(5);
              } else if (status === 'failed') {
                isComplete = true;
                clearInterval(progressInterval);
                throw new Error(pollData.data.error || 'Video generation failed during processing');
              }
              // If status is 'processing', keep looping
            }
          } catch (pollErr) {
            console.warn('Polling error (will retry):', pollErr);
          }
        }
        
        if (!isComplete) {
          clearInterval(progressInterval);
          throw new Error('Video generation timed out. Please try again later.');
        }
        
      } else {
        clearInterval(progressInterval);
        throw new Error('Invalid response from server');
      }

    } catch (err) {
      if (progressInterval) clearInterval(progressInterval);
      console.error('❌ Generation error:', err);
      setError(err.message || 'Failed to generate video. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setTopicInput('');
    setContentInput('');
    setVideoResult(null);
    setGenerationStep(0);
    setError(null);
  };

  const shareVideo = async () => {
    if (navigator.share && videoResult) {
      try {
        await navigator.share({
          title: videoResult.title || videoResult.topic,
          text: 'Check out this AI-generated learning video!',
          url: window.location.href
        });
      } catch (err) {
        console.log('Share cancelled');
      }
    } else {
      const url = videoResult.videoUrl || window.location.href;
      await navigator.clipboard.writeText(url);
      alert('Link copied to clipboard!');
    }
  };

  const speakNarration = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      {showDashboard && <Dashboard onClose={() => setShowDashboard(false)} />}

      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse -top-48 -left-48"></div>
        <div className="absolute w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse top-1/2 left-1/2"></div>
        <div className="absolute w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse bottom-0 right-0"></div>
      </div>

      <div className="relative z-10">
        <header className="backdrop-blur-md bg-white/10 border-b border-white/20">
          <div className="max-w-7xl mx-auto px-6 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-blue-500 rounded-xl flex items-center justify-center shadow-lg">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">LearnAI</h1>
                  <p className="text-sm text-purple-200">AI-Powered Video Learning</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className={`hidden md:flex items-center gap-2 px-4 py-2 rounded-lg border ${backendStatus === 'connected'
                  ? 'bg-green-500/20 border-green-500/50'
                  : backendStatus === 'disconnected'
                    ? 'bg-red-500/20 border-red-500/50'
                    : 'bg-yellow-500/20 border-yellow-500/50'
                  }`}>
                  <div className={`w-2 h-2 rounded-full ${backendStatus === 'connected' ? 'bg-green-400' :
                    backendStatus === 'disconnected' ? 'bg-red-400' : 'bg-yellow-400'
                    } animate-pulse`}></div>
                  <span className="text-white text-sm font-medium">
                    {backendStatus === 'connected' ? 'Server Online' :
                      backendStatus === 'disconnected' ? 'Server Offline' : 'Checking...'}
                  </span>
                </div>
                <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-lg border border-white/20">
                  <Video className="w-4 h-4 text-purple-300" />
                  <span className="text-white text-sm font-medium">
                    {recentVideos.length} videos created
                  </span>
                </div>
                <button
                  onClick={() => setShowDashboard(true)}
                  className="px-6 py-2 bg-white/20 backdrop-blur-sm rounded-lg text-white hover:bg-white/30 transition-all border border-white/30"
                >
                  Dashboard
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="max-w-6xl mx-auto px-6 py-12">
          {!videoResult ? (
            <>
              <div className="text-center mb-12">
                <h2 className="text-5xl font-bold text-white mb-4">
                  Learn Anything with
                  <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent"> AI Videos</span>
                </h2>
                <p className="text-xl text-purple-200 max-w-2xl mx-auto">
                  Enter a topic or your own content, and we'll create an engaging educational video
                </p>
              </div>

              <div className="flex gap-4 mb-8 justify-center">
                <button
                  onClick={() => setActiveTab('topic')}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${activeTab === 'topic'
                    ? 'bg-white text-purple-900 shadow-xl scale-105'
                    : 'bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm border border-white/30'
                    }`}
                >
                  <BookOpen className="w-5 h-5" />
                  Enter Topic
                </button>
                <button
                  onClick={() => setActiveTab('content')}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${activeTab === 'content'
                    ? 'bg-white text-purple-900 shadow-xl scale-105'
                    : 'bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm border border-white/30'
                    }`}
                >
                  <Upload className="w-5 h-5" />
                  Provide Content
                </button>
              </div>

              <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20 mb-8">
                {activeTab === 'topic' ? (
                  <div>
                    <label className="block text-white text-lg font-semibold mb-3">
                      What do you want to learn today?
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={topicInput}
                        onChange={(e) => setTopicInput(e.target.value)}
                        placeholder="e.g., Quantum Physics, Machine Learning, Ancient History..."
                        className="w-full px-6 py-4 pr-16 bg-white/20 backdrop-blur-sm border-2 border-white/30 rounded-xl text-white placeholder-purple-200 focus:outline-none focus:border-purple-400 transition-all text-lg"
                        disabled={isGenerating}
                        onKeyPress={(e) => e.key === 'Enter' && topicInput && handleGenerate()}
                      />
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 z-10">
                        <VoiceInput
                          onTranscript={setTopicInput}
                          disabled={isGenerating}
                        />
                      </div>
                    </div>
                    <p className="text-purple-200 text-sm mt-3">
                      💡 Our AI will research and create a comprehensive video lesson
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-white text-lg font-semibold mb-3">
                      Paste your content or learning material
                    </label>
                    <div className="relative">
                      <textarea
                        value={contentInput}
                        onChange={(e) => setContentInput(e.target.value)}
                        placeholder="Paste your notes, article, or any learning material here..."
                        rows={8}
                        className="w-full px-6 py-4 pr-16 bg-white/20 backdrop-blur-sm border-2 border-white/30 rounded-xl text-white placeholder-purple-200 focus:outline-none focus:border-purple-400 transition-all text-lg resize-none"
                        disabled={isGenerating}
                      />
                      <div className="absolute right-4 bottom-4 z-10">
                        <VoiceInput
                          onTranscript={(text) => setContentInput(prev => prev + (prev ? ' ' : '') + text)}
                          disabled={isGenerating}
                        />
                      </div>
                    </div>
                    <p className="text-purple-200 text-sm mt-3">
                      💡 We'll analyze your content and create an educational video
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div className="bg-red-500/20 backdrop-blur-xl border-2 border-red-500/50 rounded-2xl p-6 mb-8">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-white font-bold text-sm">!</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-white font-bold text-lg mb-1">Error Generating Video</p>
                      <p className="text-red-200">{error}</p>
                      <div className="flex gap-3 mt-4">
                        <button
                          onClick={() => setError(null)}
                          className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all text-sm font-semibold"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={testConnection}
                          className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-all text-sm font-semibold"
                        >
                          Test Connection
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {!isGenerating ? (
                <button
                  onClick={handleGenerate}
                  disabled={activeTab === 'topic' ? !topicInput : !contentInput}
                  className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 disabled:from-gray-500 disabled:to-gray-600 text-white font-bold py-5 px-8 rounded-2xl transition-all transform hover:scale-105 shadow-2xl flex items-center justify-center gap-3 text-lg disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  <Video className="w-6 h-6" />
                  Generate AI Video
                  <ArrowRight className="w-6 h-6" />
                </button>
              ) : (
                <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20">
                  <div className="space-y-6">
                    {steps.map((step, index) => {
                      const Icon = step.icon;
                      return (
                        <div key={index} className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${index < generationStep
                            ? 'bg-green-500 scale-110'
                            : index === generationStep
                              ? 'bg-blue-500 animate-pulse scale-110'
                              : 'bg-white/20'
                            }`}>
                            {index < generationStep ? (
                              <CheckCircle className="w-7 h-7 text-white" />
                            ) : index === generationStep ? (
                              <Loader className="w-7 h-7 text-white animate-spin" />
                            ) : (
                              <Icon className="w-6 h-6 text-white/50" />
                            )}
                          </div>
                          <div className="flex-1">
                            <p className={`font-semibold text-lg transition-all ${index <= generationStep ? 'text-white' : 'text-purple-300'
                              }`}>
                              {step.text}
                            </p>
                            {index === generationStep && (
                              <div className="w-full bg-white/20 h-1 rounded-full mt-2 overflow-hidden">
                                <div className="h-full bg-blue-400 animate-pulse" style={{ width: '60%' }}></div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-center text-purple-200 mt-6">
                    ⏳ This may take 2-5 minutes for video rendering...
                  </p>
                </div>
              )}

              <div className="grid md:grid-cols-3 gap-6 mt-12">
                <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all">
                  <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center mb-4">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-white font-bold text-lg mb-2">AI-Powered</h3>
                  <p className="text-purple-200">Advanced AI analyzes and creates perfect learning content</p>
                </div>
                <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all">
                  <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mb-4">
                    <Video className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-white font-bold text-lg mb-2">Real Videos</h3>
                  <p className="text-purple-200">Generate actual MP4 videos with scenes and narration</p>
                </div>
                <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20 hover:bg-white/15 transition-all">
                  <div className="w-12 h-12 bg-indigo-500 rounded-xl flex items-center justify-center mb-4">
                    <BookOpen className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-white font-bold text-lg mb-2">Any Topic</h3>
                  <p className="text-purple-200">Learn anything from science to arts with custom videos</p>
                </div>
              </div>

              {recentVideos.length > 0 && (
                <div className="mt-12">
                  <h3 className="text-2xl font-bold text-white mb-6">Recent Videos</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    {recentVideos.map((video) => (
                      <div
                        key={video.id}
                        onClick={() => setVideoResult(video)}
                        className="bg-white/10 backdrop-blur-xl rounded-xl p-4 border border-white/20 hover:bg-white/15 transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Play className="w-8 h-8 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-white font-semibold truncate">{video.title || video.topic}</h4>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-purple-200 text-sm flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {video.duration}
                              </span>
                              {video.metadata?.realVideo && (
                                <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded">MP4</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20">
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                  <CheckCircle className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-3xl font-bold text-white mb-2">Your Video is Ready! 🎉</h3>
                <p className="text-purple-200">Your personalized learning video has been generated</p>
              </div>

              {videoResult.metadata?.aiPowered && (
                <div className="bg-gradient-to-r from-green-500/20 to-blue-500/20 backdrop-blur-sm rounded-xl p-4 border border-green-500/30 mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="w-5 h-5 text-green-400" />
                    <span className="text-white font-bold">AI-Powered Generation</span>
                  </div>
                  <p className="text-green-200 text-sm">
                    This video was created using real AI technology. The script, visuals, and structure were intelligently generated.
                  </p>
                  {videoResult.metadata.processingTime && (
                    <p className="text-green-200 text-xs mt-2">
                      Generated in {(videoResult.metadata.processingTime / 1000).toFixed(1)}s
                    </p>
                  )}
                </div>
              )}

              <div className="bg-white/20 backdrop-blur-sm rounded-2xl overflow-hidden mb-6">
                {videoResult.metadata?.realVideo && videoResult.videoUrl ? (
                  <div className="relative aspect-video bg-black">
                    <video
                      controls
                      className="w-full h-full"
                      poster={videoResult.thumbnail}
                      onError={(e) => {
                        console.error('Video error:', e);
                        console.log('Video URL:', videoResult.videoUrl);
                      }}
                    >
                      <source src={videoResult.videoUrl} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                  </div>
                ) : (
                  <div className="relative aspect-video bg-gradient-to-br from-purple-600 to-blue-600">
                    {videoResult.thumbnail && (
                      <img
                        src={videoResult.thumbnail}
                        alt={videoResult.title || videoResult.topic}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <div className="text-center">
                        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-2xl mb-4 mx-auto">
                          <Play className="w-10 h-10 text-purple-600 ml-1" />
                        </div>
                        <p className="text-white text-sm">Script Preview Mode</p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-6 bg-gradient-to-r from-purple-900/50 to-blue-900/50">
                  <h4 className="text-2xl font-bold text-white mb-2">
                    {videoResult.title || videoResult.topic}
                  </h4>
                  <div className="flex flex-wrap items-center gap-4 text-purple-200">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {videoResult.duration}
                    </span>
                    {videoResult.script?.scenes && (
                      <span className="flex items-center gap-1">
                        <Video className="w-4 h-4" />
                        {videoResult.script.scenes.length} Scenes
                      </span>
                    )}
                    {videoResult.metadata?.aiPowered && (
                      <span className="flex items-center gap-1 bg-green-500/20 px-2 py-1 rounded">
                        <Sparkles className="w-4 h-4" />
                        AI Generated
                      </span>
                    )}
                    {videoResult.metadata?.realVideo && (
                      <span className="flex items-center gap-1 bg-blue-500/20 px-2 py-1 rounded">
                        <Video className="w-4 h-4" />
                        MP4 Video
                      </span>
                    )}
                    {videoResult.metadata?.fileSize && (
                      <span className="text-sm">
                        {(videoResult.metadata.fileSize / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4 mb-6">
                {videoResult.metadata?.realVideo && videoResult.videoUrl ? (
                  <a
                    href={videoResult.videoUrl.replace('/stream/', '/download/')}
                    download
                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-bold py-4 px-6 rounded-xl transition-all transform hover:scale-105"
                  >
                    <Download className="w-5 h-5" />
                    Download MP4
                  </a>
                ) : (
                  <button
                    onClick={() => {
                      const scriptText = videoResult.script.scenes.map((scene) =>
                        `Scene ${scene.id}: ${scene.visualType}\nDuration: ${scene.duration}s\n\nNarration:\n${scene.narration}\n\n${scene.visualDescription ? `Visual: ${scene.visualDescription}\n\n` : ''}---\n\n`
                      ).join('');
                      const blob = new Blob([`${videoResult.title || videoResult.topic}\n\n${scriptText}`], { type: 'text/plain' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${(videoResult.title || videoResult.topic).replace(/[^a-z0-9]/gi, '_')}_script.txt`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-bold py-4 px-6 rounded-xl transition-all transform hover:scale-105"
                  >
                    <Download className="w-5 h-5" />
                    Download Script
                  </button>
                )}

                <button
                  onClick={() => {
                    const dataStr = JSON.stringify(videoResult, null, 2);
                    const blob = new Blob([dataStr], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${(videoResult.title || videoResult.topic).replace(/[^a-z0-9]/gi, '_')}_data.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="flex items-center justify-center gap-2 bg-white/20 backdrop-blur-sm text-white font-bold py-4 px-6 rounded-xl hover:bg-white/30 transition-all border border-white/30"
                >
                  <Download className="w-5 h-5" />
                  Export JSON
                </button>

                <button
                  onClick={shareVideo}
                  className="flex items-center justify-center gap-2 bg-white/20 backdrop-blur-sm text-white font-bold py-4 px-6 rounded-xl hover:bg-white/30 transition-all border border-white/30"
                >
                  <Share2 className="w-5 h-5" />
                  Share
                </button>
              </div>

              <button
                onClick={resetForm}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-bold py-4 px-6 rounded-xl transition-all transform hover:scale-105 mb-6"
              >
                <ArrowRight className="w-5 h-5" />
                Create Another Video
              </button>

              {videoResult.metadata?.researchSummary && (
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 mb-6">
                  <h5 className="text-white font-bold text-lg mb-3 flex items-center gap-2">
                    <BookOpen className="w-5 h-5" />
                    AI Research Summary
                  </h5>
                  <p className="text-purple-200 leading-relaxed">{videoResult.metadata.researchSummary}</p>
                </div>
              )}

              {videoResult.visuals && videoResult.visuals.length > 0 && (
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 mb-6">
                  <h5 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
                    <ImageIcon className="w-5 h-5" />
                    Scene Visuals ({videoResult.visuals.length})
                  </h5>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {videoResult.visuals.map((visual, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={visual.url}
                          alt={`Scene ${visual.sceneId}`}
                          className="w-full h-32 object-cover rounded-lg border-2 border-white/20 group-hover:border-purple-400 transition-all"
                          onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/400x300/6366f1/ffffff?text=Scene+' + visual.sceneId;
                          }}
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-all rounded-lg flex items-center justify-center">
                          <div className="text-center">
                            <p className="text-white font-bold">Scene {visual.sceneId}</p>
                            <p className="text-purple-200 text-xs">{visual.type}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {videoResult.script && (
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
                  <div className="flex items-center justify-between mb-4">
                    <h5 className="text-white font-bold text-lg flex items-center gap-2">
                      <Video className="w-5 h-5" />
                      Generated Script ({videoResult.script.scenes?.length} Scenes)
                    </h5>
                    <button
                      onClick={stopSpeaking}
                      className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg transition-all"
                    >
                      Stop Audio
                    </button>
                  </div>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {videoResult.script.scenes?.map((scene, idx) => (
                      <div key={idx} className="bg-white/10 rounded-lg p-4 hover:bg-white/15 transition-all">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                              {scene.id}
                            </div>
                            <div>
                              <p className="text-purple-200 text-xs uppercase tracking-wide">
                                {scene.visualType}
                              </p>
                              <p className="text-purple-300 text-xs">{scene.duration}s</p>
                            </div>
                          </div>
                          <button
                            onClick={() => speakNarration(scene.narration)}
                            className="p-2 bg-blue-500 hover:bg-blue-600 rounded-lg transition-all"
                            title="Play Audio"
                          >
                            <Mic className="w-4 h-4 text-white" />
                          </button>
                        </div>
                        <p className="text-white leading-relaxed mb-2">{scene.narration}</p>
                        {scene.visualDescription && (
                          <p className="text-purple-300 text-sm italic">
                            💡 Visual: {scene.visualDescription}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}