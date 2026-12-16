'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  createMediaItemAction,
  updateMediaItemAction,
  deleteMediaItemAction,
  reorderMediaItemsAction,
  createAwardGroupAction,
  updateAwardGroupAction,
  deleteAwardGroupAction,
  reorderAwardGroupsAction,
  uploadMediaImageAction,
} from '../../actions';
import type { MediaItem, MediaSection, AwardGroup, AwardEntry } from '../../../../lib/media';

type TabKey = MediaSection | 'awards';

interface MediaAdminClientProps {
  initialItems: MediaItem[];
  initialGroups: AwardGroup[];
  editable: boolean;
  tablesMissing: boolean;
  loadError: string | null;
}

const TABS: { key: TabKey; label: string; hint: string }[] = [
  { key: 'media', label: 'In the Media', hint: 'Press features, editorial coverage & articles' },
  { key: 'recognition', label: 'Industry Recognition', hint: 'Accolades & honours cards with “View award →” pages' },
  { key: 'awards', label: 'Award-winning Excellence', hint: 'Award group cards and their entries' },
];

const inputClass =
  'w-full bg-[#070b13] border border-white/10 text-white text-sm rounded-sm px-3.5 py-2 focus:outline-none focus:border-gold';
const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1';
const panelClass = 'space-y-4 bg-white/5 p-4 rounded-sm border border-white/5';
const panelTitleClass = 'text-xs font-bold text-gold uppercase tracking-widest border-b border-white/10 pb-2';

/** A server action resolves to undefined when the request never reached it (expired session, stale page). */
function ensureResponse<T>(res: T | undefined): T {
  if (res === undefined || res === null) {
    throw new Error(
      'The server did not return a result. Your session may have expired or the site was just updated — reload the page (and sign in again if asked), then retry.'
    );
  }
  return res;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 80);
}

function cardDate(iso: string) {
  const d = new Date(`${iso}T09:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function moveInArray<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function OrderButtons({
  index,
  total,
  disabled,
  onMove,
  label,
}: {
  index: number;
  total: number;
  disabled?: boolean;
  onMove: (direction: -1 | 1) => void;
  label: string;
}) {
  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={disabled || index === 0}
        title="Move up"
        aria-label={`Move ${label} up`}
        className="text-slate-400 hover:text-gold disabled:opacity-20 disabled:hover:text-slate-400 leading-none px-1"
      >
        ▲
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={disabled || index === total - 1}
        title="Move down"
        aria-label={`Move ${label} down`}
        className="text-slate-400 hover:text-gold disabled:opacity-20 disabled:hover:text-slate-400 leading-none px-1"
      >
        ▼
      </button>
    </div>
  );
}

function renumber<T extends { display_order: number }>(list: T[]): T[] {
  return list.map((row, idx) => ({ ...row, display_order: idx + 1 }));
}

// ─── Form state ───────────────────────────────────────────────────────────────

interface ItemForm {
  title: string;
  slug: string;
  slugTouched: boolean;
  category: string;
  published_on: string;
  summary: string;
  excerpt: string;
  content: string;
  images: string[];
  display_order: number;
}

interface GroupForm {
  organization: string;
  entries: AwardEntry[];
  display_order: number;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export default function MediaAdminClient({
  initialItems,
  initialGroups,
  editable,
  tablesMissing,
  loadError,
}: MediaAdminClientProps) {
  const [items, setItems] = useState<MediaItem[]>(initialItems);
  const router = useRouter();
  const [groups, setGroups] = useState<AwardGroup[]>(initialGroups);
  const [tab, setTab] = useState<TabKey>('media');
  const [search, setSearch] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  // Item modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [itemForm, setItemForm] = useState<ItemForm | null>(null);

  // Award group modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<AwardGroup | null>(null);
  const [groupForm, setGroupForm] = useState<GroupForm | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [newImagePath, setNewImagePath] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sectionItems = (section: MediaSection) => items.filter((i) => i.section === section);

  // ── Items ──
  const openAddItem = (section: MediaSection) => {
    setEditingItem(null);
    setItemForm({
      title: '',
      slug: '',
      slugTouched: false,
      category: '',
      published_on: todayIso(),
      summary: '',
      excerpt: '',
      content: '',
      images: [],
      display_order: sectionItems(section).length + 1,
    });
    setErrorMsg(null);
    setNewImagePath('');
    setItemModalOpen(true);
  };

  const openEditItem = (item: MediaItem) => {
    setEditingItem(item);
    setItemForm({
      title: item.title,
      slug: item.slug,
      slugTouched: true,
      category: item.category,
      published_on: item.published_on,
      summary: item.summary,
      excerpt: item.excerpt || '',
      content: item.content,
      images: [...item.images],
      display_order: item.display_order,
    });
    setErrorMsg(null);
    setNewImagePath('');
    setItemModalOpen(true);
  };

  const closeItemModal = () => {
    if (isSaving || uploadingCount > 0) return;
    setItemModalOpen(false);
  };

  const currentSection: MediaSection = editingItem ? editingItem.section : tab === 'recognition' ? 'recognition' : 'media';

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (files.length === 0) return;
    setErrorMsg(null);

    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        setErrorMsg(`"${file.name}" is not an image file.`);
        continue;
      }
      setUploadingCount((c) => c + 1);
      try {
        const fd = new FormData();
        fd.append('file', file);
        const res = ensureResponse(await uploadMediaImageAction(fd));
        if (res.error || !res.imageUrl) {
          setErrorMsg(`Upload failed for "${file.name}": ${res.error || 'no URL returned'}`);
        } else {
          const url = res.imageUrl;
          setItemForm((prev) => (prev ? { ...prev, images: [...prev.images, url] } : prev));
        }
      } catch (err: any) {
        setErrorMsg(`Upload failed for "${file.name}": ${err.message}`);
      } finally {
        setUploadingCount((c) => c - 1);
      }
    }
  };

  const addImagePath = () => {
    const path = newImagePath.trim();
    if (!path) return;
    setItemForm((prev) => (prev ? { ...prev, images: [...prev.images, path] } : prev));
    setNewImagePath('');
  };

  const submitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload = {
      section: currentSection,
      title: itemForm.title,
      slug: itemForm.slug || slugify(itemForm.title),
      category: itemForm.category,
      summary: itemForm.summary,
      excerpt: itemForm.excerpt,
      content: itemForm.content,
      published_on: itemForm.published_on,
      images: itemForm.images,
      display_order: itemForm.display_order,
    };

    try {
      const res = editingItem
        ? ensureResponse(await updateMediaItemAction(editingItem.id, payload))
        : ensureResponse(await createMediaItemAction(payload));

      if (!res.success) {
        setErrorMsg(res.error || 'Save failed');
        return;
      }
      // Re-sync server data (and the router cache) with what was just saved.
      router.refresh();

      const saved: MediaItem = {
        id: editingItem ? editingItem.id : (res as any).id,
        slug: res.slug || payload.slug,
        section: currentSection,
        title: payload.title.trim(),
        category:
          payload.category.trim() || (currentSection === 'recognition' ? 'Awards & Recognition' : 'Media Coverage'),
        summary: payload.summary.trim(),
        excerpt: payload.excerpt.trim() || null,
        content: payload.content.trim(),
        published_on: payload.published_on,
        images: payload.images.map((s) => s.trim()).filter(Boolean),
        display_order: payload.display_order,
      };

      setItems((prev) => {
        const others = prev.filter((i) => i.id !== saved.id);
        const sameSection = others.filter((i) => i.section === currentSection);
        const rest = others.filter((i) => i.section !== currentSection);
        const pos = Math.min(Math.max(1, Math.floor(payload.display_order) || 1), sameSection.length + 1);
        sameSection.splice(pos - 1, 0, saved);
        return [...rest, ...renumber(sameSection)];
      });
      setSuccessMsg(
        `“${saved.title}” saved. Live at /blog/${saved.slug}${res.error ? ` — note: ${res.error}` : ''}`
      );
      setItemModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteItem = async (item: MediaItem) => {
    if (!confirm(`Permanently delete “${item.title}”? Its page /blog/${item.slug} will stop working.`)) return;
    const previous = items;
    setItems((prev) => {
      const others = prev.filter((i) => i.id !== item.id);
      return [
        ...others.filter((i) => i.section !== item.section),
        ...renumber(others.filter((i) => i.section === item.section)),
      ];
    });
    try {
      const res = ensureResponse(await deleteMediaItemAction(item.id));
      if (res.error) {
        setItems(previous);
        alert(`Delete failed: ${res.error}`);
      } else {
        router.refresh();
        setSuccessMsg(`“${item.title}” deleted.`);
      }
    } catch (err: any) {
      setItems(previous);
      alert(`Delete failed: ${err.message}`);
    }
  };

  const moveItem = async (section: MediaSection, index: number, direction: -1 | 1) => {
    if (isReordering) return;
    const list = sectionItems(section);
    const moved = renumber(moveInArray(list, index, direction));
    if (moved === list) return;
    const previous = items;
    setItems((prev) => [...prev.filter((i) => i.section !== section), ...moved]);
    setIsReordering(true);
    try {
      const res = ensureResponse(await reorderMediaItemsAction(section, moved.map((i) => i.id)));
      if (res.error) {
        setItems(previous);
        alert(`Reorder failed: ${res.error}`);
      } else {
        router.refresh();
      }
    } catch (err: any) {
      setItems(previous);
      alert(`Reorder failed: ${err.message}`);
    } finally {
      setIsReordering(false);
    }
  };

  // ── Award groups ──
  const openAddGroup = () => {
    setEditingGroup(null);
    setGroupForm({ organization: '', entries: [{ category: '', details: '' }], display_order: groups.length + 1 });
    setErrorMsg(null);
    setGroupModalOpen(true);
  };

  const openEditGroup = (group: AwardGroup) => {
    setEditingGroup(group);
    setGroupForm({
      organization: group.organization,
      entries: group.entries.length > 0 ? group.entries.map((e) => ({ ...e })) : [{ category: '', details: '' }],
      display_order: group.display_order,
    });
    setErrorMsg(null);
    setGroupModalOpen(true);
  };

  const closeGroupModal = () => {
    if (isSaving) return;
    setGroupModalOpen(false);
  };

  const updateEntry = (index: number, field: keyof AwardEntry, value: string) => {
    setGroupForm((prev) => {
      if (!prev) return prev;
      const entries = [...prev.entries];
      entries[index] = { ...entries[index], [field]: value };
      return { ...prev, entries };
    });
  };

  const submitGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupForm) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const payload = {
      organization: groupForm.organization,
      entries: groupForm.entries,
      display_order: groupForm.display_order,
    };

    try {
      const res = editingGroup
        ? ensureResponse(await updateAwardGroupAction(editingGroup.id, payload))
        : ensureResponse(await createAwardGroupAction(payload));

      if (!res.success) {
        setErrorMsg(res.error || 'Save failed');
        return;
      }
      // Re-sync server data (and the router cache) with what was just saved.
      router.refresh();

      const saved: AwardGroup = {
        id: editingGroup ? editingGroup.id : (res as any).id,
        organization: payload.organization.trim(),
        entries: payload.entries
          .map((en) => ({ category: en.category.trim(), details: en.details.trim() }))
          .filter((en) => en.category || en.details),
        display_order: payload.display_order,
      };

      setGroups((prev) => {
        const others = prev.filter((g) => g.id !== saved.id);
        const pos = Math.min(Math.max(1, Math.floor(payload.display_order) || 1), others.length + 1);
        others.splice(pos - 1, 0, saved);
        return renumber(others);
      });
      setSuccessMsg(`“${saved.organization}” saved. Changes are live on /blog.${res.error ? ` Note: ${res.error}` : ''}`);
      setGroupModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  const deleteGroup = async (group: AwardGroup) => {
    if (!confirm(`Permanently delete the award card “${group.organization}” and all its entries?`)) return;
    const previous = groups;
    setGroups((prev) => renumber(prev.filter((g) => g.id !== group.id)));
    try {
      const res = ensureResponse(await deleteAwardGroupAction(group.id));
      if (res.error) {
        setGroups(previous);
        alert(`Delete failed: ${res.error}`);
      } else {
        router.refresh();
        setSuccessMsg(`“${group.organization}” deleted.`);
      }
    } catch (err: any) {
      setGroups(previous);
      alert(`Delete failed: ${err.message}`);
    }
  };

  const moveGroup = async (index: number, direction: -1 | 1) => {
    if (isReordering) return;
    const moved = renumber(moveInArray(groups, index, direction));
    const previous = groups;
    setGroups(moved);
    setIsReordering(true);
    try {
      const res = ensureResponse(await reorderAwardGroupsAction(moved.map((g) => g.id)));
      if (res.error) {
        setGroups(previous);
        alert(`Reorder failed: ${res.error}`);
      } else {
        router.refresh();
      }
    } catch (err: any) {
      setGroups(previous);
      alert(`Reorder failed: ${err.message}`);
    } finally {
      setIsReordering(false);
    }
  };

  // ── Filtering ──
  const query = search.trim().toLowerCase();
  const visibleItems = useMemo(() => {
    if (tab === 'awards') return [];
    return sectionItems(tab)
      .map((item, index) => ({ item, index }))
      .filter(
        ({ item }) =>
          !query ||
          item.title.toLowerCase().includes(query) ||
          item.slug.toLowerCase().includes(query) ||
          item.summary.toLowerCase().includes(query)
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, tab, query]);

  const visibleGroups = useMemo(
    () =>
      groups
        .map((group, index) => ({ group, index }))
        .filter(
          ({ group }) =>
            !query ||
            group.organization.toLowerCase().includes(query) ||
            group.entries.some(
              (en) => en.category.toLowerCase().includes(query) || en.details.toLowerCase().includes(query)
            )
        ),
    [groups, query]
  );

  // ── Render ──
  if (tablesMissing || !editable) {
    return (
      <div className="bg-[#0b0f19] border border-amber-500/40 p-6 rounded-sm space-y-3">
        <h2 className="text-xl font-sans font-bold text-white">Media Management</h2>
        {tablesMissing ? (
          <p className="text-sm text-amber-300">
            The <code className="font-mono">media_items</code> / <code className="font-mono">award_groups</code> tables do
            not exist in Supabase yet.
          </p>
        ) : (
          <p className="text-sm text-red-400">Could not load media content from the database{loadError ? `: ${loadError}` : '.'}</p>
        )}
        <p className="text-xs text-slate-400 leading-relaxed">
          Open Supabase Dashboard → SQL Editor and run{' '}
          <code className="font-mono text-gold">supabase/migrations/20261212_create_media.sql</code>. It creates both tables
          and imports every existing In the Media, Industry Recognition and award card. Until then, the public Media page
          keeps showing its built-in content.
        </p>
      </div>
    );
  }

  const activeTab = TABS.find((t) => t.key === tab)!;
  const countFor = (key: TabKey) => (key === 'awards' ? groups.length : sectionItems(key).length);

  return (
    <div className="space-y-6">
      {/* Top banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#0b0f19] border border-white/10 p-6 rounded-sm">
        <div>
          <h2 className="text-xl font-sans font-bold text-white mb-1">Media Management</h2>
          <p className="text-xs text-slate-400">
            Manage everything on the public Media page (/blog). Order here is the order on the page.
          </p>
        </div>
        <button
          onClick={() => (tab === 'awards' ? openAddGroup() : openAddItem(tab))}
          className="bg-gold hover:bg-yellow-500 text-black text-xs font-bold uppercase tracking-wider py-3 px-6 rounded-sm transition-all duration-300 shrink-0 flex items-center gap-2 shadow-lg"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {tab === 'media' ? 'Add Media Article' : tab === 'recognition' ? 'Add Recognition' : 'Add Award Card'}
        </button>
      </div>

      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs p-4 rounded-sm flex justify-between items-center gap-4">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="font-bold">✕</button>
        </div>
      )}

      {/* Tabs + search */}
      <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between bg-[#0b0f19] border border-white/10 p-4 rounded-sm">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm transition-all ${
                tab === t.key ? 'bg-gold text-black' : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.label} ({countFor(t.key)})
            </button>
          ))}
        </div>
        <div className="w-full lg:w-72">
          <input
            type="text"
            placeholder={tab === 'awards' ? 'Search award cards...' : 'Search title, slug, summary...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#070b13] border border-white/10 text-white text-xs rounded-sm px-3 py-2 focus:outline-none focus:border-gold"
          />
        </div>
      </div>

      <p className="text-[11px] uppercase tracking-widest text-slate-500 -mt-2">{activeTab.hint}</p>

      {/* Items table */}
      {tab !== 'awards' && (
        <div className="bg-[#0b0f19] border border-white/10 rounded-sm overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-white/5 text-white/60 uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4 font-semibold">Order</th>
                  <th className="py-3.5 px-4 font-semibold">Cover</th>
                  <th className="py-3.5 px-4 font-semibold">Title &amp; Summary</th>
                  <th className="py-3.5 px-4 font-semibold">Date</th>
                  <th className="py-3.5 px-4 font-semibold">Images</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {visibleItems.length > 0 ? (
                  visibleItems.map(({ item, index }) => (
                    <tr key={item.id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="text-gold font-mono font-bold w-8">#{index + 1}</span>
                          <OrderButtons
                            index={index}
                            total={sectionItems(item.section).length}
                            disabled={isReordering || !!query}
                            onMove={(dir) => moveItem(item.section, index, dir)}
                            label={item.title}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {item.images[0] ? (
                          <div className="relative w-20 aspect-[16/9] rounded-sm overflow-hidden bg-[#060e25] border border-white/10">
                            <Image src={item.images[0]} alt={item.title} fill className="object-cover object-top" unoptimized />
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic">No image</span>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-md">
                        <div className="font-semibold text-white text-sm">{item.title}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5 font-light">{item.summary}</div>
                        <a
                          href={`/blog/${item.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-mono text-gold/80 hover:text-gold mt-1 inline-block"
                        >
                          /blog/{item.slug} ↗
                        </a>
                      </td>
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{cardDate(item.published_on)}</td>
                      <td className="py-3 px-4">
                        <span className="bg-white/10 px-2.5 py-1 rounded-sm text-xs font-semibold text-gold whitespace-nowrap">
                          {item.images.length} {item.images.length === 1 ? 'Image' : 'Images'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                        <button onClick={() => openEditItem(item)} className="text-gold hover:text-yellow-400 font-semibold uppercase text-[11px]">
                          Edit
                        </button>
                        <button onClick={() => deleteItem(item)} className="text-red-400 hover:text-red-300 font-semibold uppercase text-[11px]">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-light text-sm">
                      {sectionItems(tab).length === 0 ? (
                        <button onClick={() => openAddItem(tab)} className="text-gold hover:underline text-xs uppercase font-bold">
                          + Add the first item
                        </button>
                      ) : (
                        'Nothing matches your search.'
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {query && (
            <p className="text-[10px] text-slate-500 px-4 py-2 border-t border-white/5">
              Clear the search to reorder.
            </p>
          )}
        </div>
      )}

      {/* Award groups */}
      {tab === 'awards' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {visibleGroups.length > 0 ? (
            visibleGroups.map(({ group, index }) => (
              <div key={group.id} className="bg-[#0b0f19] border border-white/10 rounded-sm p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="text-gold font-mono font-bold text-xs pt-1">#{index + 1}</span>
                    <OrderButtons
                      index={index}
                      total={groups.length}
                      disabled={isReordering || !!query}
                      onMove={(dir) => moveGroup(index, dir)}
                      label={group.organization}
                    />
                    <h3 className="font-sans text-base font-bold text-white flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-gold shrink-0" />
                      <span className="truncate">{group.organization}</span>
                    </h3>
                  </div>
                  <div className="space-x-3 whitespace-nowrap shrink-0">
                    <button onClick={() => openEditGroup(group)} className="text-gold hover:text-yellow-400 font-semibold uppercase text-[11px]">
                      Edit
                    </button>
                    <button onClick={() => deleteGroup(group)} className="text-red-400 hover:text-red-300 font-semibold uppercase text-[11px]">
                      Delete
                    </button>
                  </div>
                </div>
                <ul className="space-y-2 border-t border-white/5 pt-3">
                  {group.entries.map((entry, i) => (
                    <li key={i} className="text-xs">
                      <span className="text-gold font-bold uppercase tracking-widest text-[10px] block">{entry.category}</span>
                      <span className="text-slate-300 font-light">{entry.details}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <div className="bg-[#0b0f19] border border-white/10 rounded-sm py-12 text-center text-slate-400 text-sm xl:col-span-2">
              {groups.length === 0 ? (
                <button onClick={openAddGroup} className="text-gold hover:underline text-xs uppercase font-bold">
                  + Add the first award card
                </button>
              ) : (
                'Nothing matches your search.'
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Item modal ── */}
      {itemModalOpen && itemForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-[#0b0f19] border border-white/15 rounded-sm max-w-3xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center border-b border-white/10 pb-4 sticky top-0 bg-[#0b0f19] z-10">
              <h3 className="text-lg font-sans font-bold text-white">
                {editingItem ? 'Edit' : 'Add'} {currentSection === 'recognition' ? 'Industry Recognition' : 'In the Media'} Item
              </h3>
              <button onClick={closeItemModal} className="text-slate-400 hover:text-white text-xl font-bold" aria-label="Close">
                ✕
              </button>
            </div>

            {errorMsg && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-sm">{errorMsg}</div>}

            <form onSubmit={submitItem} className="space-y-6">
              <div className={panelClass}>
                <h4 className={panelTitleClass}>1. Card Details</h4>
                <div>
                  <label className={labelClass}>Title *</label>
                  <input
                    type="text"
                    required
                    placeholder={
                      currentSection === 'recognition'
                        ? 'e.g. Wasl Tower | MEP Project of the Year'
                        : 'e.g. SEED Engineering Featured in the Top MEP Consultants Powerlist 2026'
                    }
                    value={itemForm.title}
                    onChange={(e) =>
                      setItemForm({
                        ...itemForm,
                        title: e.target.value,
                        slug: itemForm.slugTouched ? itemForm.slug : slugify(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Date *</label>
                    <input
                      type="date"
                      required
                      value={itemForm.published_on}
                      onChange={(e) => setItemForm({ ...itemForm, published_on: e.target.value })}
                      className={inputClass}
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Shown as “{cardDate(itemForm.published_on)}”.</p>
                  </div>
                  <div>
                    <label className={labelClass}>Display Order</label>
                    <input
                      type="number"
                      min={1}
                      value={itemForm.display_order}
                      onChange={(e) => setItemForm({ ...itemForm, display_order: parseInt(e.target.value) || 1 })}
                      className={inputClass}
                    />
                    <p className="text-[10px] text-slate-500 mt-1">1 = first card in this section.</p>
                  </div>
                  <div>
                    <label className={labelClass}>Category label</label>
                    <input
                      type="text"
                      placeholder={currentSection === 'recognition' ? 'Awards & Recognition' : 'Media Coverage'}
                      value={itemForm.category}
                      onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                      className={inputClass}
                    />
                    <p className="text-[10px] text-slate-500 mt-1">Shown above the title on the detail page.</p>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Card Summary *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Short text shown on the /blog card and in the image preview pop-up."
                    value={itemForm.summary}
                    onChange={(e) => setItemForm({ ...itemForm, summary: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className={panelClass}>
                <h4 className={panelTitleClass}>
                  2. {currentSection === 'recognition' ? 'Award Images' : 'Cover Image(s)'} ({itemForm.images.length})
                </h4>
                <p className="text-[11px] text-slate-400">
                  The first image is the card cover. With 2 or more images, the detail page shows a slider (the preview
                  pop-up on /blog shows the first two).
                </p>

                {itemForm.images.length > 0 && (
                  <div className="space-y-2">
                    {itemForm.images.map((src, idx) => (
                      <div key={`${src}-${idx}`} className="flex items-center gap-3 bg-[#070b13] border border-white/10 rounded-sm p-2">
                        <OrderButtons
                          index={idx}
                          total={itemForm.images.length}
                          onMove={(dir) => setItemForm({ ...itemForm, images: moveInArray(itemForm.images, idx, dir) })}
                          label={`image ${idx + 1}`}
                        />
                        <div className="relative w-24 aspect-[16/9] rounded-sm overflow-hidden bg-[#060e25] border border-white/10 shrink-0">
                          <Image src={src} alt={`Image ${idx + 1}`} fill className="object-contain" unoptimized />
                        </div>
                        <div className="min-w-0 flex-1">
                          {idx === 0 && (
                            <span className="text-[9px] font-bold uppercase tracking-widest text-gold block">Cover</span>
                          )}
                          <span className="text-[10px] font-mono text-slate-400 break-all line-clamp-2">{src}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setItemForm({ ...itemForm, images: itemForm.images.filter((_, i) => i !== idx) })}
                          className="text-red-400 hover:text-red-300 text-xs font-bold px-2 shrink-0"
                          aria-label={`Remove image ${idx + 1}`}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col md:flex-row gap-3 md:items-end">
                  <div>
                    <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFilesSelected} className="hidden" />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingCount > 0}
                      className="px-4 py-2.5 bg-gold hover:bg-yellow-500 text-black text-xs font-bold uppercase tracking-wider rounded-sm transition-colors flex items-center gap-2 disabled:opacity-60 whitespace-nowrap"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                      {uploadingCount > 0 ? `Uploading ${uploadingCount}...` : 'Upload Image(s)'}
                    </button>
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Or add image path / URL:</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. /blog/wasl-tower-article.png"
                        value={newImagePath}
                        onChange={(e) => setNewImagePath(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addImagePath();
                          }
                        }}
                        className="w-full bg-[#0b0f19] border border-white/10 text-white text-xs rounded-sm px-3 py-2 focus:outline-none focus:border-gold font-mono"
                      />
                      <button
                        type="button"
                        onClick={addImagePath}
                        className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold uppercase rounded-sm"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className={panelClass}>
                <h4 className={panelTitleClass}>3. Detail Page</h4>
                <div>
                  <label className={labelClass}>Slug / Route *</label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-mono">/blog/</span>
                    <input
                      type="text"
                      value={itemForm.slug}
                      onChange={(e) => setItemForm({ ...itemForm, slug: e.target.value, slugTouched: true })}
                      onBlur={(e) => setItemForm({ ...itemForm, slug: slugify(e.target.value) })}
                      placeholder="auto-generated-from-title"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  {editingItem && itemForm.slug !== editingItem.slug && (
                    <p className="text-[10px] text-amber-300 mt-1">
                      Changing the slug breaks existing links to /blog/{editingItem.slug}.
                    </p>
                  )}
                </div>
                <div>
                  <label className={labelClass}>Lead Paragraph (optional)</label>
                  <textarea
                    rows={2}
                    placeholder="Shown under the title on the detail page. Leave empty to reuse the card summary."
                    value={itemForm.excerpt}
                    onChange={(e) => setItemForm({ ...itemForm, excerpt: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {currentSection === 'recognition' ? 'Full Description' : 'Full Article Body'}
                  </label>
                  <textarea
                    rows={12}
                    placeholder="Separate paragraphs with a blank line."
                    value={itemForm.content}
                    onChange={(e) => setItemForm({ ...itemForm, content: e.target.value })}
                    className={`${inputClass} leading-relaxed`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={closeItemModal}
                  className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold uppercase tracking-wider rounded-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || uploadingCount > 0}
                  className="px-6 py-2.5 bg-gold hover:bg-yellow-500 text-black text-xs font-bold uppercase tracking-wider rounded-sm transition-colors shadow-lg disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : uploadingCount > 0 ? 'Waiting for uploads...' : editingItem ? 'Save Changes' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Award group modal ── */}
      {groupModalOpen && groupForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-[#0b0f19] border border-white/15 rounded-sm max-w-3xl w-full p-6 md:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center border-b border-white/10 pb-4 sticky top-0 bg-[#0b0f19] z-10">
              <h3 className="text-lg font-sans font-bold text-white">{editingGroup ? 'Edit Award Card' : 'Add Award Card'}</h3>
              <button onClick={closeGroupModal} className="text-slate-400 hover:text-white text-xl font-bold" aria-label="Close">
                ✕
              </button>
            </div>

            {errorMsg && <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs p-3 rounded-sm">{errorMsg}</div>}

            <form onSubmit={submitGroup} className="space-y-6">
              <div className={panelClass}>
                <h4 className={panelTitleClass}>1. Card Heading</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className={labelClass}>Award Event / Organisation *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Big Project Middle East Awards 2026"
                      value={groupForm.organization}
                      onChange={(e) => setGroupForm({ ...groupForm, organization: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Display Order</label>
                    <input
                      type="number"
                      min={1}
                      value={groupForm.display_order}
                      onChange={(e) => setGroupForm({ ...groupForm, display_order: parseInt(e.target.value) || 1 })}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>

              <div className={panelClass}>
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <h4 className="text-xs font-bold text-gold uppercase tracking-widest">2. Award Entries ({groupForm.entries.length})</h4>
                  <button
                    type="button"
                    onClick={() => setGroupForm({ ...groupForm, entries: [...groupForm.entries, { category: '', details: '' }] })}
                    className="px-3 py-1 bg-gold hover:bg-yellow-500 text-black text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors"
                  >
                    + Add Entry
                  </button>
                </div>
                <div className="space-y-3">
                  {groupForm.entries.map((entry, idx) => (
                    <div key={idx} className="bg-[#070b13] border border-white/10 p-3.5 rounded-sm space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <OrderButtons
                            index={idx}
                            total={groupForm.entries.length}
                            onMove={(dir) => setGroupForm({ ...groupForm, entries: moveInArray(groupForm.entries, idx, dir) })}
                            label={`entry ${idx + 1}`}
                          />
                          <span className="text-gold text-[10px] font-mono font-bold uppercase">Entry #{idx + 1}</span>
                        </div>
                        {groupForm.entries.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setGroupForm({ ...groupForm, entries: groupForm.entries.filter((_, i) => i !== idx) })}
                            className="text-red-400 hover:text-red-300 text-xs font-bold"
                          >
                            ✕ Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Category / Subtitle *</label>
                          <input
                            type="text"
                            placeholder="e.g. MEP Project of the Year"
                            value={entry.category}
                            onChange={(e) => updateEntry(idx, 'category', e.target.value)}
                            className="w-full bg-[#0b0f19] border border-white/10 text-white text-xs rounded-sm px-2.5 py-1.5 focus:outline-none focus:border-gold"
                          />
                          <p className="text-[10px] text-slate-500 mt-1">Displayed in uppercase gold.</p>
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 uppercase font-semibold mb-1">Distinction &amp; Project *</label>
                          <input
                            type="text"
                            placeholder="e.g. Winner – Wasl Tower"
                            value={entry.details}
                            onChange={(e) => updateEntry(idx, 'details', e.target.value)}
                            className="w-full bg-[#0b0f19] border border-white/10 text-white text-xs rounded-sm px-2.5 py-1.5 focus:outline-none focus:border-gold"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={closeGroupModal}
                  className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold uppercase tracking-wider rounded-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-gold hover:bg-yellow-500 text-black text-xs font-bold uppercase tracking-wider rounded-sm transition-colors shadow-lg disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : editingGroup ? 'Save Changes' : 'Add Award Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
