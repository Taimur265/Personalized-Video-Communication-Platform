import React from 'react';
import { useQuery } from 'react-query';
import { templatesApi } from '../services/api';
import { PlusIcon, DocumentDuplicateIcon } from '@heroicons/react/24/outline';

const Templates: React.FC = () => {
  const { data, isLoading } = useQuery('templates', () => templatesApi.list());
  const templates = data?.data?.data || [];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Templates</h1>
          <p className="mt-1 text-gray-600">
            Manage video script templates
          </p>
        </div>
        <button className="btn-primary flex items-center">
          <PlusIcon className="w-5 h-5 mr-2" />
          New Template
        </button>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500">Loading...</div>
      ) : templates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template: any) => (
            <div key={template.id} className="card hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex items-start justify-between mb-4">
                <div className="p-2 bg-primary-100 rounded-lg">
                  <DocumentDuplicateIcon className="w-6 h-6 text-primary-600" />
                </div>
                <span className="text-xs text-gray-500">
                  {template.usageCount} uses
                </span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{template.name}</h3>
              <p className="text-sm text-gray-500 mb-3">{template.type}</p>
              {template.description && (
                <p className="text-sm text-gray-600 line-clamp-2">{template.description}</p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <DocumentDuplicateIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">No templates yet</p>
          <button className="btn-primary inline-flex items-center">
            <PlusIcon className="w-5 h-5 mr-2" />
            Create Template
          </button>
        </div>
      )}
    </div>
  );
};

export default Templates;
