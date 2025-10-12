import React, { useState, useRef, useEffect } from 'react';
import { Terminal, GitBranch } from 'lucide-react'; // Removed Play since we're dropping Jenkins-specific icon

interface Command {
  id: string;
  input: string;
  output: string;
  timestamp: Date;
  type: 'success' | 'error' | 'info';
}

const GitTerminal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [commands, setCommands] = useState<Command[]>([
    {
      id: '1',
      input: 'git status',
      output: `On branch master
Your branch is up to date with 'origin/master'.

No commits yet
working tree clean`,
      timestamp: new Date(Date.now() - 60000),
      type: 'info'
    }
  ]);
  const [currentInput, setCurrentInput] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isExecuting, setIsExecuting] = useState(false);
  const terminalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [commands]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const executeCommand = async (input: string) => {
    const trimmedInput = input.trim();
    if (!trimmedInput) return;

    setCommandHistory(prev => [...prev, trimmedInput]);
    setHistoryIndex(-1);

    const newCommand: Command = {
      id: Date.now().toString(),
      input: trimmedInput,
      output: '',
      timestamp: new Date(),
      type: 'info'
    };

    setCommands(prev => [...prev, newCommand]);
    setCurrentInput('');
    setIsExecuting(true);

    try {
      if (trimmedInput.toLowerCase().startsWith('docker ') || trimmedInput.toLowerCase().startsWith('compose ')) {
        const dockerCommand = trimmedInput.toLowerCase().startsWith('compose ') 
          ? `docker-compose ${trimmedInput.slice(8)}` 
          : trimmedInput;
        
        const response = await fetch('/api/docker/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: dockerCommand }),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        newCommand.output = data.output || 'Docker command executed!';
        newCommand.type = data.success ? 'success' : 'error';
      } else {
        const response = await fetch('/api/git/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: trimmedInput }),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        newCommand.output = data.output || 'No output received.';
        newCommand.type = data.success ? 'success' : 'error';
      }
    } catch (error) {
      console.error('Error executing command:', error);
      newCommand.output = `Error: Failed to execute command. ${error instanceof Error ? error.message : 'Unknown error'}. Ensure backend is running and configured for Git/Docker.`;
      newCommand.type = 'error';
    } finally {
      setIsExecuting(false);
    }

    setCommands(prev => {
      const updated = [...prev];
      const lastIndex = updated.length - 1;
      updated[lastIndex] = newCommand;
      return updated;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      executeCommand(currentInput);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setCurrentInput(commandHistory[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex !== -1) {
        const newIndex = historyIndex + 1;
        if (newIndex >= commandHistory.length) {
          setHistoryIndex(-1);
          setCurrentInput('');
        } else {
          setHistoryIndex(newIndex);
          setCurrentInput(commandHistory[newIndex]);
        }
      }
    }
  };

  const quickCommands = [
    { label: 'Status', command: 'git status' },
    { label: 'Add All', command: 'git add .' },
    { label: 'Commit', command: 'git commit -m "Update API tests"' },
    { label: 'Push', command: 'git push' },
    { label: 'Pull', command: 'git pull' },
    { label: 'Log', command: 'git log --oneline' },
    { label: 'Docker Build', command: 'docker build -t my-api .' },
    { label: 'Compose Up', command: 'docker-compose up -d' },
    { label: 'Compose Down', command: 'docker-compose down' },
  ];

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 left-6 w-14 h-14 bg-gray-900 text-white rounded-full shadow-lg hover:bg-gray-800 transition-all duration-200 flex items-center justify-center z-40"
      >
        <Terminal className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 left-6 w-[600px] h-[500px] bg-gray-900 text-green-400 rounded-xl shadow-2xl border border-gray-700 flex flex-col z-50 font-mono">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-700 bg-gray-800 rounded-t-xl">
        <div className="flex items-center space-x-2">
          <Terminal className="w-5 h-5" />
          <span className="text-sm font-semibold text-white">Git & Docker Terminal</span>
          <GitBranch className="w-4 h-4 text-blue-400" />
          <span className="text-xs text-blue-400">master</span>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="text-gray-400 hover:text-white transition-colors"
        >
          ×
        </button>
      </div>

      {/* Quick Commands */}
      <div className="p-2 border-b border-gray-700 bg-gray-800">
        <div className="flex flex-wrap gap-1">
          {quickCommands.map((cmd, index) => (
            <button
              key={index}
              onClick={() => executeCommand(cmd.command)}
              disabled={isExecuting}
              className="px-2 py-1 text-xs bg-gray-700 text-gray-300 rounded hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {cmd.label}
            </button>
          ))}
        </div>
      </div>

      {/* Terminal Output */}
      <div ref={terminalRef} className="flex-1 overflow-y-auto p-3 space-y-2 text-sm">
        {commands.map((command) => (
          <div key={command.id} className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-blue-400">user@api-testing:</span>
              <span className="text-yellow-400">~/project$</span>
              <span className="text-white">{command.input}</span>
            </div>
            {command.output && (
              <pre className={`whitespace-pre-wrap ml-4 ${
                command.type === 'error' ? 'text-red-400' :
                command.type === 'success' ? 'text-green-400' :
                'text-gray-300'
              }`}>
                {command.output}
              </pre>
            )}
          </div>
        ))}
        {isExecuting && (
          <div className="ml-4 text-gray-500">
            Executing... (This may take a moment)
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 border-t border-gray-700 bg-gray-800">
        <div className="flex items-center space-x-2">
          <span className="text-blue-400">user@api-testing:</span>
          <span className="text-yellow-400">~/project$</span>
          <input
            ref={inputRef}
            type="text"
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isExecuting}
            className="flex-1 bg-transparent text-white outline-none disabled:opacity-50"
            placeholder={isExecuting ? "Executing..." : "Enter git or docker command..."}
          />
        </div>
      </div>
    </div>
  );
};

export default GitTerminal;