import { useState, useEffect, useRef } from 'react';
import { Send, X, Sparkles, Loader2, Search, Mic, MicOff } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Image } from '../components/ui/Image';
import { Badge } from '../components/ui/Badge';
import { aiService } from '../../services/aiService';
import { productService } from '../../services/productService';
import { useAuthStore } from '../../store/authStore.tsx';
import { useLanguageStore } from '../../store/languageStore';
import { formatCurrency, cn } from '../../lib/utils';
import type { Product, Language, AIChatMessage } from '@maharaja-brands/shared';

const WELCOME_MESSAGES = {
  ta: [
    'வணக்கம்! நான் மகாராஜா பிராண்ட் AI உதவியாளர். உங்களுக்கு எப்படி உதவ முடியும்?',
    'உங்களுக்குத் தேவையான மிளகு பொருட்களைப் பற்றி கேளுங்கள்.',
    'உங்கள் ஆர்டர் நிலை, டெலிவரி அல்லது பொருட்கள் பற்றி என்னாலும் கேட்கவும்.',
  ],
  en: [
    'Hello! I\'m the Maharaja Brands AI Assistant. How can I help you today?',
    'Ask me about our spice products, prices, or availability.',
    'Check your order status, delivery info, or get product recommendations.',
  ],
};

const QUICK_ACTIONS = {
  ta: [
    { label: 'பிரபலமான பொருட்கள்', action: 'popular' },
    { label: 'எனது ஆர்டர்கள்', action: 'orders' },
    { label: 'எப்படி ஆர்டர் செய்வது?', action: 'how_to_order' },
    { label: 'டெலிவரி விவரம்', action: 'delivery_info' },
  ],
  en: [
    { label: 'Popular Products', action: 'popular' },
    { label: 'My Orders', action: 'orders' },
    { label: 'How to Order?', action: 'how_to_order' },
    { label: 'Delivery Info', action: 'delivery_info' },
  ],
};

export function AIAssistant() {
  const { language } = useLanguageStore();
  const { isAuthenticated } = useAuthStore();
  const lang = language as Language;

  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; timestamp: Date; products?: Product[] }>>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showProductsModal, setShowProductsModal] = useState(false);
  const [recommendedProducts, setRecommendedProducts] = useState<Product[]>([]);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const t = {
    ta: {
      placeholder: 'உங்கள் கேள்வியைக் கேளுங்கள்...',
      send: 'அனுப்பு',
      thinking: 'எண்ணுகிறது...',
      welcome: 'வணக்கம்! நான் மகாராஜா பிராண்ட் AI உதவியாளர். உங்களுக்கு எப்படி உதவ முடியும்?',
      products: 'பொருட்கள்',
      orders: 'ஆர்டர்கள்',
      howToOrder: 'எப்படி ஆர்டர் செய்வது?',
      deliveryInfo: 'டெலிவரி விவரம்',
      noProducts: 'பொருட்கள் கிடைக்கவில்லை',
      error: 'தவறியைச்சது. மீண்டும் முயற்சிக்கவும்.',
    },
    en: {
      placeholder: 'Ask your question...',
      send: 'Send',
      thinking: 'Thinking...',
      welcome: 'Hello! I\'m the Maharaja Brands AI Assistant. How can I help you today?',
      products: 'Products',
      orders: 'Orders',
      howToOrder: 'How to Order?',
      deliveryInfo: 'Delivery Info',
      noProducts: 'No products found',
      error: 'Something went wrong. Please try again.',
    },
  }[language as 'ta' | 'en'];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (messages.length === 0) {
      const welcomeMsg = WELCOME_MESSAGES[lang][0];
      setMessages([{ role: 'assistant', content: welcomeMsg, timestamp: new Date() }]);
      setShowQuickActions(true);
    }
  }, [lang]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setShowQuickActions(false);

    const newUserMessage = { role: 'user' as const, content: userMessage, timestamp: new Date() };
    setMessages(prev => [...prev, newUserMessage]);
    setLoading(true);

    try {
      const productsResponse = await productService.getProducts({ limit: 20 });
      const response = await aiService.sendMessage(userMessage, lang, sessionId || undefined);
      
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: t.error,
        timestamp: new Date(),
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = async (action: string) => {
    const prompts = {
      popular: lang === 'ta' ? 'பிரபலமான பொருட்கள் காட்டு' : 'Show popular products',
      orders: lang === 'ta' ? 'எனது ஆர்டர்களைப் பற்றி சொல்' : 'Tell me about my orders',
      how_to_order: lang === 'ta' ? 'எப்படி ஆர்டர் செய்வது?' : 'How to place an order?',
      delivery_info: lang === 'ta' ? 'டெலிவரி விவரங்கள்' : 'Delivery information',
    };

    const prompt = prompts[action as keyof typeof prompts] || '';
    if (prompt) {
      setInput(prompt);
      await handleSendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-border-color sticky top-0 z-10">
        <div className="container px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/" className="flex items-center gap-2">
                <img src="/shop-logo.png" alt="Maharaja Brands" className="w-10 h-10 rounded-xl border-2 border-gold-500 p-1 bg-white" />
                <span className="font-bold text-xl text-primary">Maharaja Brands</span>
              </Link>
              <span className="hidden sm:inline px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium">
                AI Assistant
              </span>
            </div>
            <Link to="/" className="btn btn-outline">
              <span>← </span>
              {language === 'ta' ? 'முகப்பு' : 'Home'}
            </Link>
          </div>
        </div>
        </header>

        <main className="flex-1 flex flex-col overflow-hidden">
          {showQuickActions && (
            <div className="container px-4 py-4 border-b border-border-color">
              <div className="max-w-4xl mx-auto">
                <p className="text-sm font-medium text-text-muted mb-3">
                  {language === 'ta' ? 'விரைவு ஆரம்பிக்க:' : 'Quick start:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_ACTIONS[lang].map((action) => (
                    <Button
                      key={action.action}
                      variant="outline"
                      size="sm"
                      onClick={() => handleQuickAction(action.action)}
                      className="whitespace-nowrap"
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4">
              <div className="max-w-3xl mx-auto space-y-4">
                {messages.map((message, index) => (
                  <div
                    key={index}
                    className={cn(
                      'flex gap-3 animate-fade-in',
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    {message.role === 'assistant' && (
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-5 h-5 text-primary" />
                      </div>
                    )}
                    <div
                      className={cn(
                        'max-w-[80%] lg:max-w-[70%] px-4 py-3 rounded-2xl',
                        message.role === 'user'
                          ? 'bg-primary text-white rounded-br-md'
                          : 'bg-white border border-border-color rounded-bl-md'
                      )}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>
                      {message.products && message.products.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {message.products.slice(0, 3).map((product) => (
                            <Link
                              key={product.id}
                              to={`/products/${product.id}`}
                              className="flex items-center gap-2 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                            >
                              <Image
                                src={product.images[0]?.url || '/placeholder.svg'}
                                alt={product.name[lang]}
                                width={40}
                                height={40}
                                className="w-10 h-10 rounded-lg object-cover"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-text-main truncate">{product.name[lang]}</p>
                                <p className="text-xs text-text-muted">
                                  {formatCurrency(Math.min(...product.variants.map(v => v.price.regular.amount)), 'INR', language)}
                                </p>
                              </div>
                            </Link>
                          ))}
                          {message.products.length > 3 && (
                            <p className="text-xs text-text-muted mt-2">
                              +{message.products.length - 3} more products
                            </p>
                          )}
                        </div>
                      )}
                      </div>
                      {message.role === 'user' && (
                        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                          <User className="w-5 h-5 text-gray-600" />
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              </div>

              <div className="bg-white border-t border-border-color p-4">
                <div className="max-w-3xl mx-auto">
                  <form onSubmit={handleSendMessage} className="flex gap-2">
                    <textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder={t.placeholder}
                      className="flex-1 px-4 py-3 border-2 border-border-color rounded-xl text-text-main placeholder-text-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none resize-none"
                      rows={1}
                      style={{ minHeight: '48px', maxHeight: '120px' }}
                      disabled={loading}
                    />
                    <Button
                      type="submit"
                      size="lg"
                      loading={loading}
                      disabled={!input.trim() || loading}
                      aria-label={t.send}
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                    </Button>
                  </form>
                  <p className="text-xs text-text-muted text-center mt-2">
                    {language === 'ta'
                      ? 'AI உதவியாளர் தவறுகள் செய்யலாம். முக்கிய தகவல்களைத் சரிபார்க்கவும்.'
                      : 'AI assistant may make mistakes. Verify important information.'}
                  </p>
                </div>
              </div>
            </div>
          </main>
        </div>
  );
}

function ProductRecommendationCard({ product, language }: { product: Product; language: Language }) {
  const lang = language as 'ta' | 'en';
  const primaryImage = product.images.find(img => img.isPrimary) || product.images[0];
  const minPrice = Math.min(...product.variants.map(v => v.price.regular.amount));

  return (
    <Link to={`/products/${product.id}`} className="flex items-center gap-2 p-2 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
      <Image
        src={primaryImage?.url || '/placeholder.svg'}
        alt={product.name[lang]}
        width={40}
        height={40}
        className="w-10 h-10 rounded-lg object-cover"
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-text-main truncate">{product.name[lang]}</p>
        <p className="text-xs text-text-muted">{formatCurrency(minPrice, 'INR', language)}</p>
      </div>
    </Link>
  );
}