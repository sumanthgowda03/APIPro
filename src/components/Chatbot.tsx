import React, { useState, useRef, useEffect } from 'react';

import { MessageCircle, Send, X, Bot, User, Lightbulb, Code, TestTube } from 'lucide-react';



interface Message {

  id: string;

  type: 'user' | 'bot';

  content: string;

  timestamp: Date;

  suggestions?: string[];

}



interface Props {

  testResults?: any[];

  apiSpec?: any;

}



const ChatBot: React.FC<Props> = ({ testResults, apiSpec }) => {

  const [isOpen, setIsOpen] = useState(false);

  const [messages, setMessages] = useState<Message[]>([

    {

      id: '1',

      type: 'bot',

      content: 'Hi! I\'m your API testing assistant. I can help you understand your test results, suggest improvements, and answer questions about API testing best practices. Powered by AI for more dynamic responses!',

      timestamp: new Date(),

      suggestions: [

        'Explain my test results',

        'How to improve test coverage?',

        'Security testing tips',

        'Performance optimization'

      ]

    }

  ]);

  const [inputValue, setInputValue] = useState('');

  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);



  const scrollToBottom = () => {

    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  };



  useEffect(() => {

    scrollToBottom();

  }, [messages]);



  const handleSend = async (message?: string) => {

    const messageText = message || inputValue.trim();

    if (!messageText) return;



    const userMessage: Message = {

      id: Date.now().toString(),

      type: 'user',

      content: messageText,

      timestamp: new Date()

    };



    setMessages(prev => [...prev, userMessage]);

    setInputValue('');

    setIsTyping(true);



    try {

      // Call AI API for dynamic response

      const botResponse = await generateAIResponse(messageText);

      setMessages(prev => [...prev, botResponse]);

    } catch (error) {

      console.error('Error generating AI response:', error);

      // Fallback to a default message

      const fallbackResponse: Message = {

        id: Date.now().toString(),

        type: 'bot',

        content: 'Sorry, I encountered an issue generating a response. Please try again!',

        timestamp: new Date()

      };

      setMessages(prev => [...prev, fallbackResponse]);

    } finally {

      setIsTyping(false);

    }

  };



  const generateAIResponse = async (userMessage: string): Promise<Message> => {

    // OpenAI API endpoint

    const apiUrl = 'https://api.openai.com/v1/chat/completions';

    const apiKey = import.meta.env.VITE_OPENAI_API_KEY;



    if (!apiKey) {

      throw new Error('OpenAI API key not configured. Please set VITE_OPENAI_API_KEY in your .env file.');

    }



    // Prepare context for API testing assistant

    const systemPrompt = `You are an expert API testing assistant. Help users analyze test results, suggest improvements, and provide best practices for API testing, security, performance, and more. Use the provided test results and API spec if available.

Test Results: ${JSON.stringify(testResults || [])}

API Spec: ${JSON.stringify(apiSpec || {})}

Respond helpfully, concisely, and engagingly. Use markdown for formatting (e.g., **bold**, lists). End with 2-3 relevant suggestions if appropriate.`;

    

    const response = await fetch(apiUrl, {

      method: 'POST',

      headers: {

        'Content-Type': 'application/json',

        'Authorization': `Bearer ${apiKey}`,

      },

      body: JSON.stringify({

        model: 'gpt-4o-mini', // Cost-effective model as of 2025

        messages: [

          { role: 'system', content: systemPrompt },

          { role: 'user', content: userMessage }

        ],

        max_tokens: 500,

        temperature: 0.7,

      }),

    });



    if (!response.ok) {

      const errorText = await response.text();

      throw new Error(`API request failed: ${response.status} - ${errorText}`);

    }



    const data = await response.json();

    const aiContent = data.choices[0]?.message?.content || 'No response generated.';

    

    // Optionally, parse for suggestions (e.g., extract lines starting with "Suggestion:" or use regex)

    const suggestions = extractSuggestions(aiContent);



    return {

      id: Date.now().toString(),

      type: 'bot',

      content: aiContent,

      timestamp: new Date(),

      suggestions: suggestions || undefined

    };

  };



  // Helper to extract suggestions from AI response (optional)

  const extractSuggestions = (content: string): string[] | null => {

    // Simple regex to find lines that look like suggestions

    const suggestionMatches = content.match(/•\s*(.+?)(?=\n•|\n\n|$)/g);

    if (suggestionMatches) {

      return suggestionMatches.map(match => match.replace(/•\s*/, '').trim());

    }

    return null;

  };



  // Fallback generateTestResultsExplanation for initial or error cases (kept for backward compatibility)

  const generateTestResultsExplanation = (): string => {

    if (!testResults || testResults.length === 0) {

      return `I don't see any test results yet. Once you run your API tests, I can provide detailed analysis including:

📊 **Test Summary:** Pass/fail rates and overall health

🔍 **Failure Analysis:** Root cause analysis of failing tests

💡 **Recommendations:** Specific suggestions for improvements

📈 **Trends:** Performance and reliability insights

Run some tests first, and I'll give you a comprehensive breakdown!`;

    }



    const passed = testResults.filter(r => r.status === 'passed').length;

    const failed = testResults.filter(r => r.status === 'failed').length;

    const total = testResults.length;

    const passRate = Math.round((passed / total) * 100);



    return `📊 **Test Results Analysis:**

**Overall Health:** ${passRate}% pass rate (${passed}/${total} tests passed)

${passRate >= 90 ? '✅ **Excellent!** Your API is performing very well.' :

  passRate >= 70 ? '⚠️ **Good** but room for improvement.' :

  '❌ **Needs attention** - several issues detected.'}

**Key Findings:**
${failed > 0 ? `• ${failed} tests are failing - check authentication, data validation, and error handling` : '• All tests passing - great job!'}
• Average response time: ${testResults.reduce((sum, r) => sum + (r.duration || 0), 0) / total}ms
• Most common issues: ${failed > 0 ? 'Authentication errors, validation failures' : 'None detected'}

**Next Steps:**
${failed > 0 ? '1. Fix failing tests first\n2. Add more edge case coverage\n3. Implement performance monitoring' : '1. Add more test scenarios\n2. Implement security testing\n3. Set up continuous monitoring'}`;

  };



  const handleKeyPress = (e: React.KeyboardEvent) => {

    if (e.key === 'Enter' && !e.shiftKey) {

      e.preventDefault();

      handleSend();

    }

  };



  return (

    <>

      {/* Chat Button */}

      <button

        onClick={() => setIsOpen(true)}

        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-lg hover:bg-indigo-700 transition-all duration-200 flex items-center justify-center z-40"

      >

        <MessageCircle className="w-6 h-6" />

      </button>



      {/* Chat Window */}

      {isOpen && (

        <div className="fixed bottom-6 right-6 w-96 h-[600px] bg-white rounded-xl shadow-2xl border border-gray-200 flex flex-col z-50">

          {/* Header */}

          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-indigo-600 text-white rounded-t-xl">

            <div className="flex items-center space-x-3">

              <Bot className="w-6 h-6" />

              <div>

                <div className="font-semibold">API Testing Assistant</div>

                <div className="text-xs text-indigo-200">AI-Powered Help</div>

              </div>

            </div>

            <button

              onClick={() => setIsOpen(false)}

              className="p-1 hover:bg-indigo-700 rounded-lg transition-colors"

            >

              <X className="w-5 h-5" />

            </button>

          </div>



          {/* Messages */}

          <div className="flex-1 overflow-y-auto p-4 space-y-4">

            {messages.map((message) => (

              <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>

                <div className={`max-w-[80%] ${message.type === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-900'} rounded-lg p-3`}>

                  <div className="flex items-start space-x-2">

                    {message.type === 'bot' && <Bot className="w-4 h-4 mt-1 flex-shrink-0" />}

                    {message.type === 'user' && <User className="w-4 h-4 mt-1 flex-shrink-0" />}

                    <div className="flex-1">

                      <div className="whitespace-pre-wrap text-sm" dangerouslySetInnerHTML={{ __html: message.content.replace(/\n/g, '<br>') }} />

                      {message.suggestions && (

                        <div className="mt-3 space-y-1">

                          {message.suggestions.map((suggestion, index) => (

                            <button

                              key={index}

                              onClick={() => handleSend(suggestion)}

                              className="block w-full text-left text-xs bg-white/20 hover:bg-white/30 rounded px-2 py-1 transition-colors"

                            >

                              {suggestion}

                            </button>

                          ))}

                        </div>

                      )}

                    </div>

                  </div>

                </div>

              </div>

            ))}

            

            {isTyping && (

              <div className="flex justify-start">

                <div className="bg-gray-100 rounded-lg p-3">

                  <div className="flex items-center space-x-2">

                    <Bot className="w-4 h-4" />

                    <div className="flex space-x-1">

                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>

                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>

                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>

                    </div>

                  </div>

                </div>

              </div>

            )}

            <div ref={messagesEndRef} />

          </div>



          {/* Input */}

          <div className="p-4 border-t border-gray-200">

            <div className="flex space-x-2">

              <input

                type="text"

                value={inputValue}

                onChange={(e) => setInputValue(e.target.value)}

                onKeyPress={handleKeyPress}

                placeholder="Ask me about your API tests..."

                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-indigo-500 focus:border-indigo-500"

              />

              <button

                onClick={() => handleSend()}

                disabled={!inputValue.trim() || isTyping}

                className="px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"

              >

                <Send className="w-4 h-4" />

              </button>

            </div>

          </div>

        </div>

      )}

    </>

  );

};



export default ChatBot;