import React from 'react';
import { useQuery } from 'react-query';
import { analyticsApi } from '../services/api';
import { ChartBarIcon, EyeIcon, CursorArrowRaysIcon, ClockIcon } from '@heroicons/react/24/outline';

const Analytics: React.FC = () => {
  const { data: dashboardData, isLoading } = useQuery('dashboard', () => analyticsApi.getDashboard());
  const { data: topData } = useQuery('topPerforming', () => analyticsApi.getTopPerforming());

  const dashboard = dashboardData?.data?.data;
  const topPerforming = topData?.data?.data;

  if (isLoading) {
    return <div className="text-center py-12 text-gray-500">Loading analytics...</div>;
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="mt-1 text-gray-600">
          Track your video performance and engagement
        </p>
      </div>

      {/* Engagement Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-lg">
              <EyeIcon className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Total Views</p>
              <p className="text-2xl font-bold">{dashboard?.engagement?.totalViews?.toLocaleString() || 0}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-lg">
              <CursorArrowRaysIcon className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Total Clicks</p>
              <p className="text-2xl font-bold">{dashboard?.engagement?.totalClicks?.toLocaleString() || 0}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-lg">
              <ClockIcon className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Watch Time</p>
              <p className="text-2xl font-bold">
                {Math.round((dashboard?.engagement?.totalWatchTime || 0) / 60)}m
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="p-3 bg-orange-100 rounded-lg">
              <ChartBarIcon className="w-6 h-6 text-orange-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Avg Watch %</p>
              <p className="text-2xl font-bold">
                {dashboard?.engagement?.avgWatchPercentage?.toFixed(0) || 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Top Performing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Top Campaigns</h3>
          {topPerforming?.topCampaigns?.length > 0 ? (
            <div className="space-y-4">
              {topPerforming.topCampaigns.map((campaign: any, index: number) => (
                <div key={campaign.id} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="w-6 h-6 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center text-sm font-medium mr-3">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-gray-900">{campaign.name}</p>
                      <p className="text-sm text-gray-500">{campaign.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{campaign.clickThroughs} clicks</p>
                    <p className="text-sm text-gray-500">{campaign.videosViewed} views</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No data yet</p>
          )}
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Top Videos</h3>
          {topPerforming?.topVideos?.length > 0 ? (
            <div className="space-y-4">
              {topPerforming.topVideos.map((video: any, index: number) => (
                <div key={video.id} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-medium mr-3">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-gray-900">{video.recipient?.email}</p>
                      <p className="text-sm text-gray-500">{video.campaign?.name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{video.clickCount} clicks</p>
                    <p className="text-sm text-gray-500">{video.viewCount} views</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No data yet</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
