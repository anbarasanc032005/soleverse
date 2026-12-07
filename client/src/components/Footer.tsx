import { Link } from 'react-router-dom';
import { Instagram, Mail, MapPin, Phone, Twitter, Youtube } from 'lucide-react';

const COLUMNS = [
  {
    title: 'Shop',
    links: [
      { label: "Men's Footwear", to: '/men' },
      { label: "Women's Footwear", to: '/women' },
      { label: "Kids' Footwear", to: '/kids' },
      { label: 'Collections', to: '/collections' },
      { label: '3D Sneaker Studio', to: '/studio' },
    ],
  },
  {
    title: 'Customer support',
    links: [
      { label: 'Track your order', to: '/track' },
      { label: 'Shipping policy', to: '/pages/shipping-policy' },
      { label: 'Return & exchange', to: '/pages/return-policy' },
      { label: 'FAQs', to: '/pages/faq' },
      { label: 'Contact us', to: '/pages/contact' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About SOLEVERSE', to: '/pages/about' },
      { label: 'Privacy policy', to: '/pages/privacy-policy' },
      { label: 'Terms & conditions', to: '/pages/terms' },
      { label: 'Size guide', to: '/pages/size-guide' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="container-x grid gap-12 py-14 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Link to="/" className="inline-flex items-center">
            <img src="/logo.svg" alt="SOLEVERSE" className="h-11 w-auto" />
          </Link>
          <p className="mt-1 font-grotesk text-[10.5px] uppercase tracking-[0.24em] text-muted">
            Step into your world.
          </p>
          <p className="mt-5 max-w-xs text-[13.5px] leading-relaxed text-muted">
            Premium sneakers and lifestyle footwear, designed in Bengaluru and made for the long walk
            home. Hand-finished details, honest materials, no noise.
          </p>

          <div className="mt-6 space-y-2.5 text-[12.5px] text-muted">
            <a href="mailto:care@soleverse.in" className="flex items-center gap-2.5 hover:text-ink">
              <Mail className="h-3.5 w-3.5" /> care@soleverse.in
            </a>
            <a href="tel:+919000012345" className="flex items-center gap-2.5 hover:text-ink">
              <Phone className="h-3.5 w-3.5" /> +91 90000 12345
            </a>
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> 4th Floor, Design House, Vittal Mallya
              Road, Bengaluru 560001
            </p>
          </div>

          <div className="mt-6 flex gap-2">
            {[Instagram, Twitter, Youtube].map((Icon, i) => (
              <a
                key={i}
                href="https://www.instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="SOLEVERSE social media"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-ink/20 hover:text-ink"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="label mb-4">{col.title}</h4>
            <ul className="space-y-2.5">
              {col.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-[13px] text-muted transition-colors hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-grotesk text-[10.5px] uppercase tracking-[0.16em] text-muted">
            © {new Date().getFullYear()} SOLEVERSE Retail Pvt Ltd · All prices in INR, inclusive of GST
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {['UPI', 'RuPay', 'VISA', 'Mastercard', 'Net Banking', 'COD'].map((method) => (
              <span
                key={method}
                className="rounded-md border border-line px-2 py-1 font-grotesk text-[9.5px] uppercase tracking-[0.1em] text-muted"
              >
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
