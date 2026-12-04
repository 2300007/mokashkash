import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { Badge, EmptyState, Notice, OptionRow, Stepper } from '../../components/ui.jsx';
import { currency } from '../../lib/constants.js';
import { useStore } from '../../context/StoreContext.jsx';

const NO_DRINK = { id: 'none', label: 'من غير مشروب', price: 0 };

export default function Product() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, orderingOpen, ordering, getProduct, categories, optionGroups } = useStore();
  const product = getProduct(id);
  const OPTION_GROUPS = {
    extras: optionGroups.extras?.items || [],
    sauces: optionGroups.sauces?.items || [],
    drinks: [NO_DRINK, ...(optionGroups.drinks?.items || [])],
  };

  const [sizeId, setSizeId] = useState(product?.sizes[0]?.id);
  const [extras, setExtras] = useState([]);
  const [sauces, setSauces] = useState([]);
  const [drink, setDrink] = useState('none');
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);

  const size = product?.sizes.find((s) => s.id === sizeId) || product?.sizes[0];
  const chosen = useMemo(() => {
    if (!product) return [];
    const list = [
      ...OPTION_GROUPS.extras.filter((o) => extras.includes(o.id)),
      ...OPTION_GROUPS.sauces.filter((o) => sauces.includes(o.id)),
    ];
    const d = OPTION_GROUPS.drinks.find((o) => o.id === drink);
    if (d && d.id !== 'none') list.push(d);
    return list;
  }, [product, extras, sauces, drink]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!product) {
    return (
      <div className="container">
        <EmptyState icon="search" title="الصنف ده مش موجود" text="ممكن يكون اتشال من المنيو أو اللينك غلط." action={<Link to="/menu" className="btn btn--primary">ارجع للمنيو</Link>} />
      </div>
    );
  }

  const unit = size.price + chosen.reduce((a, o) => a + o.price, 0);
  const total = unit * qty;
  const cat = categories.find((c) => c.id === product.cat);
  const toggle = (list, setList, oid) => setList(list.includes(oid) ? list.filter((x) => x !== oid) : [...list, oid]);
  const showOptions = product.options === 'sandwich' || product.options === 'meal';

  const add = () => {
    addToCart({
      productId: product.id, name: product.name, image: product.image,
      sizeId: size.id, sizeLabel: product.sizes.length > 1 ? size.label : '',
      unitPrice: size.price, qty, options: chosen.map(({ id: oid, label, price }) => ({ id: oid, label, price })), note: note.trim(),
    });
    navigate(-1);
  };

  return (
    <div className="product-page container">
      <nav className="breadcrumb" aria-label="مسار التنقل">
        <Link to="/">الرئيسية</Link><Icon name="chevronLeft" size={16} />
        <Link to="/menu">المنيو</Link><Icon name="chevronLeft" size={16} />
        <Link to={`/menu#${product.cat}`}>{cat?.name}</Link>
      </nav>

      <div className="product-layout">
        <div className="product-media">
          {product.image ? <img src={product.image} alt={product.name} width="800" height="800" /> : <div className="pc-placeholder"><Icon name="image" /></div>}
          <button type="button" className="icon-btn product-back hide-desktop" onClick={() => navigate(-1)} aria-label="رجوع"><Icon name="chevronRight" /></button>
        </div>

        <div className="product-info">
          <div className="stack gap-sm">
            {product.badge && <div><Badge type={product.badge} /></div>}
            <h1 className="display-m">{product.name}</h1>
            <p className="body-l muted">{product.desc}</p>
            <p className="price-l">{currency(size.price)}{product.sizes.length > 1 && <span className="body-s subtle"> · {size.label}</span>}</p>
          </div>

          {product.soldOut && <Notice tone="warning" icon="alert">الصنف ده خلص النهارده — تقدر تختار صنف تاني من نفس القسم.</Notice>}

          {product.sizes.length > 1 && (
            <fieldset className="opt-group">
              <legend className="opt-group__title">اختار المقاس <span className="badge badge--muted">مطلوب</span></legend>
              {product.sizes.map((s) => (
                <OptionRow key={s.id} name="size" checked={sizeId === s.id} onChange={() => setSizeId(s.id)} label={s.label} price={s.price - product.sizes[0].price} />
              ))}
            </fieldset>
          )}

          {showOptions && (
            <>
              <fieldset className="opt-group">
                <legend className="opt-group__title">إضافات <span className="badge badge--muted">اختياري</span></legend>
                {OPTION_GROUPS.extras.map((o) => (
                  <OptionRow key={o.id} type="checkbox" checked={extras.includes(o.id)} onChange={() => toggle(extras, setExtras, o.id)} label={o.label} price={o.price} />
                ))}
              </fieldset>
              <fieldset className="opt-group">
                <legend className="opt-group__title">صوصات <span className="badge badge--muted">اختياري</span></legend>
                {OPTION_GROUPS.sauces.map((o) => (
                  <OptionRow key={o.id} type="checkbox" checked={sauces.includes(o.id)} onChange={() => toggle(sauces, setSauces, o.id)} label={o.label} price={o.price} />
                ))}
              </fieldset>
              <fieldset className="opt-group">
                <legend className="opt-group__title">مشروب <span className="badge badge--muted">اختياري</span></legend>
                {OPTION_GROUPS.drinks.map((o) => (
                  <OptionRow key={o.id} name="drink" checked={drink === o.id} onChange={() => setDrink(o.id)} label={o.label} price={o.price} />
                ))}
              </fieldset>
            </>
          )}

          <div className="field">
            <label htmlFor="note">ملاحظات للمطبخ <span className="optional">(اختياري)</span></label>
            <textarea id="note" className="textarea" maxLength={140} value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثلًا: من غير خيار مخلل" />
            <span className="field-helper">{note.length}/140</span>
          </div>

          <div className="add-bar">
            <Stepper value={qty} onChange={setQty} min={1} max={20} />
            <button type="button" className="btn btn--primary btn--lg grow" disabled={product.soldOut || !orderingOpen} onClick={add}>
              {product.soldOut ? 'مش متاح' : !orderingOpen ? (ordering.reason || 'الطلب متوقف مؤقتًا') : <>أضف للسلة · {currency(total)}</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
