import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus, Search, X, Send, CheckCircle, Bell, Facebook, Phone, MessageCircle, HelpCircle, FileText, Printer, MapPin, ArrowUp, Cloud, CloudOff, Loader2 } from 'lucide-react';
import { Product, CartItem, Topping, Order, OrderStatus, ContactMethod } from '../types';
import { CONTACT_OPTIONS } from '../constants';
import { useStore } from '../services/store';

const CustomerView: React.FC = () => {
  const { products, categories, config, addOrder, formatPrice, orders, isOnline } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [tempToppings, setTempToppings] = useState<Topping[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isOrderLookupOpen, setIsOrderLookupOpen] = useState(false);
  const [orderLookupId, setOrderLookupId] = useState('');
  const [foundOrder, setFoundOrder] = useState<Order | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  
  // New Customer Info State
  const [customerName, setCustomerName] = useState('');
  const [contactMethod, setContactMethod] = useState<ContactMethod>(ContactMethod.PHONE);
  const [contactValue, setContactValue] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');

  // Success & Loading State
  const [successOrder, setSuccessOrder] = useState<Order | null>(null);
  // SOLUTION 2: LOCK UI DURING SUBMISSION
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load cart from local storage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('customer_cart');
    if (savedCart) setCart(JSON.parse(savedCart));
  }, []);

  // Save cart to local storage
  useEffect(() => {
    localStorage.setItem('customer_cart', JSON.stringify(cart));
  }, [cart]);

  // Handle Scroll for "Back to Top" button
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredProducts = products.filter(p => 
    p.isAvailable &&
    (selectedCategory === 'all' || p.category === selectedCategory) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddToCart = () => {
    if (!selectedProduct) return;
    const newItem: CartItem = {
      ...selectedProduct,
      cartId: Math.random().toString(36).substr(2, 9),
      quantity,
      selectedToppings: tempToppings,
      note
    };
    setCart([...cart, newItem]);
    setSelectedProduct(null);
    setTempToppings([]);
    setQuantity(1);
    setNote('');
  };

  const removeFromCart = (cartId: string) => {
    setCart(cart.filter(item => item.cartId !== cartId));
  };

  const cartTotalUSD = cart.reduce((sum, item) => {
    const toppingTotal = item.selectedToppings.reduce((tSum, t) => tSum + t.price, 0);
    return sum + (item.price + toppingTotal) * item.quantity;
  }, 0);

  const generateTelegramUrl = (order: Order) => {
    const formatUSD = (val: number) => `$${val.toFixed(2)}`;
    
    const orderDetails = order.items.map((item, idx) => 
      `${idx + 1}. ${item.name} (x${item.quantity}) - ${formatUSD(item.price * item.quantity)}\n` +
      `${item.selectedToppings.length ? `   + ${item.selectedToppings.map(t => t.name).join(', ')}\n` : ''}` +
      `${item.note ? `   Note: ${item.note}\n` : ''}`
    ).join('');

    const message = 
      `🔥 ĐƠN HÀNG MỚI #${order.id.slice(-4).toUpperCase()}\n` +
      `--------------------------------\n` +
      `👤 Khách: ${order.customerName}\n` +
      `📞 LH: ${order.contactMethod} - ${order.contactValue}\n` +
      `${order.deliveryAddress ? `📍 Đ/C: ${order.deliveryAddress}\n` : ''}` +
      `--------------------------------\n` +
      orderDetails +
      `--------------------------------\n` +
      `💰 TỔNG CỘNG: ${formatUSD(order.totalAmount)}\n` +
      `⏰ Thời gian: ${new Date(order.createdAt).toLocaleString('vi-VN')}`;

    return `https://t.me/${config.telegramUsername}?text=${encodeURIComponent(message)}`;
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (!customerName.trim() || !contactValue.trim()) {
      alert("Vui lòng nhập tên và thông tin liên hệ!");
      return;
    }

    if (isSubmitting) return;
    
    setIsSubmitting(true);
    
    try {
      const tempId = Math.random().toString(36).substr(2, 9);
      
      const newOrder: Order = {
        id: tempId,
        items: cart,
        totalAmount: cartTotalUSD,
        status: OrderStatus.PENDING,
        createdAt: Date.now(),
        customerName: customerName,
        contactMethod: contactMethod,
        contactValue: contactValue,
        deliveryAddress: deliveryAddress,
        tableNumber: 'Online'
      };

      const finalOrder = await addOrder(newOrder);
      
      setCart([]);
      setIsCartOpen(false);
      setSuccessOrder(finalOrder);
    } catch (error) {
      console.error("Order failed", error);
      alert("Có lỗi xảy ra khi đặt hàng. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOrderLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderLookupId.trim()) return;
    const found = orders.find(o => o.id.toLowerCase().endsWith(orderLookupId.toLowerCase()));
    setFoundOrder(found || null);
    if (!found) alert('Không tìm thấy đơn hàng với mã này!');
  };

  if (successOrder) {
    const telegramLink = generateTelegramUrl(successOrder);
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="bg-green-100 p-6 rounded-full mb-6">
          <CheckCircle size={64} className="text-green-500" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Đặt hàng thành công!</h1>
        <p className="text-gray-500 mb-8 max-w-xs">
          Đơn hàng <strong>#{successOrder.id.slice(-4).toUpperCase()}</strong> đã được ghi nhận. Vui lòng gửi thông tin cho CSKH để xác nhận thanh toán.
        </p>
        
        <a 
          href={telegramLink}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-blue-500 hover:bg-blue-600 text-white w-full max-w-sm py-4 rounded-xl font-bold shadow-lg flex items-center justify-center gap-2 mb-4 transition-transform active:scale-95"
        >
          <Send size={24} /> Gửi CSKH (Telegram)
        </a>

        <button 
          onClick={() => {
            setSuccessOrder(null);
            setCustomerName('');
            setContactValue('');
            setDeliveryAddress('');
          }}
          className="text-gray-500 hover:text-gray-800 underline"
        >
          Quay lại trang chủ
        </button>
      </div>
    );
  }

  const currentItemTotal = selectedProduct ? formatPrice( (selectedProduct.price + tempToppings.reduce((a,b) => a+b.price, 0)) * quantity ) : null;
  const totalPrice = formatPrice(cartTotalUSD);

  return (
    <div className="pb-24 bg-gray-50 min-h-screen flex flex-col relative">
      
      {/* 1. Marquee */}
      {config.notificationText && (
        <div className="sticky top-0 z-50 bg-yellow-100 text-yellow-800 text-sm py-2 overflow-hidden whitespace-nowrap border-b border-yellow-200 shadow-sm h-9">
           <div className="animate-marquee inline-block px-4 font-medium">
             <Bell size={14} className="inline mr-2 mb-0.5" />
             {config.notificationText}
           </div>
        </div>
      )}

      {/* 2. Banner */}
      {config.bannerUrl && (
        <div className="w-full h-40 md:h-60 relative overflow-hidden">
          <img src={config.bannerUrl} alt="Banner" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <div className="text-center text-white p-4">
              <h1 className="text-3xl font-bold drop-shadow-md">{config.storeName}</h1>
              <p className="opacity-90 drop-shadow-sm flex items-center justify-center gap-1 text-sm mt-1">
                 <MapPin size={14} /> {config.storeAddress}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 3. Header & Filter */}
      <div className="sticky top-9 z-40 bg-white shadow-sm border-b">
        <div className="p-4 flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm món ăn..." 
              className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-lg outline-none focus:ring-2 focus:ring-orange-500 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button 
            className="relative p-2 bg-orange-100 text-orange-600 rounded-lg hover:bg-orange-200 transition-colors"
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingCart size={24} />
            {cart.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full font-bold shadow-sm">
                {cart.length}
              </span>
            )}
          </button>
        </div>
        
        <div className="flex overflow-x-auto pb-2 px-4 gap-2 no-scrollbar">
          <button 
            className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${selectedCategory === 'all' ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
            onClick={() => setSelectedCategory('all')}
          >
            Tất cả
          </button>
          {categories.map(c => (
            <button 
              key={c.id}
              className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${selectedCategory === c.name ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              onClick={() => setSelectedCategory(c.name)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Product List */}
      <div className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredProducts.map(product => (
          <div 
            key={product.id} 
            className="bg-white rounded-xl shadow-sm overflow-hidden flex flex-col active:scale-[0.98] transition-transform duration-200 border border-gray-100"
            onClick={() => {
              setSelectedProduct(product);
              setQuantity(1);
              setTempToppings([]);
              setNote('');
            }}
          >
            <div className="aspect-square w-full relative overflow-hidden bg-gray-100">
              <img src={product.image} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
              {!product.isAvailable && (
                 <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <span className="bg-black text-white px-3 py-1 text-xs font-bold rounded uppercase">Hết hàng</span>
                 </div>
              )}
            </div>
            <div className="p-3 flex-1 flex flex-col">
              <h3 className="font-bold text-gray-800 text-sm line-clamp-2 leading-tight mb-1">{product.name}</h3>
              <p className="text-xs text-gray-500 line-clamp-2 mb-2 flex-1">{product.description}</p>
              <div className="flex justify-between items-end mt-auto">
                 <div className="flex flex-col">
                   <span className="font-bold text-lg text-orange-600">${product.price.toFixed(2)}</span>
                   <span className="text-[10px] text-gray-400">{Math.round(product.price * config.exchangeRateKHR / 100) * 100}៛</span>
                 </div>
                 <div className="bg-orange-100 text-orange-600 p-1.5 rounded-lg">
                   <Plus size={16} />
                 </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredProducts.length === 0 && (
         <div className="text-center py-10 text-gray-400">
           <Search size={40} className="mx-auto mb-2 opacity-50"/>
           <p>Không tìm thấy món ăn nào</p>
         </div>
      )}

      {/* 5. Product Detail Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end md:items-center justify-center animate-fade-in backdrop-blur-sm">
          <div className="bg-white w-full md:max-w-md md:rounded-2xl rounded-t-2xl max-h-[90vh] overflow-y-auto animate-slide-up flex flex-col shadow-2xl">
            <div className="relative">
              <img src={selectedProduct.image} alt={selectedProduct.name} className="w-full h-56 object-cover" />
              <button 
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 bg-white/90 p-2 rounded-full shadow-lg text-gray-800 hover:bg-white"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{selectedProduct.name}</h2>
                <p className="text-gray-500 text-sm mt-1">{selectedProduct.description}</p>
                <div className="mt-2 text-xl font-bold text-orange-600">${selectedProduct.price.toFixed(2)}</div>
              </div>

              {selectedProduct.toppings && selectedProduct.toppings.length > 0 && (
                <div>
                   <h3 className="font-bold text-gray-800 mb-2">Thêm topping:</h3>
                   <div className="space-y-2">
                     {selectedProduct.toppings.map(t => {
                       const isSelected = tempToppings.some(item => item.id === t.id);
                       return (
                         <div 
                           key={t.id}
                           className={`flex justify-between items-center p-3 rounded-lg border cursor-pointer transition-all ${isSelected ? 'border-orange-500 bg-orange-50' : 'border-gray-200'}`}
                           onClick={() => {
                             if (isSelected) setTempToppings(tempToppings.filter(item => item.id !== t.id));
                             else setTempToppings([...tempToppings, t]);
                           }}
                         >
                           <span className="text-sm font-medium">{t.name}</span>
                           <span className="text-sm text-gray-600">+${t.price}</span>
                         </div>
                       );
                     })}
                   </div>
                </div>
              )}

              <div>
                <h3 className="font-bold text-gray-800 mb-2">Ghi chú:</h3>
                <input 
                  type="text" 
                  placeholder="VD: Không hành, ít đường..." 
                  className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-orange-500"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-between border-t pt-4">
                 <div className="flex items-center gap-3">
                   <button 
                     onClick={() => setQuantity(Math.max(1, quantity - 1))}
                     className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100"
                   >
                     <Minus size={16} />
                   </button>
                   <span className="font-bold text-lg w-6 text-center">{quantity}</span>
                   <button 
                      onClick={() => setQuantity(quantity + 1)}
                      className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100"
                   >
                     <Plus size={16} />
                   </button>
                 </div>
                 <div className="text-right">
                   <div className="text-xs text-gray-500">Tạm tính</div>
                   <div className="font-bold text-lg text-orange-600">{currentItemTotal?.usd}</div>
                 </div>
              </div>

              <button 
                onClick={handleAddToCart}
                className="w-full bg-orange-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-orange-200 hover:bg-orange-700 active:scale-[0.98] transition-all"
              >
                Thêm vào giỏ hàng - {currentItemTotal?.usd}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Cart Sidebar */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsCartOpen(false)}></div>
          <div className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col animate-slide-left">
            <div className="p-4 border-b flex justify-between items-center bg-gray-50">
               <h2 className="font-bold text-lg flex items-center gap-2">
                 <ShoppingCart /> Giỏ hàng ({cart.length})
               </h2>
               <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-gray-200 rounded-full"><X size={20}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-20 text-gray-400 flex flex-col items-center">
                  <ShoppingCart size={64} className="mb-4 opacity-20"/>
                  <p>Giỏ hàng đang trống</p>
                  <button onClick={() => setIsCartOpen(false)} className="mt-4 text-orange-600 font-bold hover:underline">
                    Quay lại chọn món
                  </button>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.cartId} className="flex gap-3 border-b pb-4 last:border-0 animate-fade-in">
                    <img src={item.image} className="w-16 h-16 rounded object-cover border" alt="" />
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                         <h4 className="font-bold text-gray-800 text-sm">{item.name}</h4>
                         <button onClick={() => removeFromCart(item.cartId)} className="text-gray-400 hover:text-red-500"><X size={16}/></button>
                      </div>
                      {item.selectedToppings.length > 0 && (
                        <p className="text-xs text-gray-500 line-clamp-1">
                          + {item.selectedToppings.map(t => t.name).join(', ')}
                        </p>
                      )}
                      {item.note && <p className="text-xs text-orange-600 italic">"{item.note}"</p>}
                      <div className="flex justify-between items-end mt-1">
                        <span className="text-xs text-gray-500">x{item.quantity}</span>
                        <span className="font-bold text-sm">
                          ${((item.price + item.selectedToppings.reduce((a,b)=>a+b.price, 0)) * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-4 bg-gray-50 border-t space-y-3">
                 <div className="bg-white p-3 rounded-lg border space-y-2">
                    <h3 className="font-bold text-sm text-gray-700 mb-2">Thông tin giao hàng</h3>
                    <input 
                      type="text" 
                      placeholder="Tên của bạn (*)" 
                      className="w-full border-b border-gray-300 p-1 text-sm outline-none focus:border-orange-500 bg-transparent"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                    <div className="flex gap-2">
                       <select 
                         className="border-b border-gray-300 p-1 text-sm outline-none bg-transparent w-1/3"
                         value={contactMethod}
                         onChange={(e) => setContactMethod(e.target.value as ContactMethod)}
                       >
                         {CONTACT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                       </select>
                       <input 
                        type="text" 
                        placeholder="Số ĐT / Username (*)" 
                        className="flex-1 border-b border-gray-300 p-1 text-sm outline-none focus:border-orange-500 bg-transparent"
                        value={contactValue}
                        onChange={(e) => setContactValue(e.target.value)}
                      />
                    </div>
                    <input 
                      type="text" 
                      placeholder="Địa chỉ / Số bàn (Tùy chọn)" 
                      className="w-full border-b border-gray-300 p-1 text-sm outline-none focus:border-orange-500 bg-transparent"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                    />
                 </div>

                 <div className="flex justify-between items-center text-sm">
                   <span className="text-gray-500">Tổng cộng (USD)</span>
                   <span className="text-xl font-bold text-gray-900">{totalPrice.usd}</span>
                 </div>
                 <div className="flex justify-between items-center text-xs text-gray-500">
                    <span>Quy đổi: {totalPrice.khr} / {totalPrice.vnd}</span>
                 </div>
                 
                 <button 
                   onClick={handleCheckout}
                   disabled={isSubmitting}
                   className="w-full bg-orange-600 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-orange-700 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:bg-gray-400"
                 >
                   {isSubmitting ? <Loader2 className="animate-spin" /> : <CheckCircle />}
                   {isSubmitting ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
                 </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. Floating Action Buttons */}
      <div className="fixed bottom-6 right-4 flex flex-col gap-3 z-30">
        {showScrollTop && (
          <button 
            onClick={scrollToTop}
            className="w-12 h-12 bg-white text-gray-600 rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 transition-all border border-gray-200"
          >
            <ArrowUp size={24} />
          </button>
        )}
        
        <button 
          onClick={() => setIsOrderLookupOpen(true)}
          className="w-12 h-12 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-blue-700 transition-all active:scale-90"
        >
          <FileText size={24} />
        </button>

        <button 
          onClick={() => setIsContactOpen(true)}
          className="w-12 h-12 bg-orange-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-orange-700 transition-all active:scale-90 animate-bounce-slow"
        >
          <Phone size={24} />
        </button>
      </div>

      {/* 8. Contact Modal */}
      {isContactOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setIsContactOpen(false)}>
           <div className="bg-white rounded-2xl w-full max-w-sm p-6 animate-scale-up shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-gray-800">Liên hệ hỗ trợ</h3>
                <p className="text-gray-500 text-sm mt-1">Chúng tôi luôn sẵn sàng hỗ trợ bạn</p>
              </div>
              <div className="space-y-3">
                {config.contactLinks.filter(l => l.isActive).map(link => (
                  <a 
                    key={link.id}
                    href={link.value} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-4 p-3 rounded-xl border hover:bg-gray-50 transition-colors"
                  >
                     <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                       {link.platform === 'Facebook' && <Facebook size={20} className="text-blue-600"/>}
                       {link.platform === 'Zalo' && <MessageCircle size={20} className="text-blue-500"/>}
                       {link.platform === 'Telegram' && <Send size={20} className="text-sky-500"/>}
                       {link.platform === 'Hotline' && <Phone size={20} className="text-red-500"/>}
                       {link.platform === 'WeChat' && <MessageCircle size={20} className="text-green-600"/>}
                     </div>
                     <div>
                       <div className="font-bold text-gray-800">{link.label}</div>
                       <div className="text-xs text-gray-500">{link.value.replace('https://', '').replace('tel:', '')}</div>
                     </div>
                  </a>
                ))}
              </div>
              <button onClick={() => setIsContactOpen(false)} className="mt-6 w-full py-2 text-gray-500 hover:bg-gray-100 rounded-lg">Đóng</button>
           </div>
        </div>
      )}

      {/* 9. Order Lookup Modal */}
      {isOrderLookupOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setIsOrderLookupOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 animate-scale-up shadow-2xl" onClick={e => e.stopPropagation()}>
             <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><Search size={20}/> Tra cứu đơn hàng</h3>
             <form onSubmit={handleOrderLookup} className="relative mb-4">
               <input 
                 type="text" 
                 placeholder="Nhập 4 số cuối mã đơn (VD: AB12)"
                 className="w-full border border-gray-300 rounded-lg p-3 pr-10 outline-none focus:ring-2 focus:ring-blue-500 uppercase font-mono"
                 value={orderLookupId}
                 onChange={(e) => setOrderLookupId(e.target.value)}
                 autoFocus
               />
               <button type="submit" className="absolute right-2 top-2 p-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200">
                 <Search size={20} />
               </button>
             </form>

             {foundOrder && (
               <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-sm">
                 <p><strong>Trạng thái:</strong> <span className="font-bold text-blue-600">{foundOrder.status}</span></p>
                 <p><strong>Ngày đặt:</strong> {new Date(foundOrder.createdAt).toLocaleString('vi-VN')}</p>
                 <p><strong>Tổng tiền:</strong> {formatPrice(foundOrder.totalAmount).usd}</p>
                 <div className="mt-2 pt-2 border-t border-dashed">
                   {foundOrder.items.map((i, idx) => (
                     <div key={idx} className="flex justify-between text-xs text-gray-600 mb-1">
                       <span>{i.quantity}x {i.name}</span>
                       <span>${(i.price * i.quantity).toFixed(2)}</span>
                     </div>
                   ))}
                 </div>
               </div>
             )}
             
             <button onClick={() => { setIsOrderLookupOpen(false); setFoundOrder(null); setOrderLookupId(''); }} className="mt-4 w-full py-2 text-gray-500 hover:bg-gray-100 rounded-lg">Đóng</button>
          </div>
        </div>
      )}
      
      {/* 10. Status Bar (Online/Offline) */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t py-1 px-4 text-[10px] text-gray-400 flex justify-between items-center z-20">
         <span>Build: v1.0.2</span>
         <span className={`flex items-center gap-1 ${isOnline ? 'text-green-500' : 'text-orange-500'}`}>
           {isOnline ? <Cloud size={10} /> : <CloudOff size={10} />}
           {isOnline ? 'Online (Firebase)' : 'Offline (Local)'}
         </span>
      </div>

    </div>
  );
};

export default CustomerView;