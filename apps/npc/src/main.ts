import './style.css';
import { BASIC_CRS, ARCHETYPES, GENDERS, RACES } from './tables';
import { generate, type GenerateOptions, type GenerateResult } from './generate';
import { renderPreview } from './preview';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>('npc-form');
const preview = $('preview');
const raw = $('raw');
const toast = $('toast');
const viewToggle = $<HTMLButtonElement>('view-toggle');
const formError = $('form-error');

const MODE_HELP: Record<GenerateOptions['mode'], string> = {
  key: 'Full traits and stat block, with augments installed in the body.',
  standard: 'Full traits and stat block. No augments, but may carry tech items.',
  group: 'Several standard NPCs for a quick encounter: shared stat blocks, tactics and a roster.',
};

// ---------- Fill the selects ----------
const addOptions = (select: HTMLSelectElement, items: { value: string; label: string }[]) => {
  for (const { value, label } of items) select.add(new Option(label, value));
};
addOptions($('role'), ARCHETYPES.map((a) => ({ value: a.id, label: `${a.label} (CR ${a.cr})` })));
addOptions($('cr'), BASIC_CRS.map((c) => ({ value: c, label: `CR ${c}` })));
addOptions($('race'), [...new Set(RACES.map((r) => r.name))].map((r) => ({ value: r, label: r })));
addOptions($('gender'), GENDERS.map((g) => ({ value: g, label: g })));
$('year').textContent = String(new Date().getFullYear());

// ---------- State ----------
let current: GenerateResult | null = null;
let showRaw = false;
const downloaded = new Set<string>();

function readOptions(): GenerateOptions {
  const fd = new FormData(form);
  const str = (k: string) => String(fd.get(k) ?? '').trim();
  const num = (k: string) => (str(k) === '' ? undefined : Number(str(k)));
  const mode = str('mode') as GenerateOptions['mode'];
  return {
    mode,
    role: str('role') || undefined,
    cr: str('cr') || undefined,
    race: str('race') || undefined,
    gender: str('gender') || undefined,
    name: str('name') || undefined,
    faction: mode === 'group' ? undefined : str('faction') || undefined,
    location: mode === 'group' ? undefined : str('location') || undefined,
    augmentCount: mode === 'key' ? num('augmentCount') : undefined,
    itemCount: mode === 'group' ? undefined : num('itemCount'),
    groupSize: mode === 'group' ? num('groupSize') : undefined,
    groupTypes: mode === 'group' ? num('groupTypes') : undefined,
  };
}

function syncMode() {
  const mode = (new FormData(form).get('mode') ?? 'key') as GenerateOptions['mode'];
  form.dataset.mode = mode;
  $('mode-help').textContent = MODE_HELP[mode];
  $('name-label').textContent = mode === 'group' ? 'Encounter name' : 'Name';
  form.querySelectorAll<HTMLElement>('.key-only, .npc-only, .group-only').forEach((el) => {
    const show = (el.classList.contains('key-only') && mode === 'key')
      || (el.classList.contains('npc-only') && mode !== 'group')
      || (el.classList.contains('group-only') && mode === 'group');
    el.hidden = !show;
    el.querySelectorAll('input, select').forEach((c) => ((c as HTMLInputElement).disabled = !show));
  });
}

function show(result: GenerateResult) {
  current = result;
  $('file-name').textContent = result.filename;
  $('seed').textContent = `seed ${result.seed}`;
  preview.innerHTML = renderPreview(result.markdown);
  raw.textContent = result.markdown;
  toast.textContent = '';
}

function run(seed?: number) {
  formError.textContent = '';
  const opts = readOptions();
  const bad = [
    opts.augmentCount !== undefined && !(Number.isInteger(opts.augmentCount) && opts.augmentCount >= 0 && opts.augmentCount <= 5) && 'Augments must be 0 to 5.',
    opts.itemCount !== undefined && !(Number.isInteger(opts.itemCount) && opts.itemCount >= 0 && opts.itemCount <= 3) && 'Tech items must be 0 to 3.',
    opts.groupSize !== undefined && !(Number.isInteger(opts.groupSize) && opts.groupSize >= 2 && opts.groupSize <= 12) && 'Group size must be 2 to 12.',
  ].filter(Boolean);
  if (opts.mode === 'key' && opts.augmentCount === 0) bad.push('Key NPCs have at least one augment. Pick Standard NPC for none.');
  if (bad.length) { formError.textContent = bad.join(' '); return; }
  try {
    show(generate({ ...opts, seed }, downloaded));
  } catch (e) {
    formError.textContent = e instanceof Error ? e.message : 'Something went wrong. Try again.';
  }
}

function flash(message: string) {
  toast.textContent = message;
  window.setTimeout(() => { if (toast.textContent === message) toast.textContent = ''; }, 2500);
}

// ---------- Events ----------
form.addEventListener('change', (e) => { if ((e.target as HTMLInputElement).name === 'mode') syncMode(); });
form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
$('reroll').addEventListener('click', () => run());

viewToggle.addEventListener('click', () => {
  showRaw = !showRaw;
  preview.hidden = showRaw;
  raw.hidden = !showRaw;
  viewToggle.textContent = showRaw ? 'Preview' : 'Markdown';
  viewToggle.setAttribute('aria-pressed', String(showRaw));
});

$('copy').addEventListener('click', async () => {
  if (!current) return;
  try {
    await navigator.clipboard.writeText(current.markdown);
    flash('Copied Markdown to the clipboard.');
  } catch {
    flash('Copy failed: switch to Markdown view and copy it by hand.');
  }
});

$('download').addEventListener('click', () => {
  if (!current) return;
  const url = URL.createObjectURL(new Blob([current.markdown], { type: 'text/markdown;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: current.filename });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  downloaded.add(current.filename);
  flash(`Downloaded ${current.filename}`);
});

// Tabs
const tabs = [$('tab-basic'), $('tab-advanced')];
tabs.forEach((tab) => tab.addEventListener('click', () => {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    $(t.getAttribute('aria-controls')!).hidden = !on;
  });
}));

syncMode();
run();
