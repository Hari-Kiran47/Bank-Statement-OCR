import React, { useCallback } from 'react';
import { UploadCloud, FileText, Image as ImageIcon } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, isLoading }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (isLoading) return;
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        onFileSelect(e.dataTransfer.files[0]);
      }
    },
    [onFileSelect, isLoading]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isLoading) return;
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 ease-in-out ${
        isLoading
          ? 'bg-gray-50 border-gray-300 opacity-50 cursor-not-allowed'
          : 'bg-white border-blue-300 hover:border-blue-500 hover:bg-blue-50 cursor-pointer shadow-sm hover:shadow-md'
      }`}
    >
      <input
        type="file"
        accept="image/*,application/pdf"
        onChange={handleChange}
        disabled={isLoading}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className={`p-4 rounded-full ${isLoading ? 'bg-gray-100' : 'bg-blue-100'}`}>
          <UploadCloud className={`w-8 h-8 ${isLoading ? 'text-gray-400' : 'text-blue-600'}`} />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {isLoading ? 'Analyzing Statement...' : 'Upload Bank Statement'}
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Drag & drop or click to select
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Supports PDF, JPG, PNG (Max 10MB)
          </p>
        </div>
        <div className="flex gap-3 text-xs text-gray-400 uppercase tracking-wider font-medium">
          <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> PDF</span>
          <span className="flex items-center gap-1"><ImageIcon className="w-3 h-3" /> Image</span>
        </div>
      </div>
    </div>
  );
};

export default FileUpload;
