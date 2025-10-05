import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Loader, AlertTriangle, Code, MessageSquare, GitBranch, FileText } from 'lucide-react';
import type { ParsedAPIFile } from './APIUpload';

interface TestingDashboardProps {
  apiFile: ParsedAPIFile;
  onOpenChatbot: (testRunId: string) => void;
  onOpenGitHub: () => void;
  onProvideFeedback: () => void;
}

interface TestResult {
  id: string;
  type: string;
  status: 'running' | 'passed' | 'failed';
  total: number;
  passed: number;
  failed: number;
  issues: Issue[];
}

interface Issue {
  id: string;
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  codeSnippet: string;
  line: number;
}

const testTypes = [
  { name: 'Functional Tests', key: 'functional' },
  { name: 'Validation Tests', key: 'validation' },
  { name: 'Error Handling', key: 'error_handling' },
  { name: 'Performance Tests', key: 'performance' },
  { name: 'Security Tests', key: 'security' }
];

export default function TestingDashboard({ apiFile, onOpenChatbot, onOpenGitHub, onProvideFeedback }: TestingDashboardProps) {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [allTestsComplete, setAllTestsComplete] = useState(false);
  const [selectedTest, setSelectedTest] = useState<TestResult | null>(null);

  useEffect(() => {
    const initialResults: TestResult[] = testTypes.map(test => ({
      id: `test-${test.key}`,
      type: test.name,
      status: 'running',
      total: 0,
      passed: 0,
      failed: 0,
      issues: []
    }));
    setTestResults(initialResults);

    testTypes.forEach((test, index) => {
      setTimeout(() => {
        const total = Math.floor(Math.random() * 10) + 5;
        const failed = Math.random() > 0.7 ? Math.floor(Math.random() * 3) : 0;
        const passed = total - failed;

        const issues: Issue[] = failed > 0 ? Array.from({ length: failed }, (_, i) => ({
          id: `issue-${test.key}-${i}`,
          severity: i === 0 ? 'high' : 'medium',
          title: `${test.name} Issue ${i + 1}`,
          description: `The API endpoint failed ${test.key} validation. This could lead to unexpected behavior in production.`,
          codeSnippet: `// Endpoint: /api/users/${i + 1}\nfunction validateUser(data) {\n  // Missing validation for required field\n  return data.email !== undefined;\n}`,
          line: 42 + i
        })) : [];

        setTestResults(prev => prev.map(r =>
          r.id === `test-${test.key}`
            ? { ...r, status: failed > 0 ? 'failed' : 'passed', total, passed, failed, issues }
            : r
        ));

        if (index === testTypes.length - 1) {
          setTimeout(() => setAllTestsComplete(true), 500);
        }
      }, (index + 1) * 1500);
    });
  }, []);

  const totalTests = testResults.reduce((sum, r) => sum + r.total, 0);
  const totalPassed = testResults.reduce((sum, r) => sum + r.passed, 0);
  const totalFailed = testResults.reduce((sum, r) => sum + r.failed, 0);
  const hasFailures = totalFailed > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Code className="w-8 h-8 text-blue-600" />
              <span className="text-xl font-bold text-slate-900">APITest Pro</span>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => onOpenChatbot('current-test')}
                className="flex items-center space-x-2 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <MessageSquare className="w-5 h-5" />
                <span>Ask Chatbot</span>
              </button>
              <button
                onClick={onOpenGitHub}
                className="flex items-center space-x-2 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                <GitBranch className="w-5 h-5" />
                <span>GitHub</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">API Testing Dashboard</h1>
          <div className="flex items-center space-x-4 text-slate-600">
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5" />
              <span>{apiFile.fileName}</span>
            </div>
            <span>•</span>
            <span>{apiFile.specType} {apiFile.version}</span>
            <span>•</span>
            <span>{apiFile.endpoints} endpoints</span>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <StatCard
            title="Total Tests"
            value={totalTests}
            icon={<FileText className="w-6 h-6 text-blue-600" />}
            color="blue"
          />
          <StatCard
            title="Passed"
            value={totalPassed}
            icon={<CheckCircle className="w-6 h-6 text-green-600" />}
            color="green"
          />
          <StatCard
            title="Failed"
            value={totalFailed}
            icon={<XCircle className="w-6 h-6 text-red-600" />}
            color="red"
          />
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8">
          <h2 className="text-xl font-semibold text-slate-900 mb-4">Test Results</h2>
          <div className="space-y-4">
            {testResults.map(test => (
              <div
                key={test.id}
                className="border border-slate-200 rounded-lg p-4 hover:border-blue-300 transition cursor-pointer"
                onClick={() => setSelectedTest(test)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {test.status === 'running' && <Loader className="w-5 h-5 text-blue-600 animate-spin" />}
                    {test.status === 'passed' && <CheckCircle className="w-5 h-5 text-green-600" />}
                    {test.status === 'failed' && <XCircle className="w-5 h-5 text-red-600" />}
                    <span className="font-semibold text-slate-900">{test.type}</span>
                  </div>
                  <div className="flex items-center space-x-4 text-sm">
                    {test.status !== 'running' && (
                      <>
                        <span className="text-slate-600">
                          {test.passed}/{test.total} passed
                        </span>
                        {test.failed > 0 && (
                          <span className="text-red-600 font-medium">
                            {test.failed} failed
                          </span>
                        )}
                      </>
                    )}
                    {test.status === 'running' && (
                      <span className="text-blue-600">Running...</span>
                    )}
                  </div>
                </div>
                {test.failed > 0 && (
                  <div className="mt-2 text-sm text-slate-600">
                    Click to view {test.failed} issue{test.failed > 1 ? 's' : ''}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {selectedTest && selectedTest.issues.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-900">
                Issues Found: {selectedTest.type}
              </h2>
              <button
                onClick={() => setSelectedTest(null)}
                className="text-slate-600 hover:text-slate-900"
              >
                Close
              </button>
            </div>
            <div className="space-y-4">
              {selectedTest.issues.map(issue => (
                <div key={issue.id} className="border border-slate-200 rounded-lg p-4">
                  <div className="flex items-start space-x-3 mb-3">
                    <AlertTriangle className={`w-5 h-5 flex-shrink-0 ${
                      issue.severity === 'high' ? 'text-red-600' :
                      issue.severity === 'medium' ? 'text-yellow-600' : 'text-blue-600'
                    }`} />
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900 mb-1">{issue.title}</h3>
                      <p className="text-slate-600 text-sm mb-3">{issue.description}</p>
                      <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto">
                        <pre className="text-sm text-slate-100 font-mono">
                          <code>{issue.codeSnippet}</code>
                        </pre>
                      </div>
                      <p className="text-xs text-slate-500 mt-2">Line {issue.line}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {allTestsComplete && (
          <div className={`rounded-xl p-6 mb-8 ${
            hasFailures
              ? 'bg-yellow-50 border border-yellow-200'
              : 'bg-green-50 border border-green-200'
          }`}>
            <div className="flex items-start space-x-4">
              {hasFailures ? (
                <AlertTriangle className="w-6 h-6 text-yellow-600 flex-shrink-0" />
              ) : (
                <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
              )}
              <div className="flex-1">
                <h3 className={`font-semibold mb-2 ${
                  hasFailures ? 'text-yellow-900' : 'text-green-900'
                }`}>
                  {hasFailures ? 'Tests Complete - Issues Found' : 'All Tests Passed!'}
                </h3>
                <p className={`mb-4 ${
                  hasFailures ? 'text-yellow-800' : 'text-green-800'
                }`}>
                  {hasFailures
                    ? `Found ${totalFailed} issue${totalFailed > 1 ? 's' : ''} that need attention. Review the code snippets above and use our AI chatbot for guidance on fixing them.`
                    : 'Your API passed all tests! You can now push your changes to GitHub or provide feedback.'}
                </p>
                <div className="flex space-x-4">
                  {hasFailures && (
                    <button
                      onClick={() => onOpenChatbot('current-test')}
                      className="bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition flex items-center space-x-2"
                    >
                      <MessageSquare className="w-5 h-5" />
                      <span>Get Help from Chatbot</span>
                    </button>
                  )}
                  <button
                    onClick={onOpenGitHub}
                    className="bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition flex items-center space-x-2"
                  >
                    <GitBranch className="w-5 h-5" />
                    <span>Push to GitHub</span>
                  </button>
                  <button
                    onClick={onProvideFeedback}
                    className="bg-white text-slate-700 px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 transition"
                  >
                    Provide Feedback
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'red';
}

function StatCard({ title, value, icon, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200',
    green: 'bg-green-50 border-green-200',
    red: 'bg-red-50 border-red-200'
  };

  return (
    <div className={`${colorClasses[color]} border rounded-xl p-6`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-slate-600 text-sm mb-1">{title}</p>
          <p className="text-3xl font-bold text-slate-900">{value}</p>
        </div>
        {icon}
      </div>
    </div>
  );
}
