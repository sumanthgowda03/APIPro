import { Code, Shield, MessageSquare, GitBranch, ArrowRight } from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
}

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Code className="w-8 h-8 text-blue-600" />
              <span className="text-xl font-bold text-slate-900">APIPro Test</span>
            </div>
            <div className="flex items-center space-x-6">
              <a href="#features" className="text-slate-600 hover:text-slate-900 transition">Features</a>
              <a href="#contact" className="text-slate-600 hover:text-slate-900 transition">Contact</a>
              <button
                onClick={onGetStarted}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-slate-900 mb-6">
              Automated API Testing,
              <span className="text-blue-600"> Simplified</span>
            </h1>
            <p className="text-xl text-slate-600 mb-8 max-w-3xl mx-auto">
              Upload your API specifications and let our intelligent platform handle comprehensive testing,
              provide actionable insights, and help you fix issues faster with AI-powered assistance.
            </p>
            <button
              onClick={onGetStarted}
              className="bg-blue-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-blue-700 transition flex items-center space-x-2 mx-auto"
            >
              <span>Start Testing Now</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </section>

        <section id="features" className="bg-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-center text-slate-900 mb-12">
              Everything You Need for API Quality
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              <FeatureCard
                icon={<Shield className="w-12 h-12 text-blue-600" />}
                title="Comprehensive Testing"
                description="Functional, validation, security, performance, and error handling tests all in one place."
              />
              <FeatureCard
                icon={<Code className="w-12 h-12 text-blue-600" />}
                title="Smart Issue Detection"
                description="Get precise code snippets and clear explanations when issues are found in your API."
              />
              <FeatureCard
                icon={<MessageSquare className="w-12 h-12 text-blue-600" />}
                title="AI-Powered Chatbot"
                description="Ask questions about errors, get suggestions for edge cases, and understand test results better."
              />
              <FeatureCard
                icon={<GitBranch className="w-12 h-12 text-blue-600" />}
                title="GitHub Integration"
                description="Push fixes directly to your repository using our integrated Git Bash terminal."
              />
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="bg-blue-600 rounded-2xl p-12 text-center text-white">
            <h2 className="text-3xl font-bold mb-4">Ready to Improve Your API Quality?</h2>
            <p className="text-xl mb-8 opacity-90">
              Join developers who are shipping more reliable APIs faster.
            </p>
            <button
              onClick={onGetStarted}
              className="bg-white text-blue-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-slate-50 transition"
            >
              Get Started Free
            </button>
          </div>
        </section>

        <footer id="contact" className="bg-slate-900 text-white py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-3 gap-8">
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <Code className="w-6 h-6" />
                  <span className="text-lg font-bold">APITest Pro</span>
                </div>
                <p className="text-slate-400">
                  Automated API testing and developer assistance platform.
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-4">Contact</h3>
                <p className="text-slate-400">sumanthgowda367@gmail.com</p>
                <p className="text-slate-400">+919880289313</p>
              </div>
              <div>
                <h3 className="font-semibold mb-4">Support</h3>
                <p className="text-slate-400">For technical issues or questions,</p>
                <p className="text-slate-400">reach out to our support team.
                                                suchethmnayak@gmail.com
                                                vikasbuh1479@gmail.com
                </p>
                <p className="text-slate-400">naga71722@gmail.com
                </p>
              </div>
            </div>
            <div className="border-t border-slate-800 mt-8 pt-8 text-center text-slate-400">
              <p>&copy; 2025 APITest Pro. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

function FeatureCard({ icon, title, description }: FeatureCardProps) {
  return (
    <div className="p-6 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-lg transition">
      <div className="mb-4">{icon}</div>
      <h3 className="text-xl font-semibold text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-600">{description}</p>
    </div>
  );
}
