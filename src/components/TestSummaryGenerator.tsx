import React, { useMemo } from 'react';
import { FileText, Download, TrendingUp, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

// --- Type Definitions (Aligned with TestRunner and Requirements) ---
interface TestCase {
  id: string;
  name: string;
  description: string;
  scenario: string;
  method: string;
  endpoint: string;
  category: 'positive' | 'negative' | 'boundary' | 'security' | 'performance';
  priority: 'high' | 'medium' | 'low';
  expectedStatus: number;
  testData: any;
  tags: string[];
  assertions: string[];
}

interface TestResult {
  id: string;
  testCase: TestCase;
  status: 'passed' | 'failed' | 'skipped' | 'running';
  duration: number;
  response?: {
    status: number;
    body: any;
    headers: Record<string, string>;
  };
  error?: string;
  assertions: {
    description: string;
    passed: boolean;
    error?: string;
  }[];
}

interface ApiSpec {
  info: { title: string };
  paths: Record<string, any>;
  components?: { schemas?: Record<string, any> };
}

interface Props {
  testResults: TestResult[];
  apiSpec: ApiSpec | null;
}

const TestSummaryGenerator: React.FC<Props> = ({ testResults, apiSpec }) => {
  // --- Core Calculations (Memoized for efficiency) ---
  const {
    totalTests,
    passedTests,
    failedTests,
    passRate,
    totalDurationMs,
    avgDuration,
    criticalIssues,
    totalEndpoints,
    endpointsCovered,
    categoriesCovered,
    methodsCovered,
    securityFailures,
    performanceIssues,
  } = useMemo(() => {
    const totalTests = testResults.length;
    const passedTests = testResults.filter((r) => r.status === 'passed').length;
    const failedTests = testResults.filter((r) => r.status === 'failed').length;
    const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;
    const totalDurationMs = testResults.reduce((sum: number, r) => sum + r.duration, 0);
    const avgDuration = totalTests > 0 ? Math.round(totalDurationMs / totalTests) : 0;
    const totalEndpoints = apiSpec?.paths ? Object.keys(apiSpec.paths).length : 0;
    const endpointsCovered = new Set(testResults.map((r) => r.testCase.endpoint)).size;
    const categoriesCovered = Array.from(new Set(testResults.map((r) => r.testCase.category)));
    const methodsCovered = Array.from(new Set(testResults.map((r) => r.testCase.method.toUpperCase())));

    const criticalIssues = testResults.filter(
      (r) => r.status === 'failed' && (r.testCase.category === 'security' || r.testCase.priority === 'high')
    );
    const securityFailures = testResults.filter(
      (r) => r.status === 'failed' && r.testCase.category === 'security'
    );
    const performanceIssues = testResults.filter(
      (r) => r.testCase.category === 'performance' && r.status === 'failed'
    );

    return {
      totalTests,
      passedTests,
      failedTests,
      passRate,
      totalDurationMs,
      avgDuration,
      criticalIssues,
      totalEndpoints,
      endpointsCovered,
      categoriesCovered,
      methodsCovered,
      securityFailures,
      performanceIssues,
    };
  }, [testResults, apiSpec]);

  // --- Helper Functions ---
  const formatTestData = (data: any): string => {
    if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
      return 'No Request Body/Query Data (e.g., GET/DELETE)';
    }
    try {
      return JSON.stringify(data, null, 4);
    } catch (e) {
      return 'Unserializable Data';
    }
  };

  // --- REPORT 1: API Specification & Export Summary ---
  const generateTestSpecificationReport = (): string => {
    const supportedMethods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
    const methodsInSpec = apiSpec?.paths
      ? Array.from(
          new Set(
            Object.values(apiSpec.paths).flatMap((path: any) =>
              Object.keys(path).filter((method) => supportedMethods.includes(method.toLowerCase()))
            )
          )
        ).map((m) => m.toUpperCase())
      : [];

    return `# 📝 API Specification & Export Summary

## 📑 API Specification Overview
This section provides details about the API specification and test coverage based on the OpenAPI/Swagger file provided.

| Metric | Value |
| --- | --- |
| **API Title** | ${apiSpec?.info?.title || 'Unknown API'} |
| **Total Endpoints Defined in Spec** | **${totalEndpoints}** |
| **Endpoints Covered by Tests** | **${endpointsCovered}** (${Math.round(
      (endpointsCovered / (totalEndpoints || 1)) * 100
    )}% coverage) |
| **Total Test Cases Generated** | **${totalTests}** |
| **HTTP Methods Covered** | ${methodsCovered.join(', ') || 'None'} |
| **HTTP Methods in Spec** | ${methodsInSpec.join(', ') || 'None'} |
| **Test Categories** | ${categoriesCovered.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).join(', ')} |

### Test Category Breakdown
${categoriesCovered
      .map((category) => {
        const count = testResults.filter((r) => r.testCase.category === category).length;
        return `- **${category.charAt(0).toUpperCase() + category.slice(1)}**: ${count} test(s)`;
      })
      .join('\n')}

### Schema Usage
- **Schemas Processed**: ${
      apiSpec?.components?.schemas ? Object.keys(apiSpec.components.schemas).length : 0
    }
- **Test Data Generation**: Automated based on schema properties (string, integer, boolean) with fallback to examples or default values.

## 💾 Test Suite Export Capability
The test suite is compatible with Postman/Newman for automated execution in CI/CD pipelines.

- **Export Format**: Postman Collection (v2.1.0)
- **Export Status**: Ready for export with **${totalTests}** test cases
- **Variable Support**: Includes \`baseUrl\` variable for environment flexibility
`;
  };

 // --- REPORT 2: Detailed Execution Report ---
const generateExecutionReport = (): string => {
  const healthScore =
    passRate >= 90 ? '🟢 Excellent' : passRate >= 70 ? '🟡 Good' : '🔴 Needs Attention';

  const executiveSummary = `# 📄 Test Execution Health Check

## Overall Health Score: ${healthScore} (${passRate}%)

### Performance Overview
- **Average Response Time**: ${avgDuration}ms ${
    avgDuration < 500 ? '(Excellent)' : avgDuration < 1000 ? '(Good)' : '(Needs Improvement)'
  }
- **Tests Passed**: ${passedTests} of ${totalTests}
- **Tests Failed**: ${failedTests}
- **Security Failures**: ${securityFailures.length} ${securityFailures.length === 0 ? '✅' : '⚠️'}
- **Performance Issues**: ${performanceIssues.length} ${performanceIssues.length === 0 ? '✅' : '⚠️'}
- **Critical Issues (High Priority/Security)**: ${criticalIssues.length} ${
    criticalIssues.length === 0 ? '✅' : '⚠️'
  }

### Execution Metrics
| Metric | Value |
| --- | --- |
| **Total Test Cases Run** | **${totalTests}** |
| **Tests Passed** | **${passedTests}** |
| **Tests Failed** | **${failedTests}** |
| **Success Rate** | **${passRate}%** |
| **Total Duration** | ${Math.round(totalDurationMs / 1000)} seconds |
| **Average Response Time** | ${avgDuration}ms |
`;

  // --- Failure Analysis ---
  const failureAnalysis = failedTests === 0
    ? '### ✅ No Failures Detected\nAll tests passed successfully, indicating strong API reliability across tested scenarios.'
    : testResults
        .filter((r) => r.status === 'failed')
        .map((r) => {
          const actualStatus = r.response?.status || 'N/A';
          const expectedStatus = r.testCase.expectedStatus;
          let failureContext = '';
          let suggestedCause = '';

          if (r.error) {
            failureContext = `**Network/System Error**: Test terminated due to: \`${r.error}\``;
            suggestedCause =
              'Verify API server availability, correct Base URL, and network connectivity (e.g., CORS, firewall).';
          } else if (actualStatus !== expectedStatus) {
            failureContext = `**Status Mismatch**: Received **${actualStatus}**, expected **${expectedStatus}**.`;
            suggestedCause =
              r.testCase.category === 'negative'
                ? `Server failed to validate input, returning ${actualStatus} instead of ${expectedStatus}.`
                : r.testCase.category === 'security'
                ? `Security policy bypassed (e.g., returned ${actualStatus} instead of 401).`
                : r.testCase.category === 'boundary'
                ? `Resource handling error (e.g., expected 404 for non-existent resource).`
                : 'Endpoint routing or business logic error.';
          } else {
            failureContext = `**Assertion Failure**: Correct status (${expectedStatus}) received, but response body/headers failed validation.`;
            suggestedCause =
              'Response body or headers do not match expected schema (e.g., missing fields, invalid values).';
          }

          return `### ❌ FAILED: ${r.testCase.name}
- **Endpoint**: \`${r.testCase.method} ${r.testCase.endpoint}\`
- **Scenario**: ${r.testCase.scenario}
- **Category / Priority**: ${r.testCase.category.toUpperCase()} / ${r.testCase.priority.toUpperCase()}
- **Test Data**: \`\`\`json\n${formatTestData(r.testCase.testData)}\n\`\`\`

#### Failure Details
${failureContext}
**Suggested Cause**: ${suggestedCause}

| Detail | Value |
| --- | --- |
| **Actual Status** | **${actualStatus}** (Expected: ${expectedStatus}) |
| **Duration** | ${r.duration}ms |
| **Response Headers** | ${
            r.response?.headers
              ? Object.entries(r.response.headers)
                  .map(([key, value]) => `${key}: ${value}`)
                  .join(', ')
              : 'N/A'
          } |

#### Failing Assertions
${r.assertions
  .filter((a) => !a.passed)
  .map((a) => `- **${a.description}**${a.error ? `: ${a.error}` : ''}`)
  .join('\n') || '- None'}
`;
        })
        .join('\n\n');

  // --- Success Analysis ---
  const successAnalysis = passedTests === 0
    ? '### ⚠️ No Tests Passed\nReview API configuration, base URL, and test case definitions.'
    : testResults
        .filter((r) => r.status === 'passed')
        .map((r) => {
          const actualStatus = r.response?.status || r.testCase.expectedStatus;

          return `### ✅ PASSED: ${r.testCase.name}
- **Endpoint**: \`${r.testCase.method} ${r.testCase.endpoint}\`
- **Scenario**: ${r.testCase.scenario}
- **Category / Priority**: ${r.testCase.category.toUpperCase()} / ${r.testCase.priority.toUpperCase()}
- **Test Data**: \`\`\`json\n${formatTestData(r.testCase.testData)}\n\`\`\`

#### Success Details
The test passed as the API returned the expected status **${actualStatus}** and passed all **${r.assertions.length}** assertions, confirming compliance with the **${r.testCase.category}** scenario.

| Detail | Value |
| --- | --- |
| **Status** | **${actualStatus}** |
| **Duration** | ${r.duration}ms |
| **Response Headers** | ${
            r.response?.headers
              ? Object.entries(r.response.headers)
                  .map(([key, value]) => `${key}: ${value}`)
                  .join(', ')
              : 'N/A'
          } |

#### Assertions Passed
${r.assertions.map((a) => `- ${a.description}`).join('\n') || '- None'}
`;
        })
        .join('\n\n');

  // --- Strategic Action Plan ---
  const actionPlan = `## ✨ Strategic Action Plan
1. **Critical Issues**: Address **${criticalIssues.length}** critical failures (security/high-priority) immediately.
2. **Security**: Investigate **${securityFailures.length}** security test failures to ensure authentication mechanisms (e.g., 401 with www-authenticate header) are enforced.
3. **Performance**: Optimize **${performanceIssues.length}** endpoints failing performance tests (response time > 2000ms).
4. **Validation**: Fix **${testResults.filter(
    (r) => r.status === 'failed' && r.testCase.category === 'negative'
  ).length}** negative test failures to ensure proper input validation (400 responses).
5. **Coverage**: Increase test coverage for **${(totalEndpoints ?? 0) - (endpointsCovered ?? 0)}** untested endpoints.
6. **CI/CD**: Integrate tests into CI/CD pipeline via Newman export and verify /api/cicd/trigger endpoint functionality.
`;

  return `${executiveSummary}\n\n## 🚨 Failure Analysis\n\n${failureAnalysis}\n\n## 🟢 Success Analysis\n\n${successAnalysis}\n\n${actionPlan}`;
};
  // --- Combined Download Handler ---
  const generateCombinedReport = (): string => {
    return `# 📝 Unified API Testing Report

## 1. API Specification and Export Status
${generateTestSpecificationReport()}

## 2. Live Test Execution Results
${generateExecutionReport()}
`;
  };

  const downloadSummary = () => {
    const summary = generateCombinedReport();
    const filename = `api-test-report-${new Date().toISOString().split('T')[0]}.md`;
    const blob = new Blob([summary], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Render: No Test Results ---
  if (testResults.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
        <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Test Results</h3>
        <p className="text-gray-600">Run tests to generate a comprehensive summary report.</p>
      </div>
    );
  }

  // --- Render: Test Results Available ---
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Unified Test Summary Dashboard</h3>
          <div className="flex items-center space-x-3">
            <button
              onClick={downloadSummary}
              className="flex items-center px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Report (.md)
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm"
            >
              <FileText className="w-4 h-4 mr-2" />
              Print/Save as PDF
            </button>
          </div>
        </div>

        {/* Quick Stats Block */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-green-600">{passedTests}</div>
            <div className="text-sm text-gray-600">Passed</div>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <AlertTriangle className="w-8 h-8 text-red-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-red-600">{failedTests}</div>
            <div className="text-sm text-gray-600">Failed</div>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <TrendingUp className="w-8 h-8 text-blue-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-blue-600">{passRate}%</div>
            <div className="text-sm text-gray-600">Success Rate</div>
          </div>
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <Clock className="w-8 h-8 text-purple-600 mx-auto mb-2" />
            <div className="text-2xl font-bold text-purple-600">{avgDuration}ms</div>
            <div className="text-sm text-gray-600">Avg Response</div>
          </div>
        </div>
      </div>

      {/* Report Block 1: Specification/Export Summary */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h4 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-2">
          1. API Specification and Export Status
        </h4>
        <div className="prose max-w-none">
          <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-lg overflow-x-auto">
            {generateTestSpecificationReport()}
          </pre>
        </div>
      </div>

      {/* Report Block 2: Execution Summary */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h4 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-2">
          2. Live Test Execution Results
        </h4>
        <div className="prose max-w-none">
          <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-lg overflow-x-auto">
            {generateExecutionReport()}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default TestSummaryGenerator;