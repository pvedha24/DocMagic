import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Bold, Italic, List, ListOrdered, Edit3, Eye, Undo, Redo } from 'lucide-react';

interface LetterPreviewProps {
  letter: any;
  onLetterChange?: (updatedLetter: any) => void; // Optional callback for parent component
}

export function LetterPreview({ letter, onLetterChange }: LetterPreviewProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [letterData, setLetterData] = useState(letter || {});
  const [history, setHistory] = useState([letter || {}]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [activeStyles, setActiveStyles] = useState({
    bold: false,
    italic: false,
    list: false
  });
  
  // Update internal state when props change
  useEffect(() => {
    if (letter) {
      setLetterData(letter);
      setHistory([letter]);
      setHistoryIndex(0);
    }
  }, [letter]);

  // Debug: Log the letter data
  console.log('Letter data:', letterData);

  if (!letter && !letterData) {
    return (
      <div className="p-8 max-w-[800px] mx-auto font-serif bg-white text-gray-900 relative border border-gray-300 rounded-lg shadow-sm">
        <div className="text-center text-gray-900 text-lg font-medium">
          No letter data available. Please generate a letter first.
        </div>
      </div>
    );
  }

  // Ensure letter has the expected structure with fallbacks
  const from = letterData.from || {};
  const to = letterData.to || {};
  const date = letterData.date || new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const subject = letterData.subject || "";
  const content = letterData.content || "";

  // Save to history for undo/redo
  const saveToHistory = useCallback((newData: any) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newData);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
    
    // Notify parent component of changes
    if (onLetterChange) {
      onLetterChange(newData);
    }
  }, [history, historyIndex, onLetterChange]);

  // Handle field updates
  const updateField = useCallback((path: string, value: string) => {
    const newData = { ...letterData };
    const pathArray = path.split('.');
    
    let current = newData;
    for (let i = 0; i < pathArray.length - 1; i++) {
      if (!current[pathArray[i]]) {
        current[pathArray[i]] = {};
      }
      current = current[pathArray[i]];
    }
    current[pathArray[pathArray.length - 1]] = value;
    
    setLetterData(newData);
    saveToHistory(newData);
  }, [letterData, saveToHistory]);

  // Undo/Redo functions
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prevData = history[historyIndex - 1];
      setLetterData(prevData);
      setHistoryIndex(historyIndex - 1);
      if (onLetterChange) {
        onLetterChange(prevData);
      }
    }
  }, [history, historyIndex, onLetterChange]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const nextData = history[historyIndex + 1];
      setLetterData(nextData);
      setHistoryIndex(historyIndex + 1);
      if (onLetterChange) {
        onLetterChange(nextData);
      }
    }
  }, [history, historyIndex, onLetterChange]);

  // Enhanced rich text formatting functions
  const formatText = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    setActiveStyles(prev => ({
      ...prev,
      [command]: document.queryCommandState(command)
    }));
  };

  const insertList = (ordered: boolean = false) => {
    const command = ordered ? 'insertOrderedList' : 'insertUnorderedList';
    document.execCommand(command, false, undefined);
    setActiveStyles(prev => ({
      ...prev,
      list: document.queryCommandState(command)
    }));
  };

  // Enhanced EditableField component
  const EditableField = ({ 
    value, 
    onChange, 
    className, 
    multiline = false, 
    placeholder,
    richText = false 
  }: {
    value: string;
    onChange: (value: string) => void;
    className?: string;
    multiline?: boolean;
    placeholder?: string;
    richText?: boolean;
  }) => {
    const contentRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (richText && isEditMode) {
        const handleSelectionChange = () => {
          setActiveStyles({
            bold: document.queryCommandState('bold'),
            italic: document.queryCommandState('italic'),
            list: document.queryCommandState('insertUnorderedList') || 
                  document.queryCommandState('insertOrderedList')
          });
        };

        document.addEventListener('selectionchange', handleSelectionChange);
        return () => document.removeEventListener('selectionchange', handleSelectionChange);
      }
    }, [richText, isEditMode]);

    const handleContentChange = (e: React.FormEvent<HTMLDivElement>) => {
      const target = e.currentTarget;
      const content = target.innerHTML;
      onChange(content);
    };

    if (!isEditMode) {
      if (richText) {
        return (
          <div 
            className={`${className} whitespace-pre-line leading-relaxed text-gray-900`}
            style={{ color: '#111827' }}
            dangerouslySetInnerHTML={{ 
              __html: (value || placeholder || 'No content')
            }}
          />
        );
      }
      return (
        <div 
          className={`${className} whitespace-pre-line text-gray-900`}
          style={{ color: '#111827' }}
        >
          {value || <span className="text-gray-500 italic">{placeholder}</span>}
        </div>
      );
    }

    if (richText) {
      return (
        <div className="relative">
          {/* Enhanced Rich Text Toolbar */}
          <div className="absolute -top-12 left-0 right-0 bg-white border border-gray-200 rounded-t-lg shadow-sm z-10">
            <div className="flex items-center gap-1 p-2">
              <button
                onClick={() => formatText('bold')}
                className={`p-1.5 rounded transition-colors ${
                  activeStyles.bold 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
                title="Bold"
                type="button"
              >
                <Bold size={14} />
              </button>
              <button
                onClick={() => formatText('italic')}
                className={`p-1.5 rounded transition-colors ${
                  activeStyles.italic 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
                title="Italic"
                type="button"
              >
                <Italic size={14} />
              </button>
              <div className="w-px h-4 bg-gray-300 mx-1" />
              <button
                onClick={() => insertList(false)}
                className={`p-1.5 rounded transition-colors ${
                  activeStyles.list 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
                title="Bullet List"
                type="button"
              >
                <List size={14} />
              </button>
              <button
                onClick={() => insertList(true)}
                className={`p-1.5 rounded transition-colors ${
                  activeStyles.list 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'hover:bg-gray-100 text-gray-700'
                }`}
                title="Numbered List"
                type="button"
              >
                <ListOrdered size={14} />
              </button>
              <div className="w-px h-4 bg-gray-300 mx-1" />
              <button
                onClick={undo}
                disabled={historyIndex === 0}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors disabled:opacity-50 text-gray-700"
                title="Undo"
                type="button"
              >
                <Undo size={14} />
              </button>
              <button
                onClick={redo}
                disabled={historyIndex === history.length - 1}
                className="p-1.5 hover:bg-gray-100 rounded transition-colors disabled:opacity-50 text-gray-700"
                title="Redo"
                type="button"
              >
                <Redo size={14} />
              </button>
            </div>
          </div>
          
          {/* Enhanced Editable Content */}
          <div
            ref={contentRef}
            contentEditable
            className={`${className} border-2 border-blue-200 bg-blue-50/50 focus:outline-none focus:border-blue-400 rounded p-2 min-h-32 leading-relaxed text-gray-900`}
            onInput={handleContentChange}
            dangerouslySetInnerHTML={{ __html: value }}
            style={{
              cursor: 'text',
              color: '#111827'
            }}
          />
        </div>
      );
    }

    if (multiline) {
      return (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${className} border-2 border-blue-200 bg-blue-50/50 focus:outline-none focus:border-blue-400 rounded p-1 resize-none text-gray-900`}
          style={{ color: '#111827' }}
          placeholder={placeholder}
          rows={Math.max(2, value.split('\n').length)}
        />
      );
    }

    return (
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${className} border-2 border-blue-200 bg-blue-50/50 focus:outline-none focus:border-blue-400 rounded px-1 text-gray-900`}
        style={{ color: '#111827' }}
        placeholder={placeholder}
      />
    );
  };

  return (
    <div className="relative">
      {/* Edit Mode Toggle */}
      <div className="absolute -top-12 right-0 z-20">
        <button
          onClick={() => setIsEditMode(!isEditMode)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
            isEditMode 
              ? 'bg-green-100 text-green-700 border border-green-200 hover:bg-green-200' 
              : 'bg-blue-100 text-blue-700 border border-blue-200 hover:bg-blue-200'
          }`}
          title={isEditMode ? 'Switch to Preview Mode' : 'Switch to Edit Mode'}
        >
          {isEditMode ? (
            <>
              <Eye size={14} />
              Preview
            </>
          ) : (
            <>
              <Edit3 size={14} />
              Edit
            </>
          )}
        </button>
      </div>

      {/* Status Indicator */}
      {isEditMode && (
        <div className="absolute -top-12 left-0 z-20">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-yellow-100 text-yellow-700 rounded-lg text-sm border border-yellow-200">
            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
            <span className="font-medium">Edit Mode</span>
          </div>
        </div>
      )}

      {/* Letter Content */}
      <div className="p-8 max-w-[800px] mx-auto font-serif bg-white text-gray-900 relative border border-gray-300 rounded-lg shadow-sm">

        {/* Sender Information */}
        <div className="mb-8">
          <EditableField
            value={from.name || ''}
            onChange={(value) => updateField('from.name', value)}
            className="mb-1 font-bold text-2xl text-gray-900"
            placeholder="Your Name"
          />
          <EditableField
            value={from.address || ''}
            onChange={(value) => updateField('from.address', value)}
            className="text-base text-gray-900"
            multiline
            placeholder="Your Address"
          />
        </div>
        
        {/* Date */}
        <div className="mb-8">
          <p className="mb-1 text-lg font-bold text-gray-900" style={{color: '#111827'}}>
            {date}
          </p>
        </div>
        
        {/* Recipient Information */}
        <div className="mb-8">
          <EditableField
            value={to.name || ''}
            onChange={(value) => updateField('to.name', value)}
            className="mb-1 font-bold text-xl text-gray-900"
            placeholder="Recipient Name"
          />
          <EditableField
            value={to.address || ''}
            onChange={(value) => updateField('to.address', value)}
            className="text-base text-gray-900"
            multiline
            placeholder="Recipient Address"
          />
        </div>
        
        {/* Subject Line */}
        <div className="mb-6">
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg text-gray-900" style={{color: '#111827'}}>Subject:</span>
            <EditableField
              value={subject || ''}
              onChange={(value) => updateField('subject', value)}
              className="font-bold flex-1 text-lg text-gray-900"
              placeholder="Letter Subject"
            />
          </div>
        </div>
        
        {/* Letter Content */}
        <div className="relative">
          <EditableField
            value={content || ''}
            onChange={(value) => updateField('content', value)}
            className="text-base leading-relaxed text-gray-900"
            richText
            placeholder="Letter content will appear here..."
          />
        </div>

        {/* Edit Mode Helper Text */}
        {isEditMode && (
          <div className="mt-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-700">
              💡 <strong>Editing Tips:</strong> Click on any text to edit it. Use the toolbar above the content area for formatting. Changes are automatically saved with undo/redo support.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}