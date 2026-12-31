import { entries } from '../data/discovery.mjs';
const site = 'https://www.michalrebekahart.com';
const stable = ['', 'our-story', 'journal', 'commissions', 'contact', 'privacy-policy', 'journal/choosing-between-watercolour-and-oil-paintings', 'journal/what-to-think-about-before-commissioning-a-personal-painting', 'journal/how-to-display-original-artwork-in-a-small-room', 'journal/how-to-care-for-a-watercolour-painting', 'journal/how-to-choose-a-frame-for-an-original-painting', 'journal/what-makes-original-art-a-meaningful-gift', 'journal/choosing-colours-in-artwork-to-complement-your-home', 'journal/how-to-build-a-collection-of-original-art-slowly', 'journal/what-to-consider-when-commissioning-a-childrens-book-illustration', 'journal/how-natural-light-affects-the-way-we-see-paintings', 'journal/choosing-artwork-for-a-quiet-reading-corner', 'journal/how-to-hang-artwork-at-the-right-height', 'journal/what-makes-a-good-reference-photograph-for-an-art-commission', 'artwork-and-commissions', 'artwork-guide', 'art-for-businesses'];
export const GET = () => {
  const urls = [...new Set([...stable, ...entries.map(entry => entry.slug)])];
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(path => '<url><loc>' + site + '/' + (path ? path + '/' : '') + '</loc></url>').join('\n')
    + '\n</urlset>';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
