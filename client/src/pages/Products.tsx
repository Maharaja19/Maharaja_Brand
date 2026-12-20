import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, ChevronDown, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Image } from '../components/ui/Image';
import { Badge } from '../components/ui/Badge';
import { productService, ProductFilters } from '../../services/productService';
import { useLanguageStore } from '../../store/languageStore';
import { formatCurrency, getCategoryLabel } from '../../lib/utils';
import { ProductCard } from '../components/products/ProductCard';
import type { Product, ProductCategory, Language } from '@maharaja-brands/shared';

const CATEGORIES: { value: ProductCategory; label: { ta: string; en: string } }[] = [
  { value: 'spices', label: { ta: 'மளிகைப் பொருட்கள்', en: 'Spices' } },
  { value: 'pulses', label: { ta: 'பருப்பு வகைகள்', en: 'Pulses & Lentils' } },
  { value: 'rice', label: { ta: 'அரிசி வகைகள்', en: 'Rice Varieties' } },
  { value: 'flour', label: { ta: 'மாவு வகைகள்', en: 'Flour & Atta' } },
  { value: 'oil', label: { ta: 'எண்ணெய் வகைகள்', en: 'Oils' } },
  { value: 'snacks', label: { ta: 'தீனிகள்', en: 'Snacks' } },
  { value: 'beverages', label: { ta: 'பானங்கள்', en: 'Beverages' } },
  { value: 'personal-care', label: { ta: 'தனிப்புறச் சுகாதாரம்', en: 'Personal Care' } },
  { value: 'household', label: { ta: 'வீட்டு பொருட்கள்', en: 'Household' } },
  { value: 'special', label: { ta: 'விசேஷ பொருட்கள்', en: 'Special Items' } },
];

const SORT_OPTIONS = [
  { value: 'newest', label: { ta: 'புதியவைகள்', en: 'Newest' } },
  { value: 'price', label: { ta: 'விலை: குறைந்து அதிகம்', en: 'Price: Low to High' } },
  { value: 'price-desc', label: { ta: 'விலை: அதிகம் குறைந்து', en: 'Price: High to Low' } },
  { value: 'name', label: { ta: 'பெயர் அ-ஆ', en: 'Name A-Z' } },
];

export function Products() {
  const { language } = useLanguageStore();
  const lang = language as Language;

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ProductFilters>({
    page: 1,
    limit: 12,
    sortBy: 'newest',
    sortOrder: 'desc',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const response = await productService.getProducts(filters);
        setProducts(response.data);
        setTotal(response.meta.total);
        setTotalPages(response.meta.totalPages);
      } catch (error) {
        console.error('Failed to fetch products:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [filters]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setFilters(prev => ({ ...prev, query: searchQuery, page: 1 }));
  };

  const handleCategoryChange = (category: ProductCategory | '') => {
    setFilters(prev => ({ ...prev, category: category || undefined, page: 1 }));
  };

  const handleSortChange = (sortBy: string) => {
    const [sortByKey, sortOrder] = sortBy.includes('-') ? [sortBy.replace('-desc', ''), 'desc'] : [sortBy, 'asc'];
    setFilters(prev => ({ ...prev, sortBy: sortByKey as any, sortOrder: sortOrder as any, page: 1 }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearFilters = () => {
    setFilters({ page: 1, limit: 12, sortBy: 'newest', sortOrder: 'desc' });
    setSearchQuery('');
  };

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.query) count++;
    if (filters.category) count++;
    if (filters.minPrice !== undefined) count++;
    if (filters.maxPrice !== undefined) count++;
    if (filters.inStock) count++;
    return count;
  }, [filters]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-border-color sticky top-0 z-10">
        <div className="container py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="heading-2 text-primary">
                {language === 'ta' ? 'எங்கள் பொருட்கள்' : 'Our Products'}
              </h1>
              <p className="text-text-muted text-sm mt-1">
                {language === 'ta'
                  ? 'தூய்மையான முதல் தர மிளகை & பலசரக்கு பட்டியல்'
                  : 'Pure, premium quality spices & grocery list'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <form onSubmit={handleSearch} className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={language === 'ta' ? 'பொருட்களைத் தேடுங்கள்...' : 'Search products...'}
                  className="w-full pl-10 pr-4 py-2.5 border-2 border-border-color rounded-xl text-text-main placeholder-text-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </form>
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="md:hidden"
              >
                <Filter className="w-5 h-5 mr-1" />
                {language === 'ta' ? 'வடிவமைப்பு' : 'Filters'}
                {activeFiltersCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-xs bg-primary text-white rounded-full">
                    {activeFiltersCount}
                  </span>
                )}
              </Button>
              <Button variant="outline" onClick={() => setShowFilters(!showFilters)} className="hidden md:flex items-center gap-2">
                <Filter className="w-5 h-5" />
                {language === 'ta' ? 'வடிவமைப்பு' : 'Filters'}
                {activeFiltersCount > 0 && (
                  <span className="px-1.5 py-0.5 text-xs bg-primary text-white rounded-full">
                    {activeFiltersCount}
                  </span>
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside className={cn('fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-border-color transform transition-transform duration-300 lg:relative lg:translate-x-0', showFilters ? 'translate-x-0' : '-translate-x-full')}>
          {showFilters && <div className="fixed inset-0 bg-black/50 lg:hidden" onClick={() => setShowFilters(false)} />}
          <div className="h-full flex flex-col">
            <div className="p-4 border-b border-border-color flex items-center justify-between">
              <h2 className="font-bold text-lg">{language === 'ta' ? 'வடிவமைப்புகள்' : 'Filters'}</h2>
              <button onClick={() => setShowFilters(false)} className="lg:hidden p-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              <div>
                <label className="block text-sm font-medium text-text-main mb-2">
                  {language === 'ta' ? 'தேடல்' : 'Search'}
                </label>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={language === 'ta' ? 'பொருட்களைத் தேடुङ்கள்...' : 'Search products...'}
                  className="w-full px-3 py-2 border-2 border-border-color rounded-xl text-text-main placeholder-text-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-main mb-2">
                  {language === 'ta' ? 'வகை' : 'Category'}
                </label>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="category"
                      checked={!filters.category}
                      onChange={() => handleCategoryChange('')}
                      className="w-4 h-4 text-primary border-border-color focus:ring-primary"
                    />
                    <span className="text-sm text-text-main">{language === 'ta' ? 'அனைத்து' : 'All'}</span>
                  </label>
                  {CATEGORIES.map((cat) => (
                    <label key={cat.value} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        value={cat.value}
                        checked={filters.category === cat.value}
                        onChange={() => handleCategoryChange(cat.value)}
                        className="w-4 h-4 text-primary border-border-color focus:ring-primary"
                      />
                      <span className="text-sm text-text-main">{cat.label[lang]}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-main mb-2">
                  {language === 'ta' ? 'விலை வரம்பு' : 'Price Range'}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder={language === 'ta' ? 'குறைந்தது' : 'Min'}
                    value={filters.minPrice || ''}
                    onChange={(e) => setFilters(prev => ({ ...prev, minPrice: e.target.value ? parseInt(e.target.value) : undefined, page: 1 }))}
                    className="flex-1 px-3 py-2 border-2 border-border-color rounded-xl text-text-main placeholder-text-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                  <span className="text-text-muted">-</span>
                  <input
                    type="number"
                    placeholder={language === 'ta' ? 'அதிகபட்சம்' : 'Max'}
                    value={filters.maxPrice || ''}
                    onChange={(e) => setFilters(prev => ({ ...prev, maxPrice: e.target.value ? parseInt(e.target.value) : undefined, page: 1 }))}
                    className="flex-1 px-3 py-2 border-2 border-border-color rounded-xl text-text-main placeholder-text-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filters.inStock || false}
                    onChange={(e) => setFilters(prev => ({ ...prev, inStock: e.target.checked, page: 1 }))}
                    className="w-4 h-4 text-primary border-border-color rounded focus:ring-primary"
                  />
                  <span className="text-sm text-text-main">
                    {language === 'ta' ? 'இருப்பில் உள்ளவர்கள் மட்டும்' : 'In stock only'}
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-main mb-2">
                  {language === 'ta' ? 'வரிசைப்படுத்து' : 'Sort By'}
                </label>
                <select
                  value={`${filters.sortBy}${filters.sortOrder === 'desc' ? '-desc' : ''}`}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="w-full px-3 py-2 border-2 border-border-color rounded-xl text-text-main focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none appearance-none bg-white"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label[lang]}
                    </option>
                  ))}
                </select>
              </div>

              {activeFiltersCount > 0 && (
                <Button variant="outline" onClick={clearFilters} className="w-full">
                  <X className="w-4 h-4 mr-1" />
                  {language === 'ta' ? 'வடிவமைப்புகளைத் தூக்கு' : 'Clear Filters'}
                </Button>
              )}
            </div>
          </div>
        </aside>

        <main className="flex-1 lg:ml-0">
          <div className="p-4 lg:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <p className="text-text-muted">
                  {language === 'ta'
                    ? `${total} பொருட்கள் கிடைக்கின்றன`
                    : `${total} products found`}
                </p>
                {filters.category && (
                  <Badge variant="outline" onClick={() => handleCategoryChange('')} className="cursor-pointer">
                    {getCategoryLabel(filters.category, language)} <X className="w-3 h-3 ml-1" />
                  </Badge>
                )}
                {filters.query && (
                  <Badge variant="outline" onClick={() => { setSearchQuery(''); setFilters(p => ({ ...p, query: undefined })); }} className="cursor-pointer">
                    "{filters.query}" <X className="w-3 h-3 ml-1" />
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-text-muted">{language === 'ta' ? 'பக்கம்:' : 'Page:'}</label>
                <select
                  value={page}
                  onChange={(e) => handlePageChange(parseInt(e.target.value))}
                  className="px-3 py-1.5 border-2 border-border-color rounded-xl text-text-main focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                >
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.707l-3 3a1 1 0 01-.707.707v.586c0 .553.448 1 1 1h12a1 1 0 001-1v-4.586a1 1 0 00-.293-.707l-3-3a1 1 0 01-.707-.707l-2.414-2.414A1 1 0 0116.414 7H16z" />
                </svg>
                <h3 className="text-xl font-bold text-text-main mb-2">
                  {language === 'ta' ? 'பொருட்கள் எதுவும் கிடைக்கவில்லை' : 'No products found'}
                </h3>
                <p className="text-text-muted mb-4">
                  {language === 'ta'
                    ? 'வேறு தேடல் சொல்லைப் பயன்படுத்தவும் அல்லது அனைத்து பகுப்புகளையும் பார்க்கவும்.'
                    : 'Try a different search term or browse all categories.'}
                </p>
                <Button variant="outline" onClick={clearFilters}>
                  {language === 'ta' ? 'வடிவமைப்புகளைத் தூக்கு' : 'Clear Filters'}
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} language={language} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav className="flex items-center justify-center gap-2 mt-8" aria-label="Pagination">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page === 1}
                      aria-label={language === 'ta' ? 'முந்தைய பக்கம்' : 'Previous page'}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum: number;
                      if (totalPages <= 5) pageNum = i + 1;
                      else if (page <= 3) pageNum = i + 1;
                      else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                      else pageNum = page - 2 + i;
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={cn(
                            'w-10 h-10 rounded-xl font-semibold transition-colors',
                            page === pageNum
                              ? 'bg-primary text-white'
                              : 'text-text-main hover:bg-primary/10'
                          )}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(page + 1)}
                      disabled={page === totalPages}
                      aria-label={language === 'ta' ? 'அடுத்த பக்கம்' : 'Next page'}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </nav>
                )}
              </>
              )}
            </div>
          </main>
        </div>
      </div>
    );
  }

function ProductCardSkeleton() {
  return (
    <div className="card p-4 animate-pulse">
      <div className="aspect-square bg-gray-200 rounded-xl mb-4" />
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
      <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
      <div className="h-5 bg-gray-200 rounded w-1/4" />
    </div>
  );
}