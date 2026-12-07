/** Shared Prisma include shapes + response serializers. */

export const productInclude = {
  images: { orderBy: { sortOrder: 'asc' } },
  sizes: { orderBy: { size: 'asc' } },
  colors: true,
  category: true,
  collection: true,
};

export function serializeProduct(p) {
  if (!p) return null;
  const sizes = (p.sizes || []).map((s) => ({ id: s.id, size: s.size, stock: s.stock }));
  const images = (p.images || []).map((i) => ({ id: i.id, url: i.url, alt: i.alt }));
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    sku: p.sku,
    description: p.description,
    highlights: p.highlights ? p.highlights.split('\n').filter(Boolean) : [],
    specifications: safeJson(p.specifications, []),
    material: p.material,
    department: p.department,
    gender: p.gender,
    price: p.price,
    mrp: p.mrp,
    discountPercent: p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0,
    rating: p.rating,
    reviewCount: p.reviewCount,
    isNew: p.isNew,
    isBestseller: p.isBestseller,
    isFeatured: p.isFeatured,
    isActive: p.isActive,
    soldCount: p.soldCount,
    inStock: sizes.some((s) => s.stock > 0),
    totalStock: sizes.reduce((sum, s) => sum + s.stock, 0),
    image: images[0]?.url || null,
    images,
    sizes,
    colors: (p.colors || []).map((c) => ({ id: c.id, name: c.name, hex: c.hex })),
    category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
    collection: p.collection
      ? { id: p.collection.id, title: p.collection.title, slug: p.collection.slug }
      : null,
    createdAt: p.createdAt,
  };
}

export function serializeOrder(o) {
  if (!o) return null;
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    subtotal: o.subtotal,
    discount: o.discount,
    shippingFee: o.shippingFee,
    tax: o.tax,
    total: o.total,
    couponCode: o.couponCode,
    trackingId: o.trackingId,
    createdAt: o.createdAt,
    address: {
      fullName: o.fullName,
      phone: o.phone,
      email: o.email,
      line1: o.line1,
      line2: o.line2,
      city: o.city,
      state: o.state,
      pincode: o.pincode,
    },
    items: (o.items || []).map((i) => ({
      id: i.id,
      productId: i.productId,
      name: i.name,
      brand: i.brand,
      image: i.image,
      size: i.size,
      color: i.color,
      price: i.price,
      quantity: i.quantity,
      customDesign: safeJson(i.customDesign, null),
    })),
    user: o.user ? { id: o.user.id, name: o.user.name, email: o.user.email } : null,
    payment: o.payment || null,
  };
}

export function safeJson(value, fallback) {
  if (value == null) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
