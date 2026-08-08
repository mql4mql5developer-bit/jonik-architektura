/*
  Panel administratora: cała logika w przeglądarce.

  Dlaczego tak: GitHub Pages serwuje wyłącznie pliki statyczne, więc nie ma
  serwera, na którym mógłby stać klasyczny CMS. Panel rozmawia bezpośrednio
  z REST API GitHuba, używając tokenu podanego przez administratora. Token
  leży w localStorage tej przeglądarki i nie jest wysyłany nigdzie indziej.

  Każdy zapis to commit. Po commicie GitHub Actions przebudowuje stronę.
*/

const STORAGE_KEY = 'jonik-admin-auth';
const BLOG_DIR = 'src/content/blog';
const BLOG_MEDIA_DIR = 'src/media/blog';
const GALLERY_JSON = 'src/data/galleries.json';
const REALIZACJE_DIR = 'src/media/realizacje';

/** Dłuższy bok zdjęcia po przeskalowaniu. Powyżej tego rozmiaru rosną tylko
    czas budowania i waga repozytorium, a nie jakość na ekranie. */
const MAX_EDGE = 1800;
const JPEG_QUALITY = 0.82;

type Auth = { owner: string; repo: string; branch: string; token: string };

type GalleryImage = { src: string; alt: string };
type GalleryCategory = {
  slug: string;
  title: string;
  summary: string;
  cover: string;
  images: GalleryImage[];
};
type GalleriesFile = { categories: GalleryCategory[] };

type PostMeta = {
  path: string;
  sha: string;
  slug: string;
  title: string;
  date: string;
  excerpt: string;
  draft: boolean;
};

/* ------------------------------------------------------------------ */
/* Pomocnicze                                                          */
/* ------------------------------------------------------------------ */

const $ = <T extends HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(selector));

const PL_MAP: Record<string, string> = {
  ą: 'a',
  ć: 'c',
  ę: 'e',
  ł: 'l',
  ń: 'n',
  ó: 'o',
  ś: 's',
  ź: 'z',
  ż: 'z',
};

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (char) => PL_MAP[char] ?? char)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

/** btoa() radzi sobie tylko z bajtami, więc UTF-8 trzeba zakodować ręcznie. */
function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(base64: string): string {
  const binary = atob(base64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function escapeYaml(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */
/* Warstwa GitHuba                                                     */
/* ------------------------------------------------------------------ */

class GitHub {
  constructor(private auth: Auth) {}

  private async call(path: string, init: RequestInit = {}) {
    const response = await fetch(`https://api.github.com${path}`, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${this.auth.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...init.headers,
      },
    });

    if (response.status === 401) throw new Error('Token został odrzucony. Sprawdź, czy nie wygasł.');
    if (response.status === 403)
      throw new Error('Brak uprawnień. Token musi mieć Contents: Read and write.');
    if (response.status === 404)
      throw new Error('Nie znaleziono repozytorium lub pliku. Sprawdź nazwę właściciela i repo.');
    if (response.status === 409)
      throw new Error('Ktoś zmienił ten plik w międzyczasie. Odśwież stronę i spróbuj ponownie.');
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      throw new Error(detail.message || `Błąd GitHuba (${response.status}).`);
    }
    return response;
  }

  private base() {
    return `/repos/${this.auth.owner}/${this.auth.repo}`;
  }

  async checkAccess() {
    const response = await this.call(this.base());
    const repo = await response.json();
    if (!repo.permissions?.push) {
      throw new Error('Ten token pozwala tylko czytać. Potrzebne jest uprawnienie do zapisu.');
    }
    return repo;
  }

  async listDir(path: string) {
    try {
      const response = await this.call(
        `${this.base()}/contents/${path}?ref=${encodeURIComponent(this.auth.branch)}`
      );
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      // Katalog może jeszcze nie istnieć, na przykład przy pierwszym wpisie.
      if (error instanceof Error && error.message.startsWith('Nie znaleziono')) return [];
      throw error;
    }
  }

  async readFile(path: string): Promise<{ content: string; sha: string }> {
    const response = await this.call(
      `${this.base()}/contents/${path}?ref=${encodeURIComponent(this.auth.branch)}`
    );
    const data = await response.json();
    return { content: fromBase64(data.content), sha: data.sha };
  }

  async writeText(path: string, text: string, message: string, sha?: string) {
    return this.writeBase64(path, toBase64(text), message, sha);
  }

  async writeBase64(path: string, base64: string, message: string, sha?: string) {
    const response = await this.call(`${this.base()}/contents/${path}`, {
      method: 'PUT',
      body: JSON.stringify({
        message,
        content: base64,
        branch: this.auth.branch,
        ...(sha ? { sha } : {}),
      }),
    });
    return response.json();
  }

  async deleteFile(path: string, sha: string, message: string) {
    await this.call(`${this.base()}/contents/${path}`, {
      method: 'DELETE',
      body: JSON.stringify({ message, sha, branch: this.auth.branch }),
    });
  }

  rawUrl(path: string) {
    const clean = path.startsWith('/') ? path.slice(1) : path;
    return `https://raw.githubusercontent.com/${this.auth.owner}/${this.auth.repo}/${this.auth.branch}/${clean}`;
  }
}

/* ------------------------------------------------------------------ */
/* Zdjęcia                                                             */
/* ------------------------------------------------------------------ */

/** Skaluje zdjęcie w przeglądarce przed wysłaniem. Telefony robią zdjęcia
    po kilkanaście megabajtów, a repozytorium nie jest magazynem plików. */
async function prepareImage(file: File): Promise<{ base64: string; blobUrl: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('Nie udało się przetworzyć zdjęcia.'))),
      'image/jpeg',
      JPEG_QUALITY
    );
  });

  const buffer = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (const byte of buffer) binary += String.fromCharCode(byte);

  return { base64: btoa(binary), blobUrl: URL.createObjectURL(blob) };
}

function mediaFileName(original: string, index: number): string {
  const stem = slugify(original.replace(/\.[^.]+$/, '')) || 'zdjecie';
  const stamp = Date.now().toString(36);
  return `${stem}-${stamp}${index > 0 ? `-${index}` : ''}.jpg`;
}

/* ------------------------------------------------------------------ */
/* Markdown                                                            */
/* ------------------------------------------------------------------ */

export type PostDraft = {
  title: string;
  date: string;
  excerpt: string;
  cover?: string;
  coverAlt?: string;
  gallery: GalleryImage[];
  tags: string[];
  draft: boolean;
  body: string;
};

export function buildMarkdown(post: PostDraft): string {
  const lines = ['---'];
  lines.push(`title: ${escapeYaml(post.title)}`);
  lines.push(`date: ${post.date}`);
  lines.push(`excerpt: ${escapeYaml(post.excerpt)}`);
  if (post.cover) {
    lines.push(`cover: ${post.cover}`);
    lines.push(`coverAlt: ${escapeYaml(post.coverAlt ?? '')}`);
  }
  if (post.gallery.length) {
    lines.push('gallery:');
    for (const image of post.gallery) {
      lines.push(`  - src: ${image.src}`);
      lines.push(`    alt: ${escapeYaml(image.alt)}`);
    }
  }
  if (post.tags.length) {
    lines.push('tags:');
    for (const tag of post.tags) lines.push(`  - ${escapeYaml(tag)}`);
  }
  if (post.draft) lines.push('draft: true');
  lines.push('---', '', post.body.trim(), '');
  return lines.join('\n');
}

/** Minimalny czytnik frontmattera. Obsługuje tylko to, co panel sam zapisuje. */
export function parseMarkdown(raw: string): PostDraft {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { title: '', date: todayISO(), excerpt: '', gallery: [], tags: [], draft: false, body: raw };
  }

  const [, front, body] = match;
  const post: PostDraft = {
    title: '',
    date: todayISO(),
    excerpt: '',
    gallery: [],
    tags: [],
    draft: false,
    body: body.trim(),
  };

  const unquote = (value: string) => {
    const trimmed = value.trim();
    if (/^'.*'$/.test(trimmed)) return trimmed.slice(1, -1).replace(/''/g, "'");
    if (/^".*"$/.test(trimmed)) return trimmed.slice(1, -1).replace(/\\"/g, '"');
    return trimmed;
  };

  const lines = front.split(/\r?\n/);
  let mode: 'none' | 'gallery' | 'tags' = 'none';

  for (const line of lines) {
    const topLevel = line.match(/^([a-zA-Z]+):\s*(.*)$/);

    if (topLevel) {
      const [, key, rawValue] = topLevel;
      const value = unquote(rawValue);
      mode = 'none';

      if (key === 'gallery' && !value) mode = 'gallery';
      else if (key === 'tags' && !value) mode = 'tags';
      else if (key === 'title') post.title = value;
      else if (key === 'date') post.date = value.slice(0, 10);
      else if (key === 'excerpt') post.excerpt = value;
      else if (key === 'cover') post.cover = value;
      else if (key === 'coverAlt') post.coverAlt = value;
      else if (key === 'draft') post.draft = value === 'true';
      continue;
    }

    if (mode === 'tags') {
      const tag = line.match(/^\s*-\s*(.+)$/);
      if (tag) post.tags.push(unquote(tag[1]));
      continue;
    }

    if (mode === 'gallery') {
      const src = line.match(/^\s*-\s*src:\s*(.+)$/);
      if (src) {
        post.gallery.push({ src: unquote(src[1]), alt: '' });
        continue;
      }
      const alt = line.match(/^\s*alt:\s*(.+)$/);
      if (alt && post.gallery.length) {
        post.gallery[post.gallery.length - 1].alt = unquote(alt[1]);
      }
    }
  }

  return post;
}

/* ------------------------------------------------------------------ */
/* Aplikacja                                                           */
/* ------------------------------------------------------------------ */

export function adminApp() {
  const loginView = $('[data-view="login"]')!;
  const appView = $('[data-view="app"]')!;
  const loginForm = $<HTMLFormElement>('[data-login-form]')!;
  const loginError = $('[data-login-error]')!;
  const loginStatus = $('[data-login-status]')!;
  const logoutButton = $<HTMLButtonElement>('[data-logout]')!;
  const banner = $('[data-banner]')!;
  const bannerText = $('[data-banner-text]')!;

  let github: GitHub | null = null;

  function showBanner(text: string) {
    bannerText.textContent = text;
    banner.hidden = false;
    banner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  /* ---------------------------- logowanie ---------------------------- */

  function saveAuth(value: Auth) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
      /* tryb prywatny: sesja potrwa do zamknięcia karty */
    }
  }

  function loadAuth(): Auth | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Auth) : null;
    } catch {
      return null;
    }
  }

  async function connect(value: Auth, silent = false) {
    const client = new GitHub(value);
    await client.checkAccess();

    github = client;
    saveAuth(value);

    loginView.hidden = true;
    appView.hidden = false;
    logoutButton.hidden = false;

    const label = $('[data-repo-label]');
    if (label) label.textContent = `${value.owner}/${value.repo} (${value.branch})`;

    selectTab('wpisy');
    await Promise.all([loadPosts(), loadGalleries()]);

    if (!silent) showBanner('Połączono z repozytorium. Możesz dodawać wpisy i zdjęcia.');
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    loginError.hidden = true;
    loginStatus.textContent = 'Sprawdzanie dostępu…';

    const data = new FormData(loginForm);
    const value: Auth = {
      owner: String(data.get('owner') ?? '').trim(),
      repo: String(data.get('repo') ?? '').trim(),
      branch: String(data.get('branch') ?? 'main').trim() || 'main',
      token: String(data.get('token') ?? '').trim(),
    };

    try {
      await connect(value);
      loginStatus.textContent = '';
    } catch (error) {
      loginStatus.textContent = '';
      loginError.textContent = error instanceof Error ? error.message : 'Nie udało się połączyć.';
      loginError.hidden = false;
    }
  });

  logoutButton.addEventListener('click', () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nic do posprzątania */
    }
    location.reload();
  });

  /* ----------------------------- zakładki ---------------------------- */

  function selectTab(name: string) {
    for (const button of $$<HTMLButtonElement>('[data-tab]')) {
      const active = button.dataset.tab === name;
      button.setAttribute('aria-selected', String(active));
    }
    for (const panel of $$('[data-panel]')) {
      panel.hidden = panel.getAttribute('data-panel') !== name;
    }
  }

  for (const button of $$<HTMLButtonElement>('[data-tab]')) {
    button.addEventListener('click', () => selectTab(button.dataset.tab!));
  }

  /* ------------------------------ wpisy ------------------------------ */

  const postsList = $('[data-posts-list]')!;
  const postsContainer = $('[data-posts-container]')!;
  const postForm = $<HTMLFormElement>('[data-post-form]')!;
  const postFormTitle = $('[data-post-form-title]')!;
  const postStatus = $('[data-post-status]')!;
  const postDelete = $<HTMLButtonElement>('[data-post-delete]')!;
  const galleryList = $<HTMLUListElement>('[data-gallery-list]')!;
  const coverPreview = $('[data-cover-preview]')!;
  const coverImg = $<HTMLImageElement>('[data-cover-img]')!;
  const coverAlt = $<HTMLInputElement>('[data-cover-alt]')!;
  const coverPicker = $('[data-cover-picker]')!;

  let posts: PostMeta[] = [];
  let editing: { path: string; sha: string } | null = null;
  let draftCover: { src: string; preview: string } | null = null;
  let draftGallery: { src: string; alt: string; preview: string }[] = [];

  async function loadPosts() {
    if (!github) return;
    postsContainer.innerHTML = '<p class="text-muted">Wczytywanie…</p>';

    try {
      const files = await github.listDir(BLOG_DIR);
      const markdown = files.filter((file: any) => file.name.endsWith('.md'));

      posts = await Promise.all(
        markdown.map(async (file: any) => {
          const { content } = await github!.readFile(file.path);
          const parsed = parseMarkdown(content);
          return {
            path: file.path,
            sha: file.sha,
            slug: file.name.replace(/\.md$/, ''),
            title: parsed.title || file.name,
            date: parsed.date,
            excerpt: parsed.excerpt,
            draft: parsed.draft,
          };
        })
      );

      posts.sort((a, b) => b.date.localeCompare(a.date));
      renderPosts();
    } catch (error) {
      postsContainer.innerHTML = `<p class="field-error">${
        error instanceof Error ? error.message : 'Nie udało się wczytać wpisów.'
      }</p>`;
    }
  }

  function renderPosts() {
    if (!posts.length) {
      postsContainer.innerHTML = `
        <div class="rounded-[2px] border border-dashed border-line-strong px-6 py-14 text-center">
          <p class="font-medium">Nie ma jeszcze żadnego wpisu</p>
          <p class="mx-auto mt-2 max-w-[44ch] text-[0.9375rem] leading-relaxed text-muted">
            Kliknij „Nowy wpis”. Zdjęcia z budowy i jeden akapit komentarza w zupełności wystarczą.
          </p>
        </div>`;
      return;
    }

    postsContainer.innerHTML = `
      <ul class="divide-y divide-line border-y border-line">
        ${posts
          .map(
            (post, index) => `
          <li class="flex flex-wrap items-center justify-between gap-4 py-5">
            <div class="min-w-0">
              <p class="font-medium">${escapeHtml(post.title)}${
                post.draft
                  ? ' <span class="ml-2 rounded-[2px] border border-line px-2 py-0.5 text-xs font-normal text-muted">szkic</span>'
                  : ''
              }</p>
              <p class="mt-1 text-sm text-muted tabular-nums">${escapeHtml(post.date)}</p>
            </div>
            <button type="button" class="btn btn-ghost h-9 px-3 text-sm" data-edit="${index}">
              Edytuj
            </button>
          </li>`
          )
          .join('')}
      </ul>`;

    for (const button of $$<HTMLButtonElement>('[data-edit]', postsContainer)) {
      button.addEventListener('click', () => openPost(posts[Number(button.dataset.edit)]));
    }
  }

  function escapeHtml(value: string) {
    const div = document.createElement('div');
    div.textContent = value;
    return div.innerHTML;
  }

  function resetForm() {
    postForm.reset();
    editing = null;
    draftCover = null;
    draftGallery = [];
    postStatus.textContent = '';
    postDelete.hidden = true;
    coverPreview.hidden = true;
    coverPicker.hidden = false;
    renderDraftGallery();
    ($('#p-date') as HTMLInputElement).value = todayISO();
    for (const node of $$('[data-error-for]', postForm)) node.hidden = true;
  }

  function showForm(show: boolean) {
    postsList.hidden = show;
    postForm.hidden = !show;
  }

  $<HTMLButtonElement>('[data-post-new]')!.addEventListener('click', () => {
    resetForm();
    postFormTitle.textContent = 'Nowy wpis';
    showForm(true);
  });

  $<HTMLButtonElement>('[data-post-cancel]')!.addEventListener('click', () => {
    showForm(false);
    resetForm();
  });

  async function openPost(meta: PostMeta) {
    if (!github) return;
    resetForm();
    postFormTitle.textContent = 'Edycja wpisu';
    showForm(true);
    postStatus.textContent = 'Wczytywanie…';

    const { content, sha } = await github.readFile(meta.path);
    const post = parseMarkdown(content);
    editing = { path: meta.path, sha };

    ($('#p-title') as HTMLInputElement).value = post.title;
    ($('#p-date') as HTMLInputElement).value = post.date;
    ($('#p-excerpt') as HTMLTextAreaElement).value = post.excerpt;
    ($('#p-tags') as HTMLInputElement).value = post.tags.join(', ');
    ($('#p-body') as HTMLTextAreaElement).value = post.body;
    (postForm.elements.namedItem('draft') as HTMLInputElement).checked = post.draft;

    if (post.cover) {
      draftCover = { src: post.cover, preview: github.rawUrl(post.cover) };
      coverImg.src = draftCover.preview;
      coverAlt.value = post.coverAlt ?? '';
      coverPreview.hidden = false;
      coverPicker.hidden = true;
    }

    draftGallery = post.gallery.map((image) => ({
      ...image,
      preview: github!.rawUrl(image.src),
    }));
    renderDraftGallery();

    postDelete.hidden = false;
    postStatus.textContent = '';
  }

  function renderDraftGallery() {
    if (!draftGallery.length) {
      galleryList.innerHTML =
        '<li class="text-[0.9375rem] text-muted">Brak zdjęć w tym wpisie.</li>';
      return;
    }

    galleryList.innerHTML = draftGallery
      .map(
        (image, index) => `
      <li class="flex items-start gap-4">
        <img src="${image.preview}" alt="" class="h-20 w-28 shrink-0 object-cover" />
        <div class="min-w-0 flex-1">
          <input class="field" value="${escapeHtml(image.alt)}" data-alt="${index}"
            placeholder="Opis zdjęcia dla wyszukiwarek i czytników ekranu" />
        </div>
        <button type="button" class="btn btn-ghost h-9 shrink-0 px-3 text-sm" data-drop="${index}">
          Usuń
        </button>
      </li>`
      )
      .join('');

    for (const input of $$<HTMLInputElement>('[data-alt]', galleryList)) {
      input.addEventListener('input', () => {
        draftGallery[Number(input.dataset.alt)].alt = input.value;
      });
    }
    for (const button of $$<HTMLButtonElement>('[data-drop]', galleryList)) {
      button.addEventListener('click', () => {
        draftGallery.splice(Number(button.dataset.drop), 1);
        renderDraftGallery();
      });
    }
  }

  /* Zdjęcia trafiają do repozytorium dopiero przy zapisie wpisu. Do tego czasu
     żyją jako blob w pamięci przeglądarki, więc rezygnacja z wpisu nie zostawia
     śmieci w repozytorium. */
  const pendingUploads = new Map<string, string>();

  async function stageImage(file: File, slugHint: string, index: number) {
    const { base64, blobUrl } = await prepareImage(file);
    const name = mediaFileName(file.name, index);
    const path = `${BLOG_MEDIA_DIR}/${slugHint}/${name}`;
    pendingUploads.set(path, base64);
    return { src: `/${path}`, preview: blobUrl };
  }

  function currentSlug() {
    const title = ($('#p-title') as HTMLInputElement).value;
    return editing ? editing.path.split('/').pop()!.replace(/\.md$/, '') : slugify(title) || 'wpis';
  }

  $<HTMLInputElement>('[data-cover-input]')!.addEventListener('change', async (event) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    postStatus.textContent = 'Przygotowywanie zdjęcia…';
    const staged = await stageImage(file, currentSlug(), 0);
    draftCover = staged;
    coverImg.src = staged.preview;
    coverPreview.hidden = false;
    coverPicker.hidden = true;
    postStatus.textContent = '';
    input.value = '';
  });

  $<HTMLButtonElement>('[data-cover-remove]')!.addEventListener('click', () => {
    draftCover = null;
    coverAlt.value = '';
    coverPreview.hidden = true;
    coverPicker.hidden = false;
  });

  $<HTMLInputElement>('[data-gallery-input]')!.addEventListener('change', async (event) => {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;

    postStatus.textContent = `Przygotowywanie ${files.length} zdjęć…`;
    const slug = currentSlug();
    for (const [index, file] of files.entries()) {
      const staged = await stageImage(file, slug, draftGallery.length + index);
      draftGallery.push({ ...staged, alt: '' });
    }
    renderDraftGallery();
    postStatus.textContent = '';
    input.value = '';
  });

  postForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!github) return;

    const title = ($('#p-title') as HTMLInputElement).value.trim();
    const excerpt = ($('#p-excerpt') as HTMLTextAreaElement).value.trim();
    const body = ($('#p-body') as HTMLTextAreaElement).value.trim();

    const problems: Record<string, boolean> = {
      title: !title,
      excerpt: !excerpt,
      body: !body,
    };

    for (const [field, bad] of Object.entries(problems)) {
      const node = $(`[data-error-for="${field}"]`, postForm);
      if (node) {
        node.hidden = !bad;
        node.textContent = bad ? 'To pole nie może zostać puste.' : '';
      }
    }
    if (Object.values(problems).some(Boolean)) {
      postStatus.textContent = 'Uzupełnij zaznaczone pola.';
      return;
    }

    const saveButton = $<HTMLButtonElement>('[data-post-save]')!;
    saveButton.disabled = true;

    try {
      const slug = currentSlug();
      const path = editing?.path ?? `${BLOG_DIR}/${slug}.md`;

      // Najpierw zdjęcia, żeby wpis nigdy nie wskazywał na nieistniejący plik.
      const uploads = [...pendingUploads.entries()];
      for (const [index, [imagePath, base64]] of uploads.entries()) {
        postStatus.textContent = `Wysyłanie zdjęć (${index + 1} z ${uploads.length})…`;
        await github.writeBase64(imagePath, base64, `Dodaje zdjecie ${imagePath}`);
      }
      pendingUploads.clear();

      postStatus.textContent = 'Zapisywanie wpisu…';

      const markdown = buildMarkdown({
        title,
        date: ($('#p-date') as HTMLInputElement).value || todayISO(),
        excerpt,
        cover: draftCover?.src,
        coverAlt: coverAlt.value.trim(),
        gallery: draftGallery.map(({ src, alt }) => ({ src, alt })),
        tags: ($('#p-tags') as HTMLInputElement).value
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        draft: (postForm.elements.namedItem('draft') as HTMLInputElement).checked,
        body,
      });

      await github.writeText(
        path,
        markdown,
        editing ? `Aktualizuje wpis: ${title}` : `Dodaje wpis: ${title}`,
        editing?.sha
      );

      showForm(false);
      resetForm();
      await loadPosts();
      showBanner('Wpis zapisany. Strona przebuduje się w ciągu 1 do 3 minut.');
    } catch (error) {
      postStatus.textContent = error instanceof Error ? error.message : 'Nie udało się zapisać.';
    } finally {
      saveButton.disabled = false;
    }
  });

  postDelete.addEventListener('click', async () => {
    if (!github || !editing) return;
    if (!confirm('Usunąć ten wpis na stałe? Zdjęcia zostaną w repozytorium.')) return;

    postStatus.textContent = 'Usuwanie…';
    try {
      await github.deleteFile(editing.path, editing.sha, `Usuwa wpis ${editing.path}`);
      showForm(false);
      resetForm();
      await loadPosts();
      showBanner('Wpis usunięty. Strona przebuduje się w ciągu 1 do 3 minut.');
    } catch (error) {
      postStatus.textContent = error instanceof Error ? error.message : 'Nie udało się usunąć.';
    }
  });

  /* ----------------------------- galerie ----------------------------- */

  const gallerySelect = $<HTMLSelectElement>('[data-gallery-select]')!;
  const galleryEditor = $('[data-gallery-editor]')!;
  const galleryStatus = $('[data-gallery-status]')!;

  let galleriesFile: GalleriesFile | null = null;
  let galleriesSha = '';
  const galleryUploads = new Map<string, string>();
  const galleryPreviews = new Map<string, string>();

  async function loadGalleries() {
    if (!github) return;
    try {
      const { content, sha } = await github.readFile(GALLERY_JSON);
      galleriesFile = JSON.parse(content) as GalleriesFile;
      galleriesSha = sha;
      renderGallery();
    } catch (error) {
      galleryEditor.innerHTML = `<p class="field-error">${
        error instanceof Error ? error.message : 'Nie udało się wczytać galerii.'
      }</p>`;
    }
  }

  function currentCategory(): GalleryCategory | undefined {
    return galleriesFile?.categories.find((c) => c.slug === gallerySelect.value);
  }

  function previewFor(src: string) {
    return galleryPreviews.get(src) ?? github!.rawUrl(src);
  }

  function renderGallery() {
    const category = currentCategory();
    if (!category) return;

    if (!category.images.length) {
      galleryEditor.innerHTML = `
        <p class="rounded-[2px] border border-dashed border-line-strong px-6 py-12 text-center text-muted">
          Ta galeria jest pusta. Dodaj zdjęcia przyciskiem poniżej.
        </p>`;
      return;
    }

    galleryEditor.innerHTML = `
      <ul class="grid gap-3">
        ${category.images
          .map(
            (image, index) => `
          <li class="flex flex-wrap items-start gap-4 rounded-[2px] border border-line bg-surface p-4">
            <img src="${previewFor(image.src)}" alt="" class="h-24 w-32 shrink-0 object-cover" loading="lazy" />
            <div class="min-w-0 flex-1">
              <input class="field" value="${escapeHtml(image.alt)}" data-g-alt="${index}"
                placeholder="Opis zdjęcia" />
              <div class="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" class="btn btn-ghost h-8 px-2.5 text-sm" data-g-up="${index}"
                  ${index === 0 ? 'disabled' : ''} aria-label="Przesuń wyżej">W górę</button>
                <button type="button" class="btn btn-ghost h-8 px-2.5 text-sm" data-g-down="${index}"
                  ${index === category.images.length - 1 ? 'disabled' : ''} aria-label="Przesuń niżej">W dół</button>
                <button type="button" class="btn btn-ghost h-8 px-2.5 text-sm" data-g-cover="${index}"
                  ${category.cover === image.src ? 'disabled' : ''}>
                  ${category.cover === image.src ? 'Okładka' : 'Ustaw jako okładkę'}
                </button>
                <button type="button" class="btn btn-ghost h-8 px-2.5 text-sm" data-g-drop="${index}">Usuń</button>
              </div>
            </div>
          </li>`
          )
          .join('')}
      </ul>`;

    for (const input of $$<HTMLInputElement>('[data-g-alt]', galleryEditor)) {
      input.addEventListener('input', () => {
        category.images[Number(input.dataset.gAlt)].alt = input.value;
      });
    }

    const move = (from: number, to: number) => {
      const [item] = category.images.splice(from, 1);
      category.images.splice(to, 0, item);
      renderGallery();
    };

    for (const button of $$<HTMLButtonElement>('[data-g-up]', galleryEditor)) {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.gUp);
        move(index, index - 1);
      });
    }
    for (const button of $$<HTMLButtonElement>('[data-g-down]', galleryEditor)) {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.gDown);
        move(index, index + 1);
      });
    }
    for (const button of $$<HTMLButtonElement>('[data-g-cover]', galleryEditor)) {
      button.addEventListener('click', () => {
        category.cover = category.images[Number(button.dataset.gCover)].src;
        renderGallery();
      });
    }
    for (const button of $$<HTMLButtonElement>('[data-g-drop]', galleryEditor)) {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.gDrop);
        const [removed] = category.images.splice(index, 1);
        galleryUploads.delete(removed.src.replace(/^\//, ''));
        if (category.cover === removed.src) category.cover = category.images[0]?.src ?? '';
        renderGallery();
      });
    }
  }

  gallerySelect.addEventListener('change', renderGallery);

  $<HTMLInputElement>('[data-gallery-upload]')!.addEventListener('change', async (event) => {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const category = currentCategory();
    if (!files.length || !category) return;

    galleryStatus.textContent = `Przygotowywanie ${files.length} zdjęć…`;

    for (const [index, file] of files.entries()) {
      const { base64, blobUrl } = await prepareImage(file);
      const name = mediaFileName(`${category.slug}-${file.name}`, category.images.length + index);
      const path = `${REALIZACJE_DIR}/${category.slug}/${name}`;
      galleryUploads.set(path, base64);
      galleryPreviews.set(`/${path}`, blobUrl);
      category.images.push({ src: `/${path}`, alt: '' });
    }

    if (!category.cover) category.cover = category.images[0].src;
    renderGallery();
    galleryStatus.textContent = 'Zdjęcia dodane. Kliknij „Zapisz galerię”, żeby je opublikować.';
    input.value = '';
  });

  $<HTMLButtonElement>('[data-gallery-save]')!.addEventListener('click', async () => {
    if (!github || !galleriesFile) return;
    const saveButton = $<HTMLButtonElement>('[data-gallery-save]')!;
    saveButton.disabled = true;

    try {
      const uploads = [...galleryUploads.entries()];
      for (const [index, [path, base64]] of uploads.entries()) {
        galleryStatus.textContent = `Wysyłanie zdjęć (${index + 1} z ${uploads.length})…`;
        await github.writeBase64(path, base64, `Dodaje zdjecie do galerii: ${path}`);
      }
      galleryUploads.clear();

      galleryStatus.textContent = 'Zapisywanie galerii…';
      const result = await github.writeText(
        GALLERY_JSON,
        JSON.stringify(galleriesFile, null, 2) + '\n',
        'Aktualizuje galerie realizacji',
        galleriesSha
      );
      galleriesSha = result.content.sha;

      galleryStatus.textContent = '';
      showBanner('Galeria zapisana. Strona przebuduje się w ciągu 1 do 3 minut.');
    } catch (error) {
      galleryStatus.textContent =
        error instanceof Error ? error.message : 'Nie udało się zapisać galerii.';
    } finally {
      saveButton.disabled = false;
    }
  });

  /* --------------------------- start sesji --------------------------- */

  const saved = loadAuth();
  if (saved?.token) {
    connect(saved, true).catch(() => {
      // Token wygasł albo repozytorium zmieniło nazwę: wracamy do logowania
      // z uzupełnionymi polami, żeby nie wpisywać wszystkiego od nowa.
      (loginForm.elements.namedItem('owner') as HTMLInputElement).value = saved.owner;
      (loginForm.elements.namedItem('repo') as HTMLInputElement).value = saved.repo;
      (loginForm.elements.namedItem('branch') as HTMLInputElement).value = saved.branch;
      loginError.textContent = 'Zapisany token przestał działać. Wklej nowy.';
      loginError.hidden = false;
    });
  }
}
