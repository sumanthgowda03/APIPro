import React, { useMemo } from 'react';
import { FileText, Download, TrendingUp, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

// --- Type Definitions (Must match the data structure used by TestRunner) ---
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

interface ApiSpec { 
    info: { title: string }; 
    paths: Record<string, any>; 
}

interface Props { 
    testResults: TestResult[]; 
    apiSpec: ApiSpec | null; 
}

const TestSummaryGenerator: React.FC<Props> = ({ testResults, apiSpec }) => {
    
    // --- Core Calculations (Memoized for efficiency) ---
    const {
        totalTests, passedTests, failedTests, passRate, totalDurationMs, avgDuration,
        criticalIssues, totalEndpoints
    } = useMemo(() => {
        const totalTests = testResults.length;
        const passedTests = testResults.filter(r => r.status === 'passed').length;
        const failedTests = testResults.filter(r => r.status === 'failed').length;
        const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;
        const totalDurationMs = testResults.reduce((sum: number, r) => sum + r.duration, 0);
        const avgDuration = totalTests > 0 ? Math.round(totalDurationMs / totalTests) : 0;
        const totalEndpoints = apiSpec?.paths ? Object.keys(apiSpec.paths).length : 0;

        const criticalIssues = testResults.filter(r =>
            r.status === 'failed' &&
            (r.testCase.category === 'security' || r.testCase.priority === 'high')
        );

        return {
            totalTests, passedTests, failedTests, passRate, totalDurationMs, avgDuration,
            criticalIssues, totalEndpoints
        };
    }, [testResults, apiSpec]);

    // --- Helper Functions ---
    const formatTestData = (data: any): string => {
        if (!data) return 'No Request Body/Query Data (e.g., GET/DELETE)';
        try {
            if (Object.keys(data).length === 0 && (typeof data === 'object' && data !== null)) return 'No Request Body/Query Data (e.g., GET/DELETE)';
            return JSON.stringify(data, null, 4);
        } catch (e) {
            return 'Unserializable Data';
        }
    };

    // ----------------------------------------------------------------------
    // --- REPORT 1: API Specification & Export Summary (The File Report) ---
    // ----------------------------------------------------------------------
    const generateTestSpecificationReport = (): string => {
        const totalGenerated = testResults.length; 
        const endpointsWithTests = new Set(testResults.map(r => r.testCase.endpoint)).size;

        return `# 📝 API Specification & Export Summary (Planning Report)

## 📑 API Specification Overview (The File)

This section reports on the definition and intended coverage derived directly from the **OpenAPI/Swagger file** provided.

| Metric | Value |
| :--- | :--- |
| **API Title** | ${apiSpec?.info?.title || 'Unknown API'} |
| **Total Endpoints Defined in Spec** | **${totalEndpoints}** |
| **Endpoints Covered by Generated Tests** | ${endpointsWithTests} |
| **Total Test Cases Generated** | **${totalGenerated}** |

---

## 💾 Test Suite Export Capability

The generated test cases can be exported for execution in external environments like Postman/Newman, ensuring portability and continuous integration support.

- **Export Format**: Postman Collection (v2.1) / Newman compatible JSON.
- **Export Status**: **Ready for Export.**
- **Integration Note**: The export contains **${totalGenerated}** structured test requests and assertions.

---

## 🔬 Breakdown of Test Intent (Planning Phase)
${Array.from(new Set(testResults.map(r => r.testCase.category))).map(category => {
    const count = testResults.filter(r => r.testCase.category === category).length;
    return `- **${category.charAt(0).toUpperCase() + category.slice(1)}**: ${count} planned tests`;
}).join('\n')}
`;
    };

    // ----------------------------------------------------------------------
    // --- REPORT 2: Detailed Execution Report (The Live Test Report) ---
    // ----------------------------------------------------------------------
    const generateExecutionReport = (): string => {
        const executiveSummary = `# 📄 Test Execution Health Check

## Overall Health Score: ${passRate >= 90 ? '🟢 Excellent' : passRate >= 70 ? '🟡 Good' : '🔴 Needs Attention'} (${passRate}%)

### Performance Overview
- **Average Response Time**: ${avgDuration}ms ${avgDuration < 500 ? '(Excellent)' : avgDuration < 1000 ? '(Good)' : '(Needs Improvement)'}
- **Tests Passed**: ${passedTests} out of ${totalTests}
- **Critical Issues (High Priority/Security Failures)**: ${criticalIssues.length} ${criticalIssues.length === 0 ? '✅' : '⚠️'}
`;

        // --- DYNAMIC FAILURE ANALYSIS ---
        const failureAnalysis = failedTests === 0 
            ? '### All high-priority tests passed! The system shows a high level of resilience. ✅' 
            : testResults.filter(r => r.status === 'failed').map(r => {
                const actualStatus = r.response?.status || 'N/A';
                const expectedStatus = r.testCase.expectedStatus;
                let failureContext;
                let suggestedCause;

                if (r.error) {
                    // Scenario 1: Network/System Error
                    failureContext = `**NETWORK/SYSTEM ERROR:** The test was terminated before an API response was received. Error: \`${r.error}\``;
                    suggestedCause = 'Check that the API server is running, the Base URL is correct, and network access is not blocked (e.g., by CORS or firewall). This is NOT an API logical error.';
                } else if (actualStatus !== expectedStatus) {
                    // Scenario 2: HTTP Status Code Mismatch
                    failureContext = `The API returned status **${actualStatus}**, but the test expected **${expectedStatus}**. This is a direct failure of the primary test objective.`;
                    suggestedCause = r.testCase.category === 'negative' 
                        ? `The server failed to enforce validation, likely returning a 200 or 500 when the negative case expected ${expectedStatus}.`
                        : r.testCase.category === 'security'
                        ? 'The security policy was bypassed (e.g., returned 200 instead of 401/403).'
                        : 'A fault in the endpoint routing or business logic for a successful transaction.';
                } else {
                    // Scenario 3: Assertion Failure (Status is OK, but body/logic is wrong)
                    failureContext = `The API returned the correct status code (${expectedStatus}), but failed internal validation of the response body or headers.`;
                    suggestedCause = 'The API response body or headers do not conform to the expected schema or business logic output (e.g., missing a required field or providing a null value).';
                }

                return `### ❌ FAILED: ${r.testCase.name}
- **Endpoint Tested**: \`${r.testCase.method} ${r.testCase.endpoint}\`
- **Scenario**: ${r.testCase.scenario}
- **Category / Priority**: ${r.testCase.category.toUpperCase()} / **${r.testCase.priority.toUpperCase()}**

#### 🛑 Summary of Failure (Why it failed):
${failureContext}
The issue is likely related to: **${suggestedCause}**

| Detail | Value |
| :--- | :--- |
| **Actual Status Received** | **${actualStatus}** (Expected: ${expectedStatus}) |
| **Duration** | ${r.duration}ms |

- **Failing Assertions**:
${r.assertions.filter((a: any) => !a.passed).map((a: any) => `  * **Failed Condition**: \`${a.description}\` (Error: ${a.error || 'N/A'})`).join('\n')}

---
`
        }).join('\n');

        // --- DYNAMIC SUCCESS ANALYSIS ---
        const successAnalysis = passedTests === 0
            ? '### No tests passed. Review API configuration and base URL.'
            : testResults.filter(r => r.status === 'passed').map(r => {
                const actualStatus = r.response?.status || r.testCase.expectedStatus;

                return `### ✅ PASSED: ${r.testCase.name}
- **Endpoint Tested**: \`${r.testCase.method} ${r.testCase.endpoint}\`
- **Scenario**: ${r.testCase.scenario}
- **Category / Priority**: ${r.testCase.category.toUpperCase()} / **${r.testCase.priority.toUpperCase()}**

#### 🟢 Summary of Success (Why it passed):
The test passed because the API successfully processed the request, returned the **expected status code of ${actualStatus}**, and **${r.assertions.length} checks** on the response body/headers were validated. This confirms the API is compliant with the expected **${r.testCase.category}** flow for this scenario.

| Detail | Value |
| :--- | :--- |
| **Actual Status Received** | **${actualStatus}** |
| **Duration** | ${r.duration}ms |

- **Assertions Passed**: ${r.assertions.length} checks successfully validated.

---
`;
            }).join('\n');


        return `${executiveSummary}

---

## 📊 Execution Totals & Quality Metrics

| Metric | Value |
| :--- | :--- |
| **Total Test Cases Run** | **${totalTests}** |
| **Tests Passed** | **${passedTests}** |
| **Tests Failed** | **${failedTests}** |
| **Success Rate** | **${passRate}%** |
| **Total Duration** | ${Math.round(totalDurationMs / 1000)} seconds |

---

## 🚨 Detailed Failure Analysis (Live URL Failures)

${failureAnalysis}

---

## 🟢 Detailed Success Analysis (Live URL Successes)

${successAnalysis}

---

## ✨ Strategic Action Plan
1. **Immediate Action (Priority 1)**: Focus on fixing all ${failedTests} failed tests, starting with the **${criticalIssues.length} Critical Issues** (High Priority/Security).
2. **Performance Review**: Optimize endpoints with an average response time over 1000ms.
`;
    };

    // --- Combined Download Handler ---
    
    const generateCombinedReport = () => {
        const specificationReport = generateTestSpecificationReport();
        const executionReport = generateExecutionReport();
        
        return `# 📝 Unified API Testing Report
        
## 1. API Specification and Export Status
${specificationReport}

---

## 2. Live Test Execution Results
${executionReport}

---
        `;
    };

    const downloadSummary = () => {
        const summary = generateCombinedReport();
        const filename = `api-report-combined-${new Date().toISOString().split('T')[0]}.md`;
        const blob = new Blob([summary], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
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
                            Download Combined (.md)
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

                {/* Quick Stats Block (Unchanged) */}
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

            {/* --- REPORT BLOCK 1: Specification/Export Summary --- */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-2">
                    1. API Specification and Export Status (Planning Phase)
                </h4>
                <div className="prose max-w-none">
                    <pre className="whitespace-pre-wrap text-sm text-gray-700 bg-gray-50 p-4 rounded-lg overflow-x-auto">
                        {generateTestSpecificationReport()}
                    </pre>
                </div>
            </div>

            {/* --- REPORT BLOCK 2: Execution Summary (Now with enhanced pass/fail explanations) --- */}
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