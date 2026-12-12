const fileName = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
const isHomePage = fileName === 'index.html' || fileName === '';
const currentPage = fileName.replace(/\.html$/i, '');
const currentHash = location.hash.slice(1);

const navigation = [
  ['Home', 'home'],
  ['About Us', 'about'],
  ['Sports', 'sports'],
  ['Facilities', 'facilities'],
  ['Membership', 'membership'],
  ['Events', 'events'],
  ['Contact', 'contact'],
];

const destinationFor = (key) => {
  if (isHomePage) return `#${key}`;
  if (key === 'home') return 'index.html#home';
  if (key === 'about' || key === 'membership' || key === 'events' || key === 'contact') return `${key}.html`;
  return `index.html#${key}`;
};

class RallyHeader extends HTMLElement {
  connectedCallback() {
    if (this.dataset.ready) return;
    this.dataset.ready = 'true';
    const brandHref = isHomePage ? '#top' : 'index.html#top';

    this.innerHTML = `
      <nav class="navbar navbar-expand-lg" aria-label="Main navigation">
        <div class="container">
          <a class="navbar-brand brand" href="${brandHref}" aria-label="Rally Sports Club home">
            <span class="brand-mark"><i class="bi bi-lightning-charge-fill"></i></span>
            <span>rally<span class="brand-period">.</span><small>SPORTS CLUB</small></span>
          </a>
          <button class="navbar-toggler nav-toggle" type="button" aria-expanded="false" aria-controls="primary-menu" aria-label="Open navigation">
            <span class="toggle-lines"></span>
          </button>
          <div class="navbar-collapse" id="primary-menu">
            <ul class="navbar-nav mx-auto">
              ${navigation.map(([label, key]) => {
                const active = isHomePage
                  ? (currentHash ? currentHash === key : key === 'home')
                  : currentPage === key;
                const current = active ? ` class="nav-link is-active" aria-current="${isHomePage ? 'location' : 'page'}"` : ' class="nav-link"';
                return `<li class="nav-item"><a${current} href="${destinationFor(key)}">${label}</a></li>`;
              }).join('')}
            </ul>
            <div class="nav-cta">
              <a class="nav-login${currentPage === 'login' ? ' is-active' : ''}" href="login.html"${currentPage === 'login' ? ' aria-current="page"' : ''}>Login</a>
              <a class="btn btn-nav" href="signup.html">Sign Up <i class="bi bi-arrow-up-right"></i></a>
            </div>
          </div>
        </div>
      </nav>`;
  }
}

if (!customElements.get('rally-header')) customElements.define('rally-header', RallyHeader);
