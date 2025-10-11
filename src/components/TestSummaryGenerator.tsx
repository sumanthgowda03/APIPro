import React, { useState } from 'react';
import { FileText, Download, Share, TrendingUp, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

// --- Type Definitions (FIXED to include 'scenario') ---

interface TestCase {
    id: string;
    name: string;
    description: string;
    scenario: string; // <-- FIX: Added the missing scenario property
    method: string;
    endpoint: string;
    category: 'positive' | 'negative' | 'boundary' | 'security' | 'performance';
    priority: 'high' | 'medium' | 'low';
    expectedStatus: number;
    testData: any;
    tags: string[];
}

interface TestResult {
    id: string;
    testCase: TestCase;
    status: 'passed' | 'failed' | 'skipped';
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

interface Props {
    testResults: TestResult[];
    apiSpec: any;
}

const TestSummaryGenerator: React.FC<Props> = ({ testResults, apiSpec }) => {
    const [summaryType, setSummaryType] = useState<'executive' | 'technical' | 'detailed'>('detailed');

    // Helper function to safely stringify and format test data for markdown code blocks
    const formatTestData = (data: any): string => {
        if (!data) return 'No Request Body/Query Data (e.g., GET/DELETE)';
        try {
            // Check if data is empty for non-POST/PUT requests
            if (Object.keys(data).length === 0 && (typeof data === 'object' && data !== null)) return 'No Request Body/Query Data (e.g., GET/DELETE)';
            return JSON.stringify(data, null, 4);
        } catch (e) {
            return 'Unserializable Data';
        }
    };
    
    // Helper function to generate the Executive Summary block
    const generateExecutiveSummaryBlock = (passRate: number, totalTests: number, passedTests: number, failedTests: number, avgDuration: number, criticalIssues: any, failedTestsByCategory: any): string => {
        return `# 📄 API Testing Executive Summary

## Overall Health Score: ${passRate >= 90 ? '🟢 Excellent' : passRate >= 70 ? '🟡 Good' : '🔴 Needs Attention'} (${passRate}%)

### Key Findings
Your API testing suite ran **${totalTests} tests** with a **${passRate}% success rate**. ${
  passRate >= 90 
    ? 'Your API is performing exceptionally well with minimal issues detected.'
    : passRate >= 70
    ? 'Your API shows good performance but has some areas that need attention.'
    : 'Your API has significant issues that require immediate attention.'
}

### Performance Overview
- **Average Response Time**: ${avgDuration}ms ${avgDuration < 500 ? '(Excellent)' : avgDuration < 1000 ? '(Good)' : '(Needs Improvement)'}
- **Tests Passed**: ${passedTests} out of ${totalTests}
- **Critical Issues**: ${criticalIssues.length} ${criticalIssues.length === 0 ? '✅' : '⚠️'}

### Business Impact
${passRate >= 90 
  ? '✅ **Low Risk**: Your API is ready for production with minimal concerns.'
  : passRate >= 70
  ? '⚠️ **Medium Risk**: Address failing tests before production deployment.'
  : '🚨 **High Risk**: Significant issues detected that could impact user experience.'
}

### Immediate Actions Required
${failedTests === 0 
  ? '• Continue monitoring and maintain current quality standards\n• Consider adding more edge case testing'
  : `• Fix ${failedTests} failing tests immediately\n• Focus on ${Object.keys(failedTestsByCategory)[0] || 'validation'} issues first\n• Review error handling and data validation`
}

### Next Steps
1. ${failedTests > 0 ? 'Address critical failures' : 'Expand test coverage'}
2. ${avgDuration > 1000 ? 'Optimize API performance' : 'Implement continuous monitoring'}
3. ${criticalIssues.length > 0 ? 'Review security vulnerabilities' : 'Add security testing scenarios'}`;
    };

    const generatePlainEnglishSummary = (): string => {
        // --- Input Validation and Base Calculations (Fixes TS errors) ---
        if (!testResults || testResults.length === 0) {
            return "Test results are not available. Please run the tests first.";
        }

        const totalTests = testResults.length;
        const passedTests = testResults.filter(r => r.status === 'passed').length;
        const failedTests = testResults.filter(r => r.status === 'failed').length;
        const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;
        
        // FIX: Explicitly type 'sum' as number
        const totalDurationMs = testResults.reduce((sum: number, r) => sum + r.duration, 0);
        const avgDuration = totalTests > 0 ? Math.round(totalDurationMs / totalTests) : 0;

        const failedTestsByCategory = testResults
            .filter(r => r.status === 'failed')
            .reduce((acc, r) => {
                const category = r.testCase.category;
                acc[category] = (acc[category] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

        const criticalIssues = testResults.filter(r => 
            r.status === 'failed' && 
            (r.testCase.category === 'security' || r.testCase.priority === 'high')
        );
        
        const executiveBlock = generateExecutiveSummaryBlock(passRate, totalTests, passedTests, failedTests, avgDuration, criticalIssues, failedTestsByCategory);

        // --- Executive Summary Output ---
        if (summaryType === 'executive') {
            return executiveBlock;
        }

        // --- Technical Report Output ---
        if (summaryType === 'technical') {
            return `# Technical API Test Report

## Test Execution Summary
- **Total Test Cases**: ${totalTests}
- **Execution Time**: ${Math.round(totalDurationMs / 1000)}s
- **Pass Rate**: ${passRate}% (${passedTests}/${totalTests})
- **API Endpoints Tested**: ${new Set(testResults.map(r => r.testCase.endpoint)).size}

## Test Categories Breakdown
${Object.entries(
    testResults.reduce((acc, r) => {
        const category = r.testCase.category;
        if (!acc[category]) acc[category] = { total: 0, passed: 0, failed: 0 };
        acc[category].total++;
        if (r.status === 'passed') acc[category].passed++;
        if (r.status === 'failed') acc[category].failed++;
        return acc;
    }, {} as Record<string, any>)
).map(([category, stats]) => 
    `- **${category.charAt(0).toUpperCase() + category.slice(1)}**: ${stats.passed}/${stats.total} passed (${Math.round(stats.passed/stats.total*100)}%)`
).join('\n')}

## Performance Metrics
- **Average Response Time**: ${avgDuration}ms
- **Fastest Response**: ${Math.min(...testResults.map(r => r.duration))}ms
- **Slowest Response**: ${Math.max(...testResults.map(r => r.duration))}ms
- **Timeout Failures**: ${testResults.filter(r => r.duration > 5000).length}

## Failed Tests Analysis
${failedTests === 0 ? 'No failed tests detected. ✅' : 
    testResults.filter(r => r.status === 'failed').map(r => 
        `- **${r.testCase.name}**: ${r.error || 'Assertion failure'}`
    ).join('\n')
}
`; // Shortened technical report for focus, as the Detailed Analysis is the main goal.
        }

        // --- DETAILED ANALYSIS (PROFESSIONAL 3-4 PAGE REPORT) OUTPUT ---
        return `# 📋 Comprehensive API Test Analysis Report

${executiveBlock}

---

## 📊 Test Execution Totals & Metrics

| Metric | Value |
| :--- | :--- |
| **Total Test Cases Run** | **${totalTests}** |
| **Tests Passed** | **${passedTests}** |
| **Tests Failed** | **${failedTests}** |
| **Success Rate** | **${passRate}%** |
| **Total Duration** | ${Math.round(totalDurationMs / 1000)} seconds |
| **Average Test Duration** | ${avgDuration}ms |

---

## 🚨 Detailed Test Results: Failures (Focus for Immediate Action)

${failedTests === 0 ? '### All tests passed! The system shows a high level of resilience. ✅' : testResults.filter(r => r.status === 'failed').map(r => {
  const failureInterpretation = r.testCase.category === 'negative'
      ? `Interpretation: This **${r.testCase.category.toUpperCase()}** test was designed to ensure the API properly rejects bad or missing data. The failure indicates the system either accepted invalid input or failed to return the expected error code of ${r.testCase.expectedStatus}.`
      : r.testCase.category === 'security'
      ? `Interpretation: This **${r.testCase.category.toUpperCase()}** test indicates a potential vulnerability. The system was expected to block unauthorized access with a ${r.testCase.expectedStatus} status but failed one or more security assertions.`
      : r.testCase.category === 'performance'
      ? `Interpretation: This **${r.testCase.category.toUpperCase()}** test failed because the API response time of ${r.duration}ms exceeded the critical threshold (usually 2000ms). The API endpoint requires immediate optimization.`
      : r.testCase.category === 'boundary'
      ? `Interpretation: This **${r.testCase.category.toUpperCase()}** test failed to return the required ${r.testCase.expectedStatus} when searching for a non-existent resource, potentially indicating broken routing or error handling logic.`
      : `Interpretation: This **${r.testCase.category.toUpperCase()}** test failed its core success check. The API call did not return the expected status of ${r.testCase.expectedStatus}, suggesting a severe bug or environmental issue.`;

  return `### ❌ ${r.testCase.name} (Test ID: ${r.id})
- **Test Description**: ${r.testCase.description}
- **Scenario**: ${r.testCase.scenario}

| Detail | Value |
| :--- | :--- |
| **Endpoint Tested** | \`${r.testCase.method} ${r.testCase.endpoint}\` |
| **Category / Priority** | ${r.testCase.category.toUpperCase()} / **${r.testCase.priority.toUpperCase()}** |
| **Actual Status Received** | **${r.response?.status || 'No HTTP Status Received'}** (Expected: ${r.testCase.expectedStatus}) |
| **Duration** | ${r.duration}ms |
| **Tags** | ${r.testCase.tags.join(', ')} |

#### 📝 Failure Interpretation:
${failureInterpretation}

#### 🛑 Failing Input Data (The exact payload that caused the failure):
\`\`\`json
${formatTestData(r.testCase.testData)}
\`\`\`

#### 📊 Failed Assertions Breakdown:
- **High-Level Error**: ${r.error || 'Assertion failures detected in response validation.'}
- **Failed Conditions**:
${r.assertions.filter((a: any) => !a.passed).map((a: any) => `  * **Failed Condition**: \`${a.description}\``).join('\n')}
`;
}).join('\n\n---\n\n')}

---

## 🟢 Detailed Test Results: Successes (Baseline for Valid Operations)

${passedTests === 0 ? '### No tests passed. Review configuration or API health.' : testResults.filter(r => r.status === 'passed').map(r => {
    const successInterpretation = r.testCase.category === 'positive'
        ? `Interpretation: This **${r.testCase.category.toUpperCase()}** test successfully validated the core functionality of this endpoint, proving the API correctly processed the provided data and returned the expected ${r.testCase.expectedStatus} status.`
        : r.testCase.category === 'security'
        ? `Interpretation: This **${r.testCase.category.toUpperCase()}** test successfully confirmed that when proper authorization is provided, the request is processed correctly and access is granted.`
        : r.testCase.category === 'performance'
        ? `Interpretation: This **${r.testCase.category.toUpperCase()}** test passed, confirming the response time (${r.duration}ms) is well within acceptable performance limits.`
        : `Interpretation: This **${r.testCase.category.toUpperCase()}** test passed all assertions, confirming that the system behaves as expected under this specific, non-standard condition (e.g., proper creation/retrieval of resources).`;

    return `### ✅ ${r.testCase.name} (Test ID: ${r.id})
- **Test Description**: ${r.testCase.description}
- **Scenario**: ${r.testCase.scenario}

| Detail | Value |
| :--- | :--- |
| **Endpoint Tested** | \`${r.testCase.method} ${r.testCase.endpoint}\` |
| **Category** | ${r.testCase.category.toUpperCase()} |
| **Actual Status Received** | **${r.response?.status || r.testCase.expectedStatus}** |
| **Duration** | ${r.duration}ms |
| **Tags** | ${r.testCase.tags.join(', ')} |

#### 🏅 Success Interpretation:
${successInterpretation}

#### 📥 Successful Input Data (The payload that resulted in success):
\`\`\`json
${formatTestData(r.testCase.testData)}
\`\`\`

#### 🏅 Assertions Passed:
${r.assertions.map((a: any) => `* \`${a.description}\``).join('\n')}
`;
}).join('\n\n---\n\n')}

---

## 📈 API Endpoint Health Analysis

${Array.from(new Set(testResults.map(r => r.testCase.endpoint))).map(endpoint => {
    const endpointTests = testResults.filter(r => r.testCase.endpoint === endpoint);
    const endpointPassed = endpointTests.filter(r => r.status === 'passed').length;
    // Fix: Explicitly type 'sum' as number in this local reduce too
    const avgResponseTime = Math.round(endpointTests.reduce((sum: number, r) => sum + r.duration, 0) / endpointTests.length);
    const endpointFailed = endpointTests.length - endpointPassed;
    
    return `### 🔗 ${endpoint}
- **Status**: ${endpointPassed === endpointTests.length ? '✅ Healthy' : '⚠️ Issues Detected'}
- **Test Count**: ${endpointTests.length} tests run (${endpointPassed} Passed / ${endpointFailed} Failed)
- **Avg. Response Time**: ${avgResponseTime}ms
- **Methods Tested**: ${Array.from(new Set(endpointTests.map(r => r.testCase.method))).join(', ')}
`;
}).join('\n\n')}

---

## ✨ Quality & Strategic Recommendations

### Quality Metrics
| Metric | Value |
| :--- | :--- |
| **Test Coverage (Endpoints)** | ${totalTests > 0 && Object.keys(apiSpec?.paths || {}).length > 0 ? Math.round((new Set(testResults.map(r => r.testCase.endpoint)).size / Object.keys(apiSpec.paths).length) * 100) : 0}% of API endpoints |
| **Assertion Success Rate** | ${testResults.reduce((sum: number, r) => sum + r.assertions.length, 0) > 0 ? Math.round(testResults.reduce((sum: number, r) => sum + r.assertions.filter((a: any) => a.passed).length, 0) / testResults.reduce((sum: number, r) => sum + r.assertions.length, 0) * 100) : 0}% |
| **Performance Score** | ${avgDuration < 500 ? 'A (Excellent)' : avgDuration < 1000 ? 'B (Good)' : avgDuration < 2000 ? 'C (Needs Improvement)' : 'D (Poor)'} |

### Action Plan
1. **Immediate Actions (High Priority)**:
   - Fix all reported failures in the Security and High-Priority categories (${criticalIssues.length} issues).
   - Use the **Failing Input Data** sections above to reproduce and debug errors quickly.
2. **Short-term Improvements (Next Sprint)**:
   - Enhance logging for endpoints showing poor average response times (${avgDuration > 1000 ? 'Optimize Performance' : 'N/A'}).
   - Add specialized edge case scenarios to boundary testing.
3. **Long-term Strategy**:
   - Aim for 100% endpoint test coverage.
   - Integrate automated contract testing into the CI/CD pipeline.
   - Review and update all performance assertions (2000ms threshold) for critical user journeys.`;
    };

    const downloadSummary = () => {
        const summary = generatePlainEnglishSummary();
        const blob = new Blob([summary], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `api-test-report-${summaryType}-${new Date().toISOString().split('T')[0]}.md`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const shareSummary = async () => {
        const summary = generatePlainEnglishSummary();
        if (navigator.share) {
            await navigator.share({
                title: 'API Test Summary',
                text: summary
            });
        } else {
            // Fallback for environments without navigator.share
            navigator.clipboard.writeText(summary).then(() => {
                console.log('Summary copied to clipboard!');
            }).catch(err => {
                console.error('Could not copy summary to clipboard:', err);
            });
        }
    };

    if (testResults.length === 0) {
        return (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Test Results</h3>
                <p className="text-gray-600">Run some tests first to generate a comprehensive summary.</p>
            </div>
        );
    }

    const totalTests = testResults.length;
    const passedTests = testResults.filter(r => r.status === 'passed').length;
    const failedTests = testResults.filter(r => r.status === 'failed').length;
    const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;
    
    const totalDurationMs = testResults.reduce((sum: number, r) => sum + r.duration, 0);
    const avgDuration = totalTests > 0 ? Math.round(totalDurationMs / totalTests) : 0;


    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900">Test Summary Generator</h3>
                    <div className="flex items-center space-x-3">
                        <select
                            value={summaryType}
                            onChange={(e) => setSummaryType(e.target.value as any)}
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-indigo-500 focus:border-indigo-500"
                        >
                            <option value="detailed">Detailed Analysis (Verbose)</option>
                            <option value="executive">Executive Summary</option>
                            <option value="technical">Technical Report</option>
                        </select>
                        <button
                            onClick={downloadSummary}
                            className="flex items-center px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
                        >
                            <Download className="w-4 h-4 mr-2" />
                            Download (.md)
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

                {/* Quick Stats */}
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
                        <div className="text-2xl font-bold text-purple-600">
                            {avgDuration}ms
                        </div>
                        <div className="text-sm text-gray-600">Avg Response</div>
                    </div>
                </div>
            </div>

            {/* Generated Summary */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">
                    {summaryType === 'executive' ? 'Executive Summary' : 
                     summaryType === 'technical' ? 'Technical Report' : 
                     'Detailed Analysis Report (Includes Data & Failures)'}
                </h4>
                <div className="prose max-w-none">
                    <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-lg overflow-x-auto">
                        {generatePlainEnglishSummary()}
                    </pre>
                </div>
            </div>
        </div>
    );
};

export default TestSummaryGenerator;
