import { useParams, Link } from 'react-router-dom';

const CONTENT: Record<string, { title: string; body: string[] }> = {
  about: {
    title: 'About SOLEVERSE',
    body: [
      'SOLEVERSE is a premium footwear brand built around comfort, craft and clean design. We design sneakers and lifestyle shoes for everyday movement.',
      'Our products are made with honest materials, thoughtful cushioning and silhouettes that stay relevant beyond trends.',
      'Designed in Bengaluru. Delivered across India.',
    ],
  },
  'shipping-policy': {
    title: 'Shipping Policy',
    body: [
      'We ship across most serviceable PIN codes in India.',
      'Orders are typically processed within 24-48 hours. Delivery takes 2-6 business days depending on location.',
      'Free delivery is available on eligible orders above ₹1,499. A flat shipping fee applies to smaller orders.',
    ],
  },
  'return-policy': {
    title: 'Return & Exchange Policy',
    body: [
      'We offer a 7-day exchange/return window from the date of delivery for unused products in original packaging.',
      'Custom-made 3D Studio pairs are non-returnable unless there is a manufacturing defect.',
      'Refunds are processed to the original payment method within 5-7 working days after inspection.',
    ],
  },
  faq: {
    title: 'Frequently Asked Questions',
    body: [
      'How do I track my order? Use the Track Order page with your order number and email.',
      'Do you offer Cash on Delivery? Yes, COD is available on eligible orders.',
      'How do I choose my size? Use the size guide on each product page. If you are between sizes, size up for sneakers.',
      'Are prices inclusive of GST? Yes, all prices shown are inclusive of GST.',
    ],
  },
  contact: {
    title: 'Contact Us',
    body: [
      'Email: care@soleverse.in',
      'Phone: +91 90000 12345',
      'Address: 4th Floor, Design House, Vittal Mallya Road, Bengaluru 560001',
      'Support hours: Mon-Sat, 10:00 AM to 6:00 PM IST.',
    ],
  },
  'privacy-policy': {
    title: 'Privacy Policy',
    body: [
      'We collect information you provide when creating an account, placing orders, or contacting support.',
      'Your data is used to process orders, provide support, and improve your shopping experience. We do not sell personal data.',
      'Payments are processed securely through trusted payment providers.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'By using SOLEVERSE, you agree to use the site lawfully and provide accurate information when placing orders.',
      'Prices, availability and offers may change without prior notice. Orders are confirmed only after successful placement.',
      'For disputes or support, contact care@soleverse.in.',
    ],
  },
  'size-guide': {
    title: 'Size Guide',
    body: [
      'Measure your foot heel-to-toe while standing. Compare with the chart on the product page.',
      'UK 6 = 24.5 cm, UK 7 = 25.4 cm, UK 8 = 26.2 cm, UK 9 = 27.1 cm, UK 10 = 27.9 cm, UK 11 = 28.8 cm.',
      'If you are between sizes, we recommend sizing up for sneakers and running shoes.',
    ],
  },
};

export default function InfoPage() {
  const { slug } = useParams();
  const page = (slug && CONTENT[slug]) || null;
  if (!page) {
    return (
      <div className="container-x py-16 text-center">
        <h1 className="font-sora text-2xl font-semibold">Page not found</h1>
        <Link to="/" className="mt-4 inline-block text-accent underline">Go home</Link>
      </div>
    );
  }
  return (
    <div className="container-x py-12">
      <div className="mx-auto max-w-3xl rounded-3xl border border-line bg-white p-7 sm:p-10">
        <p className="label mb-2">SOLEVERSE</p>
        <h1 className="font-sora text-2xl font-semibold sm:text-3xl">{page.title}</h1>
        <div className="mt-6 space-y-4">
          {page.body.map((p, i) => (
            <p key={i} className="text-[14px] leading-relaxed text-muted">{p}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
