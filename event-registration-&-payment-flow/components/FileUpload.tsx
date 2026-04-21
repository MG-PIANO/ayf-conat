
import React, { useRef } from 'react';

interface FileUploadProps {
  label: string;
  description: string;
  onFileSelect: (file: File) => void;
  selectedFile?: File | null;
  accept?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({ label, description, onFileSelect, selectedFile, accept = "image/*,application/pdf" }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200 px-1">{label}</h3>
      <div 
        onClick={() => inputRef.current?.click()}
        className={`rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-4 border-2 border-dashed transition-all cursor-pointer ${
          selectedFile 
            ? 'border-secondary bg-secondary/5' 
            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/20 hover:bg-slate-100 dark:hover:bg-slate-800/30'
        }`}
      >
        <input 
          type="file" 
          ref={inputRef}
          className="hidden" 
          accept={accept}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFileSelect(file);
          }}
        />
        <div className={`w-14 h-14 rounded-full flex items-center justify-center ${selectedFile ? 'bg-secondary/10 text-secondary' : 'bg-primary/10 text-primary'}`}>
          <span className="material-symbols-rounded text-3xl">
            {selectedFile ? 'check_circle' : 'cloud_upload'}
          </span>
        </div>
        <div className="space-y-1">
          <p className="font-medium text-slate-800 dark:text-slate-200">
            {selectedFile ? selectedFile.name : 'Envoyez votre document'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
        <button className="bg-primary hover:bg-blue-600 text-white font-semibold py-2.5 px-6 rounded-xl transition-all shadow-lg shadow-primary/20">
          {selectedFile ? 'CHANGER DE FICHIER' : 'CHOISIR UN FICHIER'}
        </button>
        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">
          PDF, JPG, PNG • MAX 10MO
        </p>
      </div>
    </div>
  );
};

export default FileUpload;
