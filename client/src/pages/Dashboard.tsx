import React from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { analyticsApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';
import {
  VideoCameraIcon,
  UserGroupIcon,
  EyeIcon,
  CursorArrowRaysIcon,
  PlusIcon,
} from '@heroicons/react/24/outline';

const Dashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { data, isLoading } = useQuery('dashboard', () => analyticsApi.getDashboard());

  const dashboardData = data?.data?.data;

  const stats = [
    {
      name: 'Total Campaigns',
      value: dashboardData?.summary?.totalCampaigns || 0,
      icon: VideoCameraIcon,
      color: 'bg-blue-500',
    },
    {
      name: 'Total Recipients',
      value: dashboardData?.summary?.totalRecipients || 0,
      icon: UserGroupIcon,
      color: 'bg-green-500',
    },
    {
      name: 'Total Views',
      value: dashboardData?.engagement?.totalViews || 0,
      icon: EyeIcon,
      color: 'bg-purple-500',
    },
    {
      name: 'Total Clicks',
      value: dashboardData?.engagement?.totalClicks || 0,
      icon: CursorArrowRaysIcon,
      color: 'bg-orange-500',
    },
  ];

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.firstName}!
        </h1>
        <p className="mt-1 text-gray-600">
          Here's what's happening with your personalized videos.
        </p>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <Link
          to="/campaigns/new"
          className="inline-flex items-center btn-primary"
        >
          <PlusIcon className="w-5 h-5 mr-2" />
          Create New Campaign
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => (
          <div key={stat.name} className="card">
            <div className="flex items-center">
              <div className={`p-3 rounded-lg ${stat.color}`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {isLoading ? '...' : stat.value.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Video Quota */}
      <div className="card mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Video Usage</h3>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-600">
            {dashboardData?.summary?.videosUsed || 0} of {dashboardData?.summary?.videoQuota || 0} videos used
          </span>
          <span className="text-sm font-medium text-gray-900">
            {dashboardData?.summary?.videoQuota > 0
              ? Math.round((dashboardData?.summary?.videosUsed / dashboardData?.summary?.videoQuota) * 100)
              : 0}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-primary-600 h-2 rounded-full"
            style={{
              width: `${
                dashboardData?.summary?.videoQuota > 0
                  ? (dashboardData?.summary?.videosUsed / dashboardData?.summary?.videoQuota) * 100
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      {/* Recent Campaigns */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Recent Campaigns</h3>
          <Link to="/campaigns" className="text-sm text-primary-600 hover:text-primary-500">
            View all
          </Link>
        </div>

        {isLoading ? (
          <p className="text-gray-500">Loading...</p>
        ) : dashboardData?.recentCampaigns?.length > 0 ? (
          <div className="space-y-4">
            {dashboardData.recentCampaigns.map((campaign: any) => (
              <Link
                key={campaign.id}
                to={`/campaigns/${campaign.id}`}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div>
                  <p className="font-medium text-gray-900">{campaign.name}</p>
                  <p className="text-sm text-gray-500">{campaign.type}</p>
                </div>
                <div className="text-right">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    campaign.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                    campaign.status === 'SENDING' ? 'bg-blue-100 text-blue-800' :
                    campaign.status === 'DRAFT' ? 'bg-gray-100 text-gray-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {campaign.status}
                  </span>
                  <p className="text-sm text-gray-500 mt-1">
                    {campaign.videosViewed} views
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No campaigns yet. Create your first campaign to get started!</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
