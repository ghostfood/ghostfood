export const decades = [
  { path: '20s', years: '2020-2029', background: 'bg-2020-2029' },
  { path: '10s', years: '2010-2019', background: 'bg-2010-2019' },
  { path: '00s', years: '2000-2009', background: 'bg-2000-2009' },
  { path: '90s', years: '1990-1999', background: 'bg-favourites-ukcharthits-nineties' },
  { path: '80s', years: '1980-1989', background: 'bg-favourites-ukcharthits-eighties' },
  { path: '70s', years: '1970-1979', background: 'bg-favourites-ukcharthits-seventies' },
];

const start = '<!-- More Favourites: start -->';
const end = '<!-- More Favourites: end -->';

export function replaceFavouritesNavigation(html, current) {
  if (!decades.some(({ path }) => path === current)) throw new Error(`Unknown decade: ${current}`);
  const first = html.indexOf(start);
  const last = html.indexOf(end);
  if (first === -1 || last < first || html.indexOf(start, first + 1) !== -1 ||
      html.indexOf(end, last + 1) !== -1) {
    throw new Error(`Expected exactly one More Favourites block on ${current}`);
  }
  const cards = decades.map(({ path, years, background }) => `      <div class="col-12 col-sm-6 col-md-4">
        <a href="/music/faves/${path}/" class="card box-pictorial">
          <div class="box-pictorial-bg ${background}"></div>
          <span class="card-img-overlay content-caption subject-title">Favourites of<br>${years}</span>
        </a>
      </div>`).join('\n');
  const navigation = `${start}
<nav class="container py-5" aria-label="Favourites decade by decade">
  <div class="row">
    <div class="col-12 text-center">
      <h3>Favourites decade by decade</h3>
      <p class="py-2 m-auto text-center mb-4">Explore favourite tracks from every decade.</p>
    </div>
${cards}
  </div>
</nav>
${end}`;
  return html.slice(0, first) + navigation + html.slice(last + end.length);
}
