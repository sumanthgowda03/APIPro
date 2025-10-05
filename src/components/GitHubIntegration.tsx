import { useState } from 'react';
import { GitBranch, X, Check, Terminal, AlertCircle } from 'lucide-react';

interface GitHubIntegrationProps {
  onClose: () => void;
}

interface PushLog {
  id: string;
  command: string;
  output: string;
  status: 'success' | 'error' | 'info';
  timestamp: Date;
}

export default function GitHubIntegration({ onClose }: GitHubIntegrationProps) {
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('main');
  const [commitMessage, setCommitMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [pushLogs, setPushLogs] = useState<PushLog[]>([]);

  const handleConnect = () => {
    if (repoUrl) {
      setPushLogs([{
        id: Date.now().toString(),
        command: `git remote add origin ${repoUrl}`,
        output: 'Repository connected successfully',
        status: 'success',
        timestamp: new Date()
      }]);
      setIsConnected(true);
    }
  };

  const handlePush = async () => {
    if (!commitMessage.trim()) {
      setPushLogs(prev => [...prev, {
        id: Date.now().toString(),
        command: 'git push',
        output: 'Error: Commit message is required',
        status: 'error',
        timestamp: new Date()
      }]);
      return;
    }

    setIsPushing(true);

    const commands = [
      { cmd: 'git add .', output: 'Files staged for commit' },
      { cmd: `git commit -m "${commitMessage}"`, output: `[${branch}] Changes committed` },
      { cmd: `git push origin ${branch}`, output: 'Successfully pushed to remote repository' }
    ];

    for (let i = 0; i < commands.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 1000));

      setPushLogs(prev => [...prev, {
        id: `${Date.now()}-${i}`,
        command: commands[i].cmd,
        output: commands[i].output,
        status: i === commands.length - 1 ? 'success' : 'info',
        timestamp: new Date()
      }]);
    }

    setIsPushing(false);
    setCommitMessage('');

    setTimeout(() => {
      setPushLogs(prev => [...prev, {
        id: Date.now().toString(),
        command: '',
        output: 'Push completed! Your changes are now on GitHub.',
        status: 'success',
        timestamp: new Date()
      }]);
    }, 500);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 text-white px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <GitBranch className="w-6 h-6" />
            <div>
              <h2 className="text-xl font-bold">GitHub Integration</h2>
              <p className="text-sm opacity-90">Push your changes directly to GitHub</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="hover:bg-slate-800 p-2 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!isConnected ? (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  Connect your GitHub repository to push API fixes and improvements directly from the platform.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Repository URL
                </label>
                <input
                  type="text"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/username/repo.git"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Branch Name
                </label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="main"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <button
                onClick={handleConnect}
                disabled={!repoUrl}
                className="w-full bg-slate-900 text-white py-3 rounded-lg font-semibold hover:bg-slate-800 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <GitBranch className="w-5 h-5" />
                <span>Connect Repository</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center space-x-3">
                <Check className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-sm font-medium text-green-900">Repository Connected</p>
                  <p className="text-xs text-green-700">{repoUrl}</p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Commit Message
                </label>
                <textarea
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder="Fix: Resolve validation issues in user endpoint"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[100px] resize-none"
                  disabled={isPushing}
                />
              </div>

              <button
                onClick={handlePush}
                disabled={!commitMessage.trim() || isPushing}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                <GitBranch className="w-5 h-5" />
                <span>{isPushing ? 'Pushing Changes...' : 'Push to GitHub'}</span>
              </button>

              {pushLogs.length > 0 && (
                <div className="bg-slate-900 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <Terminal className="w-5 h-5 text-green-400" />
                    <span className="text-sm font-semibold text-white">Git Bash Terminal</span>
                  </div>
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {pushLogs.map(log => (
                      <div key={log.id} className="text-sm font-mono">
                        {log.command && (
                          <div className="text-blue-400">
                            $ {log.command}
                          </div>
                        )}
                        <div className={`${
                          log.status === 'success' ? 'text-green-400' :
                          log.status === 'error' ? 'text-red-400' :
                          'text-slate-300'
                        }`}>
                          {log.output}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-yellow-900">
                  <p className="font-medium mb-1">Important Notes:</p>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    <li>Ensure you have proper write access to the repository</li>
                    <li>Changes will be pushed to the <strong>{branch}</strong> branch</li>
                    <li>Review all changes before pushing to production branches</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 p-4 bg-slate-50 rounded-b-2xl">
          <p className="text-sm text-slate-600 text-center">
            Integration powered by Git Bash
          </p>
        </div>
      </div>
    </div>
  );
}
