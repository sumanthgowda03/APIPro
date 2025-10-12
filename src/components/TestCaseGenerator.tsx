import React, { useState } from 'react';
import { Wand2, Settings, RefreshCw } from 'lucide-react';
import { ApiSpec, TestCase } from '../App';

interface Props {
  apiSpec: ApiSpec;
  onTestCasesGenerated: (testCases: TestCase[]) => void;
}

const TestCaseGenerator: React.FC<Props> = ({ apiSpec, onTestCasesGenerated }) => {
  const [generating, setGenerating] = useState(false);
  const [settings, setSettings] = useState({
    includePositive: true,
    includeNegative: true,
    includeBoundary: true,
    includeSecurity: false,
    includePerformance: false,
    maxTestsPerEndpoint: 5,
    generateEdgeCases: true,
  });

  const generateTestCases = async () => {
    setGenerating(true);
    
    // Simulate AI generation delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const testCases: TestCase[] = [];
    let testId = 1;

    Object.entries(apiSpec.paths).forEach(([path, pathItem]) => {
      Object.entries(pathItem).forEach(([method, operation]: [string, any]) => {
        if (!['get', 'post', 'put', 'patch', 'delete'].includes(method)) return;

        // Determine status codes from the API spec
        const successCode = Object.keys(operation.responses || {}).find(code => code.startsWith('2')) || '200';
        const badRequestCode = Object.keys(operation.responses || {}).find(code => code === '400' || code === '422') || '400';
        const notFoundCode = Object.keys(operation.responses || {}).find(code => code === '404') || '404';
        const unauthorizedCode = Object.keys(operation.responses || {}).find(code => code === '401' || code === '403') || '401';

        // Generate positive test cases
        if (settings.includePositive) {
          const testData = ['post', 'put', 'patch'].includes(method) ? generateValidTestData(operation, apiSpec) : null;
          testCases.push({
            id: `test-${testId++}`,
            name: `${method.toUpperCase()} ${path} - Success Case`,
            description: `Verify successful ${method.toUpperCase()} request to ${path}`,
            category: 'positive',
            method: method.toUpperCase(),
            endpoint: path,
            scenario: `Should return success when making valid ${method.toUpperCase()} request`,
            expectedStatus: parseInt(successCode),
            testData,
            assertions: [
              `response.status.toBe(${successCode})`,
              'response.body.toBeDefined()',
              'response.headers["content-type"].toMatch(/json/)',
              ...generateResponseAssertions(operation, apiSpec, testData)
            ],
            priority: 'high',
            tags: ['api', 'success', method]
          });
        }

        // Generate negative test cases
        if (settings.includeNegative) {
          const invalidTestData = ['post', 'put', 'patch'].includes(method) ? generateInvalidTestData(operation, apiSpec) : null;
          testCases.push({
            id: `test-${testId++}`,
            name: `${method.toUpperCase()} ${path} - Invalid Request`,
            description: `Verify proper error handling for invalid ${method.toUpperCase()} request`,
            category: 'negative',
            method: method.toUpperCase(),
            endpoint: path,
            scenario: 'Should return error when making invalid request',
            expectedStatus: parseInt(badRequestCode),
            testData: invalidTestData,
            assertions: [
              `response.status.toBe(${badRequestCode})`,
              'response.body.error.toBeDefined()',
              'response.body.message.toContain("validation")'
            ],
            priority: 'high',
            tags: ['api', 'error', 'validation', method]
          });
        }

        // Generate boundary test cases
        if (settings.includeBoundary && path.includes('{')) {
          testCases.push({
            id: `test-${testId++}`,
            name: `${method.toUpperCase()} ${path} - Not Found`,
            description: `Verify ${notFoundCode} response for non-existent resource`,
            category: 'boundary',
            method: method.toUpperCase(),
            endpoint: path.replace(/\{[^}]+\}/g, 'nonexistent'),
            scenario: 'Should return 404 when resource does not exist',
            expectedStatus: parseInt(notFoundCode),
            testData: null,
            assertions: [
              `response.status.toBe(${notFoundCode})`,
              'response.body.error.toBeDefined()',
              'response.body.message.toContain("not found")'
            ],
            priority: 'medium',
            tags: ['api', 'boundary', notFoundCode, method]
          });
        }

        // Generate edge case test cases
        if (settings.generateEdgeCases && ['post', 'put', 'patch'].includes(method)) {
          const edgeCaseData = generateEdgeCaseTestData(operation, apiSpec);
          if (edgeCaseData) {
            testCases.push({
              id: `test-${testId++}`,
              name: `${method.toUpperCase()} ${path} - Edge Case`,
              description: `Verify handling of edge case input for ${method.toUpperCase()} request to ${path}`,
              category: 'edge',
              method: method.toUpperCase(),
              endpoint: path,
              scenario: 'Should handle edge case input appropriately',
              expectedStatus: parseInt(badRequestCode),
              testData: edgeCaseData,
              assertions: [
                `response.status.toBe(${badRequestCode})`,
                'response.body.error.toBeDefined()',
                'response.body.message.toContain("validation")'
              ],
              priority: 'medium',
              tags: ['api', 'edge', 'validation', method]
            });
          }
        }

        // Generate security test cases
        if (settings.includeSecurity && (operation.security || apiSpec.security)) {
          testCases.push({
            id: `test-${testId++}`,
            name: `${method.toUpperCase()} ${path} - Unauthorized Access`,
            description: `Verify authentication is required for ${path}`,
            category: 'security',
            method: method.toUpperCase(),
            endpoint: path,
            scenario: 'Should return 401 when no authentication provided',
            expectedStatus: parseInt(unauthorizedCode),
            testData: ['post', 'put', 'patch'].includes(method) ? generateValidTestData(operation, apiSpec) : null,
            assertions: [
              `response.status.toBe(${unauthorizedCode})`,
              'response.body.error.toBeDefined()',
              'response.headers["www-authenticate"].toBeDefined()'
            ],
            priority: 'high',
            tags: ['api', 'security', 'authentication', method]
          });
        }

        // Generate performance test cases
        if (settings.includePerformance && method === 'get') {
          testCases.push({
            id: `test-${testId++}`,
            name: `${method.toUpperCase()} ${path} - Response Time`,
            description: `Verify ${path} responds within acceptable time`,
            category: 'performance',
            method: method.toUpperCase(),
            endpoint: path,
            scenario: 'Should respond within 2 seconds',
            expectedStatus: parseInt(successCode),
            testData: null,
            assertions: [
              `response.status.toBe(${successCode})`,
              'response.duration.toBeLessThan(2000)',
              'response.body.toBeDefined()'
            ],
            priority: 'low',
            tags: ['api', 'performance', 'timing', method]
          });
        }
      });
    });

    // Limit tests per endpoint
    const testsByEndpoint = testCases.reduce((acc, test) => {
      const key = `${test.method} ${test.endpoint}`;
      acc[key] = acc[key] || [];
      acc[key].push(test);
      return acc;
    }, {} as Record<string, TestCase[]>);

    const limitedTestCases = Object.values(testsByEndpoint).flatMap(tests =>
      tests.slice(0, settings.maxTestsPerEndpoint)
    );

    setGenerating(false);
    onTestCasesGenerated(limitedTestCases);
  };

  const generateValidTestData = (operation: any, spec: ApiSpec) => {
    if (operation.requestBody?.content?.['application/json']?.schema) {
      const schema = operation.requestBody.content['application/json'].schema;
      const schemaDefinition = schema.$ref
        ? spec.components?.schemas?.[schema.$ref.split('/').pop()]
        : schema;

      if (schemaDefinition?.properties) {
        const testData: any = {};
        Object.entries(schemaDefinition.properties).forEach(([key, prop]: [string, any]) => {
          switch (prop.type) {
            case 'string':
              testData[key] = prop.example || (prop.enum ? prop.enum[0] : `test_${key}`);
              break;
            case 'integer':
            case 'number':
              testData[key] = prop.example || (prop.minimum ? prop.minimum + 1 : 123);
              break;
            case 'boolean':
              testData[key] = prop.example !== undefined ? prop.example : true;
              break;
            case 'array':
              testData[key] = prop.example || [];
              break;
            case 'object':
              testData[key] = prop.example || {};
              break;
            default:
              testData[key] = prop.example || `test_${key}`;
          }
        });
        return testData;
      }
    }
    return { name: 'test_data', value: 'example' };
  };

  const generateInvalidTestData = (operation: any, spec: ApiSpec) => {
    if (operation.requestBody?.content?.['application/json']?.schema) {
      const schema = operation.requestBody.content['application/json'].schema;
      const schemaDefinition = schema.$ref
        ? spec.components?.schemas?.[schema.$ref.split('/').pop()]
        : schema;

      if (schemaDefinition?.required) {
        const testData: any = {};
        // Omit a required field to trigger validation error
        const requiredField = schemaDefinition.required[0];
        Object.entries(schemaDefinition.properties).forEach(([key, prop]: [string, any]) => {
          if (key !== requiredField) {
            switch (prop.type) {
              case 'string':
                testData[key] = prop.example || `test_${key}`;
                break;
              case 'integer':
              case 'number':
                testData[key] = prop.example || 123;
                break;
              case 'boolean':
                testData[key] = prop.example !== undefined ? prop.example : true;
                break;
              default:
                testData[key] = prop.example || `test_${key}`;
            }
          }
        });
        return testData;
      }
    }
    return { invalidField: 'invalid_value' };
  };

  const generateEdgeCaseTestData = (operation: any, spec: ApiSpec) => {
    if (operation.requestBody?.content?.['application/json']?.schema) {
      const schema = operation.requestBody.content['application/json'].schema;
      const schemaDefinition = schema.$ref
        ? spec.components?.schemas?.[schema.$ref.split('/').pop()]
        : schema;

      if (schemaDefinition?.properties) {
        const testData: any = {};
        Object.entries(schemaDefinition.properties).forEach(([key, prop]: [string, any]) => {
          switch (prop.type) {
            case 'string':
              if (prop.maxLength) {
                testData[key] = 'a'.repeat(prop.maxLength + 1); // Exceed max length
              } else if (prop.minLength) {
                testData[key] = ''; // Empty string for minLength
              } else {
                testData[key] = prop.example || `test_${key}`;
              }
              break;
            case 'integer':
            case 'number':
              if (prop.maximum) {
                testData[key] = prop.maximum + 1; // Exceed maximum
              } else if (prop.minimum) {
                testData[key] = prop.minimum - 1; // Below minimum
              } else {
                testData[key] = prop.example || 123;
              }
              break;
            case 'boolean':
              testData[key] = prop.example !== undefined ? prop.example : true;
              break;
            default:
              testData[key] = prop.example || `test_${key}`;
          }
        });
        return testData;
      }
    }
    return null;
  };

  const generateResponseAssertions = (operation: any, spec: ApiSpec, testData: any) => {
    const assertions: string[] = [];
    const responseSchema = operation.responses?.['200']?.content?.['application/json']?.schema;
    if (responseSchema) {
      const schemaDefinition = responseSchema.$ref
        ? spec.components?.schemas?.[responseSchema.$ref.split('/').pop()]
        : responseSchema;

      if (schemaDefinition?.properties && testData) {
        Object.entries(schemaDefinition.properties).forEach(([key, prop]: [string, any]) => {
          if (testData[key]) {
            switch (prop.type) {
              case 'string':
                assertions.push(`response.body.${key}.toBe('${testData[key]}')`);
                break;
              case 'integer':
              case 'number':
                assertions.push(`response.body.${key}.toBe(${testData[key]})`);
                break;
              case 'boolean':
                assertions.push(`response.body.${key}.toBe(${testData[key]})`);
                break;
            }
          }
        });
      }
    }
    return assertions;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">AI Test Generation</h3>
          <p className="text-gray-600 mt-1">Configure and generate intelligent test cases</p>
        </div>
        <button
          onClick={generateTestCases}
          disabled={generating}
          className={`inline-flex items-center px-4 py-2 rounded-lg transition-colors ${
            generating
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-indigo-600 text-white hover:bg-indigo-700'
          }`}
        >
          {generating ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Wand2 className="w-4 h-4 mr-2" />
          )}
          {generating ? 'Generating...' : 'Generate Tests'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={settings.includePositive}
            onChange={(e) => setSettings(prev => ({ ...prev, includePositive: e.target.checked }))}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm font-medium text-gray-700">Positive Tests</span>
        </label>

        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={settings.includeNegative}
            onChange={(e) => setSettings(prev => ({ ...prev, includeNegative: e.target.checked }))}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm font-medium text-gray-700">Negative Tests</span>
        </label>

        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={settings.includeBoundary}
            onChange={(e) => setSettings(prev => ({ ...prev, includeBoundary: e.target.checked }))}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm font-medium text-gray-700">Boundary Tests</span>
        </label>

        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={settings.includeSecurity}
            onChange={(e) => setSettings(prev => ({ ...prev, includeSecurity: e.target.checked }))}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm font-medium text-gray-700">Security Tests</span>
        </label>

        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={settings.includePerformance}
            onChange={(e) => setSettings(prev => ({ ...prev, includePerformance: e.target.checked }))}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm font-medium text-gray-700">Performance Tests</span>
        </label>

        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={settings.generateEdgeCases}
            onChange={(e) => setSettings(prev => ({ ...prev, generateEdgeCases: e.target.checked }))}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-sm font-medium text-gray-700">Edge Cases</span>
        </label>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-200">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Max Tests per Endpoint
        </label>
        <input
          type="number"
          min="1"
          max="10"
          value={settings.maxTestsPerEndpoint}
          onChange={(e) => setSettings(prev => ({ ...prev, maxTestsPerEndpoint: parseInt(e.target.value) }))}
          className="w-32 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-indigo-500 focus:border-indigo-500"
        />
      </div>
    </div>
  );
};

export default TestCaseGenerator;