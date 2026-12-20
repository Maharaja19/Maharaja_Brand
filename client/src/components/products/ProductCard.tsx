import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';
import { Image } from '../ui/Image';
import { Badge } from '../ui/Badge';
import { formatCurrency } from '../../lib/utils';
import type { Product, Language } from '@maharaja-brands/shared';

interface ProductCardProps {
  product: Product;
  language: Language;
  priority?: boolean;
}

export function ProductCard({ product, language, priority = false }: ProductCardProps) {
  const lang = language as 'ta' | 'en';
  const primaryImage = product.images.find(img => img.isPrimary) || product.images[0];
  const minPrice = Math.min(...product.variants.map(v => v.price.regular.amount));
  const minVariant = product.variants.find(v => v.price.regular.amount === minPrice);

  return (
    <Link to={`/products/${product.id}`} className="card-hover group">
      <div className="aspect-square relative overflow-hidden bg-gray-50">
        <Image
          src={primaryImage?.url || '/placeholder.svg'}
          alt={product.name[lang]}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {product.isFeatured && (
          <Badge variant="gold" className="absolute top-3 left-3">
            ⭐ {language === 'ta' ? 'முன்முடிவு' : 'Featured'}
          </Badge>
        )}
        <div className="absolute bottom-3 left-3 right-3 flex justify-between opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="primary" size="sm" className="flex-1 mr-1">
            🛒 {language === 'ta' ? 'சேர்' : 'Add'}
          </Button>
          <Button variant="outline" size="sm" className="flex-1 ml-1">
            👁️ {language === 'ta' ? 'நோக்கு' : 'View'}
          </Button>
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Badge variant="outline" size="sm">{product.category}</Badge>
          {product.isFeatured && <Badge variant="gold" size="sm">⭐</Badge>}
        </div>
        <h3 className="font-bold text-text-main group-hover:text-primary transition-colors line-clamp-1 mb-1">
          {product.name[lang]}
        </h3>
        <p className="text-sm text-text-muted mb-3 line-clamp-2">{product.description[lang]}</p>
        <div className="flex items-center justify-between">
          <span className="text-xl font-extrabold text-primary">
            {formatCurrency(Math.min(...product.variants.map(v => v.price.regular.amount)), 'INR', language)}
          </span>
          <span className="text-sm text-text-muted">{minVariant?.size || ''}</span>
        </div>
      </div>
    </Link>
  );
}

export default ProductCard;