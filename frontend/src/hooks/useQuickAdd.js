import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';

// زرار (+) على كارت المنتج:
// لو المنتج مقاس واحد ومن غير خيارات → يتضاف على طول، غير كده يفتح صفحة المنتج تختار.
export default function useQuickAdd() {
  const navigate = useNavigate();
  const { addToCart, orderingOpen, ordering, showToast, optionGroups } = useStore();
  return (product) => {
    if (product.soldOut) return;
    if (!orderingOpen) { showToast(ordering.reason || 'الطلب متوقف مؤقتًا دلوقتي'); return; }
    const hasOptions = ['sandwich', 'meal'].includes(product.options) && Object.values(optionGroups).some((g) => g.items.length);
    if (product.sizes.length > 1 || hasOptions) {
      navigate(`/product/${product.id}`);
      return;
    }
    const s = product.sizes[0];
    addToCart({ productId: product.id, name: product.name, image: product.image, sizeId: s.id, sizeLabel: '', unitPrice: s.price, qty: 1, options: [] });
  };
}
