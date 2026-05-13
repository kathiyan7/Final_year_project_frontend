//frontend/src/components/Dashboard.jsx
import React, { useState, useEffect } from 'react';
import { Video, Clock, TrendingUp, Sparkles, Play, Trash2, RefreshCw } from 'lucide-react';
import API_BASE_URL from '../config';

function Dashboard({ onClose }) {
  const [stats, setStats] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch stats
      const statsResponse = await fetch(`${API_BASE_URL}/api/stats`);
      const statsData = await statsResponse.json();
      if (!statsResponse.ok || statsData.error) throw new Error('API Error');
      setStats(statsData.stats || null);

      // Fetch videos
      const videosResponse = await fetch(`${API_BASE_URL}/api/videos`);
      const videosData = await videosResponse.json();
      if (!videosResponse.ok || videosData.error) throw new Error('API Error');
      setVideos(videosData.videos || []);
    } catch (err) {
      console.error('Error loading data:', err);
      setError('Failed to load dashboard data. Please check your backend connection.');
      setVideos([]);
    } finally {
      setLoading(false);
    }
  };

  const deleteVideo = async (videoId) => {
    if (!window.confirm('Are you sure you want to delete this video?')) {
      return;
    }

    try {
      await fetch(`${API_BASE_URL}/api/video/${videoId}`, {
        method: 'DELETE'
      });
      loadData();
    } catch (err) {
      alert('Failed to delete video');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-gradient-to-br from-purple-900 to-blue-900 rounded-3xl p-8 max-w-4xl w-full mx-4">
          <div className="flex items-center justify-center gap-3">
            <RefreshCw className="w-8 h-8 text-white animate-spin" />
            <p className="text-white text-xl">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 overflow-y-auto p-4">
      <div className="bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 rounded-3xl p-8 max-w-6xl w-full my-8 border border-white/20">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white mb-2">Dashboard</h2>
            <p className="text-purple-200">Overview of your AI-generated videos</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-purple-300 text-2xl font-bold"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-xl p-4 mb-6">
            <p className="text-white">{error}</p>
          </div>
        )}

        {/* Stats Cards */}
        {stats && (
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
                  <Video className="w-6 h-6 text-white" />
                </div>
                <TrendingUp className="w-8 h-8 text-purple-300" />
              </div>
              <h3 className="text-white text-3xl font-bold mb-1">{stats.totalVideos}</h3>
              <p className="text-purple-200">Total Videos</p>
            </div>

            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <TrendingUp className="w-8 h-8 text-green-300" />
              </div>
              <h3 className="text-white text-3xl font-bold mb-1">{stats.completedVideos}</h3>
              <p className="text-purple-200">Completed</p>
            </div>

            <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <TrendingUp className="w-8 h-8 text-blue-300" />
              </div>
              <h3 className="text-white text-3xl font-bold mb-1">{stats.processingVideos}</h3>
              <p className="text-purple-200">Processing</p>
            </div>
          </div>
        )}

        {/* Videos List */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-white text-xl font-bold">Your Videos</h3>
            <button
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2 bg-white/20 rounded-lg hover:bg-white/30 transition-all"
            >
              <RefreshCw className="w-4 h-4 text-white" />
              <span className="text-white text-sm">Refresh</span>
            </button>
          </div>

          {videos.length === 0 ? (
            <div className="text-center py-12">
              <Video className="w-16 h-16 text-purple-300 mx-auto mb-4" />
              <p className="text-white text-lg mb-2">No videos yet</p>
              <p className="text-purple-200">Create your first AI-powered video!</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
              {videos.map((video) => (
                <div
                  key={video._id}
                  className="bg-white/10 rounded-xl p-4 hover:bg-white/15 transition-all border border-white/10"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-32 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex-shrink-0 flex items-center justify-center">
                      <Play className="w-8 h-8 text-white" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h4 className="text-white font-bold text-lg mb-1 truncate">
                        {video.title}
                      </h4>

                      <div className="flex flex-wrap items-center gap-3 mb-2">
                        <span className="text-purple-200 text-sm flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {video.duration}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded ${video.status === 'completed'
                            ? 'bg-green-500/20 text-green-300'
                            : 'bg-yellow-500/20 text-yellow-300'
                          }`}>
                          {video.status}
                        </span>
                      </div>

                      <p className="text-purple-300 text-sm truncate">
                        {video.originalInput}
                      </p>

                      <p className="text-purple-400 text-xs mt-1">
                        Created: {formatDate(video.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => deleteVideo(video._id)}
                        className="p-2 bg-red-500 hover:bg-red-600 rounded-lg transition-all"
                        title="Delete Video"
                      >
                        <Trash2 className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-center">
          <button
            onClick={onClose}
            className="px-8 py-3 bg-white/20 backdrop-blur-sm rounded-xl text-white font-bold hover:bg-white/30 transition-all border border-white/30"
          >
            Close Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;