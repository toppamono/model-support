(() => {
  const menu = document.getElementById('tool-menu');
  const plan = document.getElementById('plan-tool');
  const resources = document.getElementById('resource-tool');
  const curriculum = document.getElementById('curriculum-tool');
  const views = {menu, plan, resources, curriculum};
  const titles = {menu: document.title, plan: 'モデル分類型支援', resources: 'こども社会資源ナビ｜杉並区版', curriculum: '教育課程届作成ツール｜特別支援教室'};
  const offsets = {};
  let current;
  history.scrollRestoration = 'manual';
  function route() {
    const hash = location.hash.slice(1);
    const next = hash === 'inputs' ? 'plan' : Object.hasOwn(views,hash) ? hash : 'menu';
    if (next === current) return;
    if (current) offsets[current] = scrollY;
    if (next === 'resources' && !resources.shadowRoot) {
      // Keep the standalone tool's form IDs and styles local to its own tree.
      const root = resources.attachShadow({mode:'open'});
      root.append(document.getElementById('resource-template').content.cloneNode(true));
      initResourceNavi(root);
    }
    for (const [key,view] of Object.entries(views)) view.hidden = key !== next;
    // Mount once so returning to the menu preserves the draft without storing it.
    if (next === 'curriculum' && !curriculum.firstElementChild) {
      const frame = document.createElement('iframe');
      frame.title = '教育課程届作成ツール';
      frame.src = './curriculum.html';
      curriculum.append(frame);
    }
    document.title = titles[next];
    const target = next === 'menu' && current ? menu.querySelector('a[href="#'+current+'"]') :
      (views[next].shadowRoot || views[next]).querySelector('h1, iframe');
    if (target) {
      if (target.tagName === 'H1') target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
    window.scrollTo(0,offsets[next] || 0);
    current = next;
  }
  window.addEventListener('hashchange',route);
  route();
})();
