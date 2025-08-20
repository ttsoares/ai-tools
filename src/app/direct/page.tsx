"use client";
import React, { use, useState, Suspense, useCallback } from 'react';
import { useCompletion } from "@ai-sdk/react";

// Type definitions
interface CompletionResult {
  text: string;
  isComplete: boolean;
  error?: string;
}

// Function that creates a promise for use with React 19's “use“ hook
async function fetchCompletionPromise(prompt: string): Promise<CompletionResult> {
  const response = await fetch('/api/stream-text', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Failed to fetch' }));
    throw new Error(errorData.error || `HTTP ${response.status}`);
  }

  // Handle the streaming response
  let fullText = '';
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) {
    throw new Error('Response body is null');
  }

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      const chunk = decoder.decode(value, { stream: true });

      // Parse the streaming data (AI SDK format)
      const lines = chunk.split('\n').filter(line => line.trim());

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.choices?.[0]?.delta?.content) {
              fullText += data.choices[0].delta.content;
            }
          } catch (error: unknown) {
            throw new Error(`Failed to parse JSON: ${error}`);

            continue;
          }
        }
      }
    }

    return {
      text: fullText,
      isComplete: true
    };
  } finally {
    reader.releaseLock();
  }
}

// Component using React 19's “use“ hook
interface UseHookCompletionProps {
  completionPromise: Promise<CompletionResult>;
}

function UseHookCompletion({ completionPromise }: UseHookCompletionProps) {
  const result = use(completionPromise);

  return (
    <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border">
      <h3 className="font-semibold mb-2 text-green-700 dark:text-green-400">
        React 19 “use“ Hook Result:
      </h3>
      <div className="whitespace-pre-wrap text-sm leading-relaxed">
        {result.text || 'No content received'}
      </div>
      {result.isComplete && (
        <div className="mt-2 text-green-600 text-xs flex items-center gap-1">
          <span>✓</span> Complete
        </div>
      )}
    </div>
  );
}

// Error boundary for the “use“ hook
interface ErrorBoundaryProps {
  children: React.ReactNode;
  onRetry?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class UseHookErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error): void {
    console.error('Use hook error:', error);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, error: null });
    this.props.onRetry?.();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <h3 className="font-semibold text-red-800 mb-2">Use Hook Error:</h3>
          <p className="text-red-700 text-sm mb-3">{this.state.error?.message}</p>
          <button
            onClick={this.handleRetry}
            className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition-colors"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Main component
export default function CompletionComparison() {
  const [useHookPromise, setUseHookPromise] = useState<Promise<CompletionResult> | null>(null);
  const [promiseKey, setPromiseKey] = useState<number>(0);

  // AI SDK's useCompletion hook
  const {
    completion,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    error,
    stop,
    setInput,
  } = useCompletion({
    api: "/api/stream", // Your existing API route
  });

  // Handler for React 19's “use“ hook approach
  const handleUseHookCompletion = useCallback((prompt: string) => {
    const promise = fetchCompletionPromise(prompt);
    setUseHookPromise(promise);
    setPromiseKey(prev => prev + 1); // Force re-mount
  }, []);

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const currentInput = input;

    if (!currentInput.trim()) return;

    // Clear input
    setInput("");

    // Start both approaches
    handleSubmit(e);
    handleUseHookCompletion(currentInput);
  };

  const handleClear = (): void => {
    setUseHookPromise(null);
    setInput("");
    setPromiseKey(prev => prev + 1);
  };

  return (
    <div className="flex flex-col w-full max-w-6xl pt-8 pb-24 mx-auto px-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">
          AI SDK vs React 19 “use“ Hook
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Compare streaming completions using your existing API route
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* AI SDK useCompletion Hook */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2">
            🔄 AI SDK useCompletion
          </h2>

          {error && (
            <div className="text-red-500 bg-red-50 p-3 rounded border border-red-200">
              <strong>Error:</strong> {error.message}
            </div>
          )}

          {isLoading && !completion && (
            <div className="text-blue-500 bg-blue-50 p-3 rounded border border-blue-200 flex items-center gap-2">
              <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
              Streaming...
            </div>
          )}

          {completion && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border">
              <h3 className="font-semibold mb-2 text-blue-700 dark:text-blue-400">
                AI SDK Streaming Result:
              </h3>
              <div className="whitespace-pre-wrap text-sm leading-relaxed">
                {completion}
              </div>
              {!isLoading && (
                <div className="mt-2 text-blue-600 text-xs flex items-center gap-1">
                  <span>✓</span> Stream Complete
                </div>
              )}
            </div>
          )}
        </div>

        {/* React 19 “use“ Hook */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2">
            ⚡ React 19 “use“ Hook
          </h2>

          {useHookPromise && (
            <UseHookErrorBoundary
              key={promiseKey}
              onRetry={() => setPromiseKey(prev => prev + 1)}
            >
              <Suspense fallback={
                <div className="text-green-500 bg-green-50 p-3 rounded border border-green-200 flex items-center gap-2">
                  <div className="animate-spin w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full"></div>
                  Loading with “use“ hook...
                </div>
              }>
                <UseHookCompletion completionPromise={useHookPromise} />
              </Suspense>
            </UseHookErrorBoundary>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-2 mb-4 justify-center">
        <button
          onClick={handleClear}
          className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors text-sm"
        >
          Clear Results
        </button>
      </div>

      {/* Form */}
      <form
        onSubmit={handleFormSubmit}
        className="fixed bottom-0 w-full max-w-6xl mx-auto left-0 right-0 p-4 bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 shadow-lg"
      >
        <div className="flex gap-2 mb-2">
          <input
            className="flex-1 dark:bg-zinc-800 p-3 border border-zinc-300 dark:border-zinc-700 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={input}
            onChange={handleInputChange}
            placeholder="Enter your prompt to compare both approaches..."
            disabled={isLoading}
          />

          {isLoading ? (
            <button
              onClick={stop}
              className="bg-red-500 text-white px-6 py-3 rounded-lg hover:bg-red-600 transition-colors"
              type="button"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={!input.trim()}
            >
              Compare
            </button>
          )}
        </div>

        <p className="text-center text-sm text-gray-500 dark:text-gray-400">
          Test both streaming approaches with your existing /api/stream-text endpoint
        </p>
      </form>
    </div>
  );
}