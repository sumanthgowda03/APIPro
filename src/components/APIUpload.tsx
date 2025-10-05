import { useState } from 'react';
import { Upload, FileCode, CheckCircle, AlertCircle, Loader } from 'lucide-react';

interface APIUploadProps {
  onUploadComplete: (file: ParsedAPIFile) => void;
}

export interface ParsedAPIFile {
  fileName: string;
  specType: string;
  version: string;
  endpoints: number;
  content: any;
}

export default function APIUpload({ onUploadComplete }: APIUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState('');

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    handleFileSelection(droppedFile);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFileSelection(selectedFile);
    }
  };

  const handleFileSelection = (selectedFile: File) => {
    setError('');

    const validExtensions = ['.json', '.yaml', '.yml'];
    const fileExtension = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();

    if (!validExtensions.includes(fileExtension)) {
      setError('Please upload a valid API specification file (.json, .yaml, .yml)');
      return;
    }

    setFile(selectedFile);
  };

  const handleConfirm = async () => {
    if (!file) return;

    setParsing(true);
    setError('');

    setTimeout(() => {
      const mockParsedData: ParsedAPIFile = {
        fileName: file.name,
        specType: file.name.endsWith('.json') ? 'OpenAPI' : 'Swagger',
        version: '3.0.0',
        endpoints: Math.floor(Math.random() * 20) + 5,
        content: { mock: 'data' }
      };

      setParsing(false);
      onUploadComplete(mockParsedData);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Upload API Specification</h2>
          <p className="text-slate-600">
            Upload your Swagger or OpenAPI specification file to begin automated testing.
          </p>
        </div>

        {!file ? (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-12 text-center transition ${
              isDragging
                ? 'border-blue-500 bg-blue-50'
                : 'border-slate-300 hover:border-blue-400'
            }`}
          >
            <Upload className={`w-16 h-16 mx-auto mb-4 ${isDragging ? 'text-blue-500' : 'text-slate-400'}`} />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              Drop your API file here
            </h3>
            <p className="text-slate-600 mb-4">or</p>
            <label className="inline-block">
              <input
                type="file"
                className="hidden"
                accept=".json,.yaml,.yml"
                onChange={handleFileInput}
              />
              <span className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition cursor-pointer inline-block">
                Browse Files
              </span>
            </label>
            <p className="text-sm text-slate-500 mt-4">
              Supported formats: JSON, YAML (.json, .yaml, .yml)
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="border border-slate-200 rounded-xl p-6">
              <div className="flex items-start space-x-4">
                <FileCode className="w-12 h-12 text-blue-600 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <h4 className="text-lg font-semibold text-slate-900 mb-1 truncate">
                    {file.name}
                  </h4>
                  <p className="text-sm text-slate-600">
                    Size: {(file.size / 1024).toFixed(2)} KB
                  </p>
                  <p className="text-sm text-slate-600">
                    Type: {file.type || 'API Specification'}
                  </p>
                </div>
                <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0" />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center space-x-2">
                <AlertCircle className="w-5 h-5" />
                <span>{error}</span>
              </div>
            )}

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                <strong>Next Steps:</strong> Once you confirm, we'll parse your API specification
                and run comprehensive tests including functional, validation, security, performance,
                and error handling checks.
              </p>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => {
                  setFile(null);
                  setError('');
                }}
                className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-lg font-semibold hover:bg-slate-200 transition"
              >
                Choose Different File
              </button>
              <button
                onClick={handleConfirm}
                disabled={parsing}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {parsing ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    <span>Parsing...</span>
                  </>
                ) : (
                  <span>Confirm & Start Testing</span>
                )}
              </button>
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-center space-x-2">
          <div className="flex space-x-2">
            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
          </div>
          <span className="text-sm text-slate-600">Step 3 of 3</span>
        </div>
      </div>
    </div>
  );
}
