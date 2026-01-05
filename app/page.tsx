'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Send,
  Loader2,
  X,
  Minus,
  MessageCircle,
  Clock,
} from 'lucide-react'

// Agent configuration
const AGENT_ID = '695bcdde6363be71980ee78e'
const AGENT_NAME = 'Customer Support Agent'

// Types
interface ChatMessage {
  id: string
  type: 'user' | 'agent'
  content: string
  timestamp: Date
}

interface AgentResponse {
  success?: boolean
  response?: string | { message?: string; text?: string }
  raw_response?: string
  error?: string
}

// Format relative time
function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'just now'
  if (diffMins < 60) return `${diffMins} min ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString()
}

// Typing indicator component
function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 py-2">
      <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce" />
      <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce delay-100" />
      <div className="h-2 w-2 bg-gray-400 rounded-full animate-bounce delay-200" />
    </div>
  )
}

// Chat message component
function ChatMessageComponent({
  message,
}: {
  message: ChatMessage
}) {
  const isUser = message.type === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`flex gap-3 max-w-xs lg:max-w-md`}>
        {!isUser && (
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarFallback className="bg-blue-500 text-white text-xs font-semibold">
              CS
            </AvatarFallback>
          </Avatar>
        )}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div
            className={`px-4 py-3 rounded-lg ${
              isUser
                ? 'bg-blue-500 text-white rounded-br-none'
                : 'bg-gray-100 text-gray-900 rounded-bl-none'
            }`}
          >
            <p className="text-sm leading-relaxed break-words">{message.content}</p>
          </div>
          <span className="text-xs text-gray-500 mt-1">
            {formatRelativeTime(message.timestamp)}
          </span>
        </div>
      </div>
    </div>
  )
}

// Welcome message component
function WelcomeMessage({
  onQuickAction,
}: {
  onQuickAction: (action: string) => void
}) {
  const quickActions = ['Pricing', 'Features', 'Get Started', 'Contact Support']

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="text-center mb-8">
        <div className="mb-4 flex justify-center">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-blue-600 text-white text-lg font-semibold">
              CS
            </AvatarFallback>
          </Avatar>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {AGENT_NAME}
        </h2>
        <Badge variant="outline" className="mb-4">
          <span className="h-2 w-2 bg-green-500 rounded-full mr-2" />
          Online
        </Badge>
        <p className="text-gray-600 text-sm leading-relaxed">
          Hi there! I'm your Customer Support Agent. Ask me anything about our
          products, pricing, features, or how we can help you. I'm here 24/7!
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 w-full max-w-sm">
        {quickActions.map((action) => (
          <Button
            key={action}
            variant="outline"
            size="sm"
            onClick={() => onQuickAction(action)}
            className="text-xs h-auto py-2"
          >
            {action}
          </Button>
        ))}
      </div>
    </div>
  )
}

// Error message component
function ErrorMessage({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <Card className="bg-red-50 border-red-200 p-4 mb-4">
      <div className="flex items-start gap-3">
        <div className="text-red-600 flex-shrink-0 mt-0.5">
          <svg
            className="h-5 w-5"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <div className="flex-1">
          <p className="text-sm text-red-800 mb-2">{message}</p>
          <Button
            size="sm"
            variant="outline"
            className="text-red-600 border-red-200 hover:bg-red-100"
            onClick={onRetry}
          >
            Try Again
          </Button>
        </div>
      </div>
    </Card>
  )
}

// Main chat interface component
function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conversationId, setConversationId] = useState<string>('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px'
    }
  }, [input])

  // Initialize conversation ID
  useEffect(() => {
    setConversationId(`conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
  }, [])

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim()) return

    // Add user message
    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_user`,
      type: 'user',
      content: messageText,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setError(null)
    setLoading(true)

    try {
      // Call the pre-existing /api/agent endpoint
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: messageText,
          agent_id: AGENT_ID,
          session_id: conversationId,
          user_id: 'customer-support-user',
        }),
      })

      const data: AgentResponse = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || 'Failed to get response from support agent'
        )
      }

      // Extract agent response text - handle both structured and plain text responses
      let agentResponseText = ''

      if (data.response) {
        // Handle structured JSON response
        if (typeof data.response === 'object') {
          agentResponseText =
            (data.response as any).message ||
            (data.response as any).text ||
            JSON.stringify(data.response)
        } else {
          // Handle plain text response
          agentResponseText = data.response
        }
      } else if (data.raw_response) {
        // Fallback to raw response
        agentResponseText = data.raw_response
      }

      // Add agent message
      const agentMessage: ChatMessage = {
        id: `msg_${Date.now()}_agent`,
        type: 'agent',
        content: agentResponseText || 'Thank you for your message. I will help you with that.',
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, agentMessage])
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleSend = () => {
    sendMessage(input)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleRetry = () => {
    setError(null)
    if (input.trim()) {
      handleSend()
    }
  }

  const handleQuickAction = (action: string) => {
    sendMessage(action)
  }

  const charCount = input.length
  const charLimit = 200
  const isNearLimit = charCount > charLimit * 0.9

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-200 px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-blue-500 text-white font-semibold">
                CS
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="font-semibold text-gray-900 text-sm sm:text-base">
                {AGENT_NAME}
              </h1>
              <div className="flex items-center gap-1">
                <span className="h-2 w-2 bg-green-500 rounded-full inline-block" />
                <span className="text-xs text-gray-500">Online</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <Minus className="h-4 w-4 text-gray-600" />
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <X className="h-4 w-4 text-gray-600" />
            </Button>
          </div>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <WelcomeMessage onQuickAction={handleQuickAction} />
          ) : (
            <>
              {messages.map((message) => (
                <ChatMessageComponent key={message.id} message={message} />
              ))}
              {loading && (
                <div className="flex items-center gap-3 mb-4">
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarFallback className="bg-blue-500 text-white text-xs font-semibold">
                      CS
                    </AvatarFallback>
                  </Avatar>
                  <TypingIndicator />
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="px-4 sm:px-6 pb-4">
          <div className="max-w-4xl mx-auto">
            <ErrorMessage message={error} onRetry={handleRetry} />
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="border-t border-gray-200 px-4 py-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                className="resize-none min-h-11 max-h-30 focus:ring-1 focus:ring-blue-500 border-gray-300"
                disabled={loading}
              />
              {charCount > charLimit * 0.8 && (
                <div
                  className={`absolute bottom-2 right-3 text-xs ${
                    isNearLimit ? 'text-red-500' : 'text-gray-400'
                  }`}
                >
                  {charCount}/{charLimit}
                </div>
              )}
            </div>
            <Button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              size="icon"
              className="bg-blue-500 hover:bg-blue-600 text-white h-11 w-11 flex-shrink-0"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Press Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}

// Main page component
export default function HomePage() {
  return <ChatInterface />
}
