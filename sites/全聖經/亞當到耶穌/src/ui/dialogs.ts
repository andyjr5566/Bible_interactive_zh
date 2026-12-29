import { isPlacementNode, lookupVerses, VERSES, type PersonGraph } from '../data/model';
import type { GenealogyData, GenealogyNote, Person } from '../data/types';
import { button, h } from './dom';

export function traceMessage(person: Person, graph: PersonGraph) {
  let upward = graph.treeParent.get(person.id);
  while (upward && !isPlacementNode(graph.byId.get(upward))) upward = graph.treeParent.get(upward);
  const holder = upward ? graph.byId.get(upward) : undefined;
  if (holder?.kind === 'list') return `經文把他列在『${holder.name}』這段名單裡，沒有寫他接在哪一代底下。`;
  return !person.parents?.length && !holder ? '經文沒有記載他的父母。' : '經文沒有記載他和主線的關係。';
}

export function createDialogs(data: GenealogyData, graph: PersonGraph, selectPerson: (person: Person) => void) {
  const verseLayer = h('div', { className: 'ag-modal-layer', hidden: true });

  const closeDialog = () => { verseLayer.hidden = true; verseLayer.replaceChildren(); };
  // 點視窗外的暗處或按 Esc 也能關閉（按下與放開都要在暗處，避免拖曳選字時誤關）
  const showDialog = (dialog: HTMLElement) => {
    const scrim = h('div', { className: 'ag-dialog-scrim' }, dialog);
    let pressedOnScrim = false;
    let releasedOnScrim = false;
    scrim.addEventListener('pointerdown', (event) => { pressedOnScrim = event.target === scrim; releasedOnScrim = false; });
    scrim.addEventListener('pointerup', (event) => { releasedOnScrim = event.target === scrim; });
    scrim.addEventListener('click', (event) => { if (pressedOnScrim && releasedOnScrim && event.target === scrim) closeDialog(); });
    verseLayer.hidden = false;
    verseLayer.replaceChildren(scrim);
  };
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || verseLayer.hidden) return;
    event.stopImmediatePropagation();
    closeDialog();
  }, true);

  const openVerse = (ref: string) => {
    const lines = lookupVerses(ref);
    const found = lines.some((line) => line.text);
    const verseBody = !found
      ? h('p', { className: 'ag-empty-state' }, '這節經文暫時沒有收錄。')
      : lines.length === 1
        ? h('p', { className: 'ag-verse-text' }, lines[0]!.text!)
        : h('div', { className: 'ag-verse-list' }, ...lines.map((line) => h('p', { className: 'ag-verse-text' },
          h('span', { className: 'ag-verse-no' }, line.key.replace(/^.*:/, '')), line.text ?? '（這節暫時沒有收錄）')));
    const dialog = h('section', { className: 'ag-verse-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ag-verse-title' },
      h('div', { className: 'ag-dialog-head' }, h('div', {}, h('p', { className: 'ag-eyebrow' }, '經文全文'), h('h2', { id: 'ag-verse-title' }, ref)),
        button('關閉', closeDialog, 'ag-card-close')),
      verseBody);
    showDialog(dialog);
  };

  function openNote(noteId: string) {
    const note = data.notes.find((item) => item.id === noteId);
    if (!note) return;
    showDialog(noteDialog(note));
  }

  function noteDialog(note: GenealogyNote): HTMLElement {
    const dialog = h('section', { className: 'ag-note-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ag-note-dialog-title' },
      h('div', { className: 'ag-dialog-head' }, h('div', {}, h('p', { className: 'ag-eyebrow' }, '經文不同的地方'), h('h2', { id: 'ag-note-dialog-title' }, note.title)),
        button('關閉', closeDialog, 'ag-card-close')));
    for (const item of note.scripture ?? []) {
      const text = item.quote ?? VERSES[item.ref] ?? '這節經文暫時沒有收錄。';
      dialog.append(h('blockquote', {}, h('p', {}, `「${text}」`), button(item.ref, () => openVerse(item.ref), 'ag-text-button')));
    }
    if (note.text) dialog.append(h('p', { className: 'ag-note-text' }, note.text));
    for (const view of note.views ?? []) {
      dialog.append(h('section', { className: 'ag-view-card' },
        view.source ? h('h3', {}, String(view.source)) : null,
        view.quote ? h('blockquote', {}, `「${String(view.quote)}」`) : null,
        view.translation ? h('p', {}, String(view.translation)) : null,
        view.paraphrase ? h('p', {}, String(view.paraphrase)) : null,
        view.url ? h('a', { href: String(view.url), target: '_blank', rel: 'noopener noreferrer' }, '查看來源網址') : null));
    }
    const attached = h('div', { className: 'ag-chip-list' });
    for (const id of note.attach ?? []) {
      const person = graph.byId.get(id);
      if (!person) continue;
      attached.append(button(person.name, () => {
        closeDialog();
        selectPerson(person);
      }, 'ag-person-link'));
    }
    if (attached.childElementCount) dialog.append(h('p', {}, '相關人物'), attached);
    return dialog;
  }
  return { verseLayer, openVerse, openNote, closeDialog };
}
