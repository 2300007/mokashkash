import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';

// زرار (+) على كارت المنتج:
// لو المنتج مقاس واحد ومن غير خيارات → يتضاف على طول، غير كده يفتح صفحة المنتج تختار.
export default function useQuickAdd() {
  const navigate = useNavigate();
  const { addToCart, orderingOpen, showToast } = useStore();
  return (product) => {
    if (product.soldOut) return;
    if (!orderingOpen) { showToast('الطلب متوقف مؤقتًا دلوقتي'); return; }
    if (product.sizes.length > 1 || product.options) {
      navigate(`/product/${product.id}`);
      return;
    }
    const s = product.sizes[0];
    addToCart({ productId: product.id, name: product.name, image: product.image, sizeId: s.id, sizeLabel: s.label, unitPrice: s.price, qty: 1, options: [] });
  };
}
