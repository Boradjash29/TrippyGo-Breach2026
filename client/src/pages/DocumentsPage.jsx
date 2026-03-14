import React, { useState, useEffect } from 'react';
import { FileText, Download, Trash2, Eye, Plus, Upload, Filter } from 'lucide-react';
import API from '../services/api';

const DocumentsPage = () => {
  const [documents, setDocuments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const res = await API.get('/documents');
        setDocuments(res.data);
      } catch (err) {
        console.error('Docs error:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchDocs();
  }, []);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div className="mb-10">
        <h1 className="text-4xl font-extrabold text-primary tracking-tight">Vault</h1>
        <p className="text-neutral-500 mt-1 font-medium">Securely store and manage your travel documents</p>
      </div>
        <button className="bg-primary hover:bg-neutral-600 text-white font-bold py-2.5 px-6 rounded-[14px] transition-all shadow-lg shadow-surface active:scale-[0.98] flex items-center gap-2">
          <Upload size={18} />
          Upload New
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {documents.map((doc) => (
          <div key={doc.id} className="group bg-background border border-divider p-6 rounded-[24px] hover:border-primary hover:shadow-subtle transition-all duration-300">
            <div className="flex items-start justify-between mb-4">
              <div className="bg-surface p-3 rounded-2xl text-primary shadow-sm border border-divider/50">
                <FileText size={28} />
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button className="p-2 text-neutral-400 hover:text-primary hover:bg-surface rounded-lg"><Eye size={18} /></button>
                 <button className="p-2 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={18} /></button>
              </div>
            </div>

            <h3 className="text-lg font-bold text-primary truncate mb-1">{doc.originalName || doc.name}</h3>
            <p className="text-[11px] text-neutral-400 font-bold uppercase tracking-widest mb-4">
              {doc.type || doc.mimeType?.split('/')[1] || 'FILE'} • {doc.size}
            </p>

            <div className="flex items-center justify-between pt-4 border-t border-divider/50">
              <span className="text-[10px] font-bold pb-0.5 border-b-2 border-accent text-accent uppercase tracking-widest">Verified</span>
              <button 
                onClick={() => window.open(`http://localhost:5000${doc.filePath}`, '_blank')}
                className="flex items-center gap-2 text-xs font-bold text-primary hover:text-accent transition-colors"
              >
                <Download size={14} />
                Download
              </button>
            </div>
          </div>
        ))}

        {documents.length === 0 && !isLoading && (
          <div className="col-span-full py-24 text-center bg-surface/20 rounded-[32px] border border-dashed border-divider">
            <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-divider">
              <Plus className="text-secondary" size={24} />
            </div>
            <h2 className="text-xl font-bold text-primary">No documents uploaded</h2>
            <p className="text-neutral-500 max-w-xs mx-auto mt-2 font-medium">Upload your travel documents for easy access anywhere.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentsPage;
