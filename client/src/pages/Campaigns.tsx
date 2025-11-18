import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { campaignsApi } from '../services/api';
import { PlusIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const Campaigns: React.FC = () => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const { data, isLoading } = useQuery(
    ['campaigns', { status }],
    () => campaignsApi.list({ status: status || undefined })
  );

  const campaigns = data?.data?.data || [];

  const statusColors: Record<string, string> = {
    DRAFT: 'bg-gray-100 text-gray-800',
    SCHEDULED: 'bg-blue-100 text-blue-800',
    GENERATING: 'bg-yellow-100 text-yellow-800',
    READY: 'bg-green-100 text-green-800',
    SENDING: 'bg-purple-100 text-purple-800',
    COMPLETED: 'bg-green-100 text-green-800',
    PAUSED: 'bg-orange-100 text-orange-800',
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Campaigns</h1>
          <p className="mt-1 text-gray-600">
            Manage your personalized video campaigns
          </p>
        </div>
        <Link to="/campaigns/new" className="btn-primary flex items-center">
          <PlusIcon className="w-5 h-5 mr-2" />
          New Campaign
        </Link>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <MagnifyingGlassIcon className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search campaigns..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="input w-full sm:w-48"
          >
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="GENERATING">Generating</option>
            <option value="READY">Ready</option>
            <option value="SENDING">Sending</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      {/* Campaigns List */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Loading campaigns...</div>
      ) : campaigns.length > 0 ? (
        <div className="grid gap-4">
          {campaigns.map((campaign: any) => (
            <Link
              key={campaign.id}
              to={`/campaigns/${campaign.id}`}
              className="card hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {campaign.name}
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[campaign.status] || 'bg-gray-100 text-gray-800'}`}>
                      {campaign.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    {campaign.type} • {campaign._count?.recipients || 0} recipients
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {campaign.videosViewed || 0} views
                  </p>
                  <p className="text-xs text-gray-500">
                    {campaign.clickThroughs || 0} clicks
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">No campaigns found</p>
          <Link to="/campaigns/new" className="btn-primary inline-flex items-center">
            <PlusIcon className="w-5 h-5 mr-2" />
            Create your first campaign
          </Link>
        </div>
      )}
    </div>
  );
};

export default Campaigns;
